import { type NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

export async function middleware(request: NextRequest) {
    const path = request.nextUrl.pathname;

    // 디버그/테스트용 페이지는 프로덕션에 존재해선 안 된다.
    // (check-supabase 는 로그인만 하면 남의 profiles 를 화면에 덤프했다.)
    // 실수로 다시 추가되더라도 프로덕션에서는 404 로 막는다.
    if (process.env.NODE_ENV === "production" && /^\/(check|test)-/.test(path)) {
        return new NextResponse(null, { status: 404 });
    }

    // 공개 경로는 인증 체크 없이 즉시 통과 (Supabase Auth 왕복 제거)
    const isPublic =
        path === "/" ||
        path.startsWith("/signup") ||
        path.startsWith("/find-id") ||
        path.startsWith("/find-password") ||
        path.startsWith("/auth/") ||
        path.startsWith("/share") ||
        path.startsWith("/upload") ||
        path.startsWith("/student-view") ||
        path.startsWith("/support-view") ||
        path.startsWith("/public/") ||
        path.startsWith("/class-view") ||
        path.startsWith("/nfc-kiosk") ||
        path.startsWith("/s/") ||
        path.startsWith("/invite/") ||
        path.startsWith("/demo");

    if (isPublic) {
        return NextResponse.next();
    }

    let response = NextResponse.next({
        request: {
            headers: request.headers,
        },
    });

    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll() {
                    return request.cookies.getAll();
                },
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value, options }) => request.cookies.set(name, value));
                    response = NextResponse.next({
                        request: {
                            headers: request.headers,
                        },
                    });
                    cookiesToSet.forEach(({ name, value, options }) =>
                        response.cookies.set(name, value, options)
                    );
                },
            },
        }
    );

    // getUser()는 매 요청마다 GoTrue + Postgres 왕복이라, Nano 포화 시
    // 10~13초 스톨 → MIDDLEWARE_INVOCATION_TIMEOUT(504)의 직접 원인이었다.
    // getClaims()는 JWT를 로컬(Web Crypto, 비대칭 ES256 키)에서 서명 검증하고
    // 공개키(JWKS)를 캐시 → 인증 게이트에 DB 왕복 0. (데이터 접근은 여전히 RLS가 보호)
    const { data } = await supabase.auth.getClaims();

    if (!data?.claims) {
        return NextResponse.redirect(new URL("/", request.url));
    }

    return response;
}

export const config = {
    matcher: [
        /*
         * Run middleware only for page routes. Skip:
         * - _next (all Next.js internals: static, image, webpack chunks, etc.)
         * - api, auth/callback, favicon, static assets
         */
        "/((?!_next|api|auth/callback|auth/mobile-callback|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|json)$).*)",
    ],
};
