// 서버 사이드 전용: RSC / route handler / instrumentation 에서 쓰는 에러 로거.
//
// lib/utils/errorLogger.ts 의 logError 는 상대 URL fetch 라 서버에서 동작하지 않는다.
// 여기서는 app_errors 에 직접 INSERT 한다.

import { createServiceClient } from '../supabase/service';
import { buildErrorLogPayload } from '../utils/errorNormalize';

export interface ServerErrorMeta {
  /** RSC/route 경로. 서버에는 window 가 없으므로 호출부가 넘긴다. */
  page?: string;
  userId?: string | null;
  /** app_errors 에 severity 컬럼이 없어 context 안에 넣는다(마이그레이션 불필요). */
  severity?: 'warn' | 'error' | 'fatal';
  context?: Record<string, unknown>;
}

/**
 * 서버에서 발생한 에러를 기록한다. 절대 throw 하지 않는다.
 *
 * 의도적으로 await 한다 — Vercel 람다는 응답이 flush 되는 순간 얼 수 있어
 * fire-and-forget 프로미스는 유실된다. 실패 경로에서만 실행되므로 지연은 무관하다.
 */
export async function logServerError(
  error: unknown,
  action: string,
  meta?: ServerErrorMeta
): Promise<void> {
  const payload = buildErrorLogPayload(error, action, {
    page: meta?.page ?? 'server',
    context: {
      source: 'server',
      severity: meta?.severity ?? 'error',
      ...meta?.context,
    },
  });

  // 1) stdout 먼저. DB INSERT 가 실패해도 Vercel/Render 로그에는 남는다.
  console.error('[server-error]', action, payload.message, payload.context);

  // 2) app_errors 기록. 여기서 실패해도 호출부로 전파하지 않는다.
  try {
    await createServiceClient()
      .from('app_errors')
      .insert({
        user_id: meta?.userId ?? null,
        message: payload.message.slice(0, 2000),
        stack: payload.stack ? payload.stack.slice(0, 5000) : null,
        page: payload.page.slice(0, 500),
        action: action.slice(0, 500),
        context: payload.context ?? null,
      });
  } catch (insertError) {
    console.error('[server-error] app_errors INSERT 실패:', insertError);
  }
}
