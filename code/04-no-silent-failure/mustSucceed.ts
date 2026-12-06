// 서버 사이드 전용: supabase 쿼리 실패를 조용히 넘기지 않게 하는 래퍼.
//
// supabase-js 는 throw 하지 않고 { data, error } 를 돌려준다. 그래서
//   const { data } = await supabase.from("x").select(...)
// 형태는 RLS 거부·권한 없음·존재하지 않는 테이블을 전부 "빈 결과"로 만들어 버린다.
// 이 리포에서 존재한 적 없는 테이블(school_timetable_settings)을 9곳이 몇 달간
// 조회하고도 아무도 몰랐던 이유가 정확히 이것이다.
//
// 주의: 모든 호출부에 일괄 적용하지 말 것. 실패해도 화면이 부분적으로 쓸모 있는
// 부가 조회까지 throw 로 바꾸면, 네트워크가 불안정할 때(6초 fetchWithTimeout)
// 지금은 부분 렌더되는 화면이 전체 에러 화면이 된다.
// "실패하면 그럴듯하지만 틀린 UI"가 나오는 조회에만 쓴다.

import type { PostgrestError } from '@supabase/supabase-js';
import { logServerError, type ServerErrorMeta } from './logServerError';

/** supabase-js 의 쿼리 빌더는 { data, error } 로 resolve 되는 thenable 이다. */
type PostgrestLike<T> = PromiseLike<{ data: T | null; error: PostgrestError | null }>;

export class DataAccessError extends Error {
  readonly action: string;
  readonly code?: string;
  readonly details?: string;
  readonly hint?: string;

  constructor(action: string, cause: PostgrestError | null) {
    super(`[${action}] ${cause?.message ?? '데이터를 불러오지 못했습니다.'}`);
    this.name = 'DataAccessError';
    this.action = action;
    this.code = cause?.code;
    this.details = cause?.details;
    this.hint = cause?.hint;
  }
}

/**
 * 쿼리 에러면 기록 후 throw. data 는 그대로 돌려준다(null 허용 — maybeSingle 의 정상 "행 없음").
 */
export async function mustSucceed<T>(
  query: PostgrestLike<T>,
  action: string,
  meta?: ServerErrorMeta
): Promise<T | null> {
  const { data, error } = await query;
  if (error) {
    await logServerError(error, action, {
      ...meta,
      context: { ...meta?.context, kind: 'postgrest' },
    });
    throw new DataAccessError(action, error);
  }
  return data;
}

/**
 * 반드시 존재해야 하는 단일 행. 에러이거나 행이 없으면 throw.
 * (호출부가 이미 id 를 쥐고 있는 schools/profiles 같은 조회에 쓴다.)
 */
export async function mustSucceedRow<T>(
  query: PostgrestLike<T>,
  action: string,
  meta?: ServerErrorMeta
): Promise<T> {
  const data = await mustSucceed<T>(query, action, meta);
  if (data == null) {
    const notFound = new DataAccessError(action, null);
    notFound.message = `[${action}] 대상 행을 찾을 수 없습니다.`;
    await logServerError(notFound, action, {
      ...meta,
      severity: 'warn',
      context: { ...meta?.context, kind: 'row-not-found' },
    });
    throw notFound;
  }
  return data;
}

/**
 * 목록 조회. 에러면 throw, 결과가 null 이면 빈 배열.
 * 기존의 `(data || [])` 관용구를 대체한다 — 빈 배열과 실패를 구분하는 것이 요점이다.
 */
export async function mustSucceedList<T>(
  query: PostgrestLike<T[]>,
  action: string,
  meta?: ServerErrorMeta
): Promise<T[]> {
  const data = await mustSucceed<T[]>(query, action, meta);
  return data ?? [];
}
