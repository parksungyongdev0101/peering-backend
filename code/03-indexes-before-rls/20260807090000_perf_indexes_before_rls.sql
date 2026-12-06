-- Phase 2(service_role → 세션 클라이언트) 이전에 미리 까는 성능 작업.
--
-- 왜 먼저인가
--   이전 커밋("perf: 웹 성능 최적화")이 RSC 9곳을 service_role 로 옮긴 이유는 성능이었는데,
--   before/after 수치가 어디에도 없다. 그리고 "RLS 가 느리다"의 상당 부분은 자초한 것이다 —
--   FK 인덱스가 19개 없고, RLS 술어가 타는 subjects.school_id 에도 인덱스가 없으며,
--   schools 는 2026-03-09 이후 analyze 가 돌지 않았다.
--   전환 전에 이걸 깔아야 A(현재) → B(인덱스 후) → C(전환 후) 3지점으로 재서
--   회귀가 나왔을 때 인덱스 탓인지 RLS 탓인지 귀속할 수 있다.
--
-- ⚠️ CREATE/DROP INDEX CONCURRENTLY 는 트랜잭션 블록 안에서 실행할 수 없다.
--    Management API 로 한 문장씩 개별 요청으로 적용하고, 끝나면 반드시
--      select indexrelid::regclass, indisvalid from pg_index where not indisvalid;
--    로 무효 인덱스가 남지 않았는지 확인한다(실패한 concurrent 빌드는 조용히
--    무효 인덱스를 남기고, 그건 아무 일도 안 하면서 쓰기 비용만 먹는다).
--
-- 롤백: 짝이 되는 .down.sql 을 별도로 둔다(공개용 사본에서 생략).

-- ── 1) 인덱스 없는 FK 중 행수 상위 (지원인력 배치 경로) ──────────────────────
-- 학생/직원을 루프로 도는 재배치 미리보기·적용이 매번 풀스캔을 탄다.
create index concurrently if not exists idx_support_required_slots_student
  on public.support_required_slots (student_id);

create index concurrently if not exists idx_support_assignment_locations_student
  on public.support_assignment_locations (student_id);

-- ⚠️ 이름에 _id 를 붙인 이유: idx_support_assignment_locations_staff 라는 이름을
--    기존 복합 인덱스 (school_id, staff_id, week_start) 가 이미 쓰고 있어서,
--    처음 시도한 `if not exists idx_support_assignment_locations_staff` 는 조용히
--    no-op 이 됐다. 선두 컬럼이 school_id 라 staff_id 단독 FK 조회에는 쓰이지 않는다.
create index concurrently if not exists idx_support_assignment_locations_staff_id
  on public.support_assignment_locations (staff_id);

create index concurrently if not exists idx_support_staff_assignments_student
  on public.support_staff_assignments (student_id);

create index concurrently if not exists idx_support_staff_assignments_staff
  on public.support_staff_assignments (staff_id);

create index concurrently if not exists idx_student_subjects_subject
  on public.student_subjects (subject_id);

-- ── 2) 곧 추가할 RLS 정책이 타는 컬럼 ──────────────────────────────────────
-- subjects_school_member_read 가 is_school_member(school_id) 로 필터한다.
-- 60행짜리 테이블이지만 중첩 루프 안쪽 관계라 누적 순차읽기가 2.9억 튜플이다.
create index concurrently if not exists idx_subjects_school_id
  on public.subjects (school_id);

-- default_timetable_template_slots 정책이 templates 를 경유해 조인한다.
create index concurrently if not exists idx_default_timetable_templates_class
  on public.default_timetable_templates (class_id);

-- ── 3) 낡은 통계 갱신 ──────────────────────────────────────────────────────
-- schools 는 12,651행인데 2026-03-09 이후 analyze 가 돌지 않아
-- 플래너가 계속 순차스캔을 고를 수 있다(누적 2,428만 튜플 순차읽기).
analyze public.schools;
analyze public.subjects;

-- 큰 테이블이 다시 5개월 방치되지 않도록 민감도를 올린다.
alter table public.schools set (autovacuum_analyze_scale_factor = 0.02);

-- ── 4) tag_events 정책의 auth.uid() 래핑 ───────────────────────────────────
-- (select auth.uid()) 로 감싸지 않으면 플래너가 InitPlan 으로 1회 평가하지 못하고
-- 행마다 재평가한다. 612행 테이블이 누적 914만 튜플을 순차읽기한 원인.
--
-- 의미는 한 글자도 바꾸지 않는다. status='approved' 조건을 넣거나
-- is_school_member() 로 바꾸면 그건 접근 범위 변경이라 이 마이그레이션의 범위 밖이다.
alter policy tag_events_school_isolation on public.tag_events
  using (
    school_id in (
      select school_members.school_id from public.school_members
      where school_members.user_id = (select auth.uid())
    )
  )
  with check (
    school_id in (
      select school_members.school_id from public.school_members
      where school_members.user_id = (select auth.uid())
    )
  );
