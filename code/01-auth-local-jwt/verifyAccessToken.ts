import { createRemoteJWKSet, jwtVerify } from "jose";

/**
 * Supabase access token(JWT)을 **로컬에서** 검증한다.
 *
 * 기존 `requireAuth`는 요청마다 `supabaseService.auth.getUser(token)`을 호출했다.
 * 그건 Supabase Auth(`/auth/v1/user`)로 나가는 네트워크 왕복이라, 이 API가 free 티어
 * (0.1 CPU) 단일 컨테이너인 점까지 겹치면 동시 쓰기 부하에서 곧바로 병목이 된다.
 *
 * 이 프로젝트의 JWT는 ES256(비대칭)이므로 공개키(JWKS)만으로 로컬 검증이 가능하다.
 * jose가 공개키를 캐시하고 키 회전도 처리하므로 정상 경로에서는 네트워크 호출이 없다.
 *
 * ⚠️ 한계: 로컬 검증은 토큰 폐기(로그아웃)를 감지하지 못한다. 탈취된 토큰은 `exp`
 * (발급 후 1시간)까지 유효하다.
 */

const SUPABASE_URL = process.env.SUPABASE_URL;

/** 허용 서명 알고리즘. JWKS는 공개키만 주므로 HS256 혼동 공격은 성립하지 않는다. */
const ALLOWED_ALGS = ["ES256", "RS256"];

export interface LocalTokenClaims {
  id: string;
  email: string | null;
}

let jwksCache: ReturnType<typeof createRemoteJWKSet> | null = null;

function getJwks() {
  if (!SUPABASE_URL) return null;
  if (!jwksCache) {
    jwksCache = createRemoteJWKSet(
      new URL(`${SUPABASE_URL}/auth/v1/.well-known/jwks.json`),
      {
        cacheMaxAge: 10 * 60 * 1000,
        cooldownDuration: 30 * 1000,
      },
    );
  }
  return jwksCache;
}

/**
 * 토큰을 로컬 검증하고 사용자 id·email을 반환한다.
 * 서명·만료·발급자·대상 중 하나라도 어긋나면 `null` — 검증 실패 시 절대 통과시키지 않는다.
 */
export async function verifyAccessTokenLocally(
  token: string,
): Promise<LocalTokenClaims | null> {
  const jwks = getJwks();
  if (!jwks || !token) return null;

  try {
    const { payload } = await jwtVerify(token, jwks, {
      issuer: `${SUPABASE_URL}/auth/v1`,
      audience: "authenticated",
      algorithms: ALLOWED_ALGS,
      clockTolerance: 5,
    });

    if (payload.role !== "authenticated") return null;
    if (typeof payload.sub !== "string" || !payload.sub) return null;

    return {
      id: payload.sub,
      email: typeof payload.email === "string" ? payload.email : null,
    };
  } catch {
    // 호출부가 네트워크 검증으로 폴백한다.
    return null;
  }
}
