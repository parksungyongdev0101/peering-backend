-- SECURITY DEFINER 함수의 anon EXECUTE 회수. (프로덕션 적용 완료)
--
-- 문제
--   SECURITY DEFINER 함수는 정의자(postgres) 권한으로 실행되어 RLS 를 우회한다.
--   그런 함수 28개가 anon 롤에서 실행 가능했고, 그중 15개는 auth.uid() 를 아예
--   참조하지 않는다 — 신원을 인자(p_user_id/p_school_id)로 받는 설계라
--   브라우저 번들에 들어 있는 anon 키로 인자만 바꿔 쏘면 그대로 통했다.
--
--   Supabase 는 CREATE FUNCTION 시 PUBLIC 에 EXECUTE 를 기본 부여한다.
--   이 프로젝트는 그 기본값을 회수한 적이 없다(ACL 선두의 "=X/postgres").
--
-- 가장 위험했던 것
--   rpc_reset_school_single_teacher(uuid) — school_id 하나로 27개 테이블에서
--   학생·시간표·지원인력 배치를 소거한다. 유일한 가드가 "활동 교사 1명"인데
--   그건 보안 가드가 아니라 이 제품의 주 페르소나다. 사정권 71개 학교·378명이었다.
--   정상 호출부 4곳이 전부 service_role 이라 anon/authenticated 에 줄 이유가 없었다.
--
-- 적용 전 확인
--   - 15개 모두 RLS 정책 표현식 안에서 쓰이지 않는다 → 정책이 깨지지 않는다
--   - handle_new_user 는 auth.users 트리거다. 트리거는 caller 의 EXECUTE 권한과
--     무관하게 실행되므로 회수해도 가입 플로우가 깨지지 않는다
--   - 호출부를 전수 조사해 롤별로 분류했다(아래 구획 주석)
--
-- 적용 후 실증
--   anon 키로 직접 호출 → rpc_reset_school_single_teacher 42501 permission denied,
--   create_or_get_school_as_admin PGRST202(함수 없음), sync_rule_slots 42501.
--   uid 검사 없이 anon 실행 가능한 함수가 15개 → 2개(로그인 플로우 전용)로 줄었다.
--
-- 시그니처는 추측하지 않고 pg_proc 에서 읽은 값을 그대로 썼다
-- (rpc_create_notification 계열은 15인자 오버로드 2개다).
--
-- 롤백: 짝이 되는 .down.sql 을 별도로 둔다(공개용 사본에서 생략).

-- ── 1) 호출부 0건 + 무인증 테넌트 탈취 → 삭제 ──────────────────────────────
-- auth.uid() 를 한 번도 안 보고, 관리자로 등록할 대상과 학교를 둘 다 호출자가 지정해
-- school_members 에 admin/approved 를 그대로 INSERT 했다. 레포 호출부 0건.
drop function if exists public.create_or_get_school_as_admin(uuid, text);

-- ── 2) service_role 로만 호출되는 것 → anon·authenticated 둘 다 회수 ───────
revoke execute on function public.rpc_reset_school_single_teacher(uuid) from public, anon, authenticated;
revoke execute on function public.draw_teachers_day_prize(uuid) from public, anon, authenticated;
revoke execute on function public.rpc_create_notification(uuid,notification_type,text,text,uuid,text,notification_action_type,jsonb,text,notification_action_type,jsonb,timestamp with time zone,text,uuid,text) from public, anon, authenticated;
revoke execute on function public.rpc_create_notification(uuid,uuid,notification_type,text,text,text,notification_action_type,jsonb,text,notification_action_type,jsonb,timestamp with time zone,text,uuid,text) from public, anon, authenticated;
revoke execute on function public.rpc_create_notification_text(uuid,text,text,text,uuid,text,text,jsonb,text,text,jsonb,timestamp with time zone,text,uuid,text) from public, anon, authenticated;
revoke execute on function public.rpc_create_notification_text(uuid,uuid,text,text,text,text,text,jsonb,text,text,jsonb,timestamp with time zone,text,uuid,text) from public, anon, authenticated;
revoke execute on function public.cleanup_expired_share_tokens() from public, anon, authenticated;
revoke execute on function public.target_belongs_to_school(uuid,text,uuid) from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- ── 3) 로그인한 사용자가 브라우저에서 부르는 것 → anon 만 회수 ──────────────
-- authenticated 는 유지한다. 학교 개설(schools/setup/step1)과 규칙 동기화
-- (RulesPanel, StudentClient 등)가 세션 클라이언트로 이 함수들을 부른다.
revoke execute on function public.apply_school_plan_by_id(uuid,uuid,text,text,integer) from public, anon;
revoke execute on function public.create_school_with_subscription(uuid,text,text,time without time zone,integer) from public, anon;
revoke execute on function public.sync_rule_slots(uuid,uuid,date,uuid,integer) from public, anon;
revoke execute on function public.resync_special_from_ordinary(uuid,uuid,date,uuid) from public, anon;

-- (공개용 사본에서 생략) 로그인 전 단계에서 호출되는 함수 2개는 anon 이 필요해 회수하지 않는다.

-- ── 4) 신규 함수가 다시 PUBLIC 기본값을 갖지 않도록 ────────────────────────
alter default privileges in schema public revoke execute on functions from public;
