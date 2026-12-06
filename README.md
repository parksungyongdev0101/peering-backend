# Peering - 특수학급 운영 서비스 백엔드

<img src="docs/logo.png" width="160" alt="Peering 로고">

## 👀 프로젝트 소개

특수교사의 시간표, 지원인력 배치, 학생 행동 기록을 한 화면에서 관리하는 서비스입니다.

NEIS 시간표, 원적학급 시간표 파일, 지원인력 배치표, 수업 중 행동 기록이 교사마다 다른 곳에 흩어져 있었습니다.
Peering은 이를 교사 한 사람의 화면으로 모으고, 학생이 NFC 카드를 태그하면 행동 기록과 포인트가 함께 쌓이게 했습니다.

### 특수교사가 겪는 문제

<img src="docs/pitch/01-a-day.png" width="800" alt="특수학급에는 학년과 장애 유형이 다른 학생이 모인다">

일반학교 특수학급에는 학년과 장애 유형이 다른 학생이 함께 있습니다(학급당 평균 8.3명). 학생마다 원적학급 수업을 오가기 때문에, 교사는 학생마다 다른 시간표를 따라가야 합니다.

<img src="docs/pitch/02-neis.png" width="800" alt="학년제에 맞춰진 NEIS 때문에 생기는 수작업">

NEIS는 담임교사와 학년 기준으로 만들어져 특수학급 시간표 기능이 없고, 학생 기록을 열람하려면 학교장 승인이 필요합니다. 그래서 시간표는 일반교사에게 받아 엑셀로 옮겨 조합하고, 수업 중 기록은 교사가 따로 관리합니다.

<table>
<tr>
<td><img src="docs/pitch/03-timetable.png" alt="시간표를 수기로 조합하는 데 학기초 1달, 매주 2시간"></td>
<td><img src="docs/pitch/04-records.png" alt="행동 기록에 매주 5시간"></td>
</tr>
<tr>
<td>시간표 조합: 학기초 1달, 이후 매주 2시간</td>
<td>행동 기록: 매주 5시간, 행동 10번 중 3.9번만 기록</td>
</tr>
</table>

<img src="docs/pitch/05-workload.png" width="800" alt="특수교사 249명 설문 결과">

특수교사 249명 설문에서 교사가 1년에 처리하는 서류는 200개(일반교사의 6배)였고, 94.8%가 행정 업무 때문에 수업과 아동 돌봄을 침해받은 경험이 있다고 답했습니다. 특수학급은 14,658개(2025)이고 5년 동안 2,600개 늘었습니다.

### Peering이 하는 일

<img src="docs/pitch/06-solution-day.png" width="800" alt="Peering이 바꾸는 특수교사의 하루">

<table>
<tr>
<td width="55%"><img src="docs/pitch/07-timetable-screen.png" alt="학급 시간표 화면"></td>
<td width="45%"><img src="docs/pitch/08-nfc-tap.png" alt="NFC 카드 태그로 행동 기록"></td>
</tr>
<tr>
<td>학급 시간표: 학생별 시간표, 교과 시수 확인, 수업 묶음 편집</td>
<td>NFC 기록: 카드를 휴대폰에 대면 행동과 포인트가 기록됨</td>
</tr>
</table>

| 기능 | 내용 |
|---|---|
| 시간표 | NEIS 연동이나 파일 업로드(HWP, XLSX, PDF, 사진)로 학생별 시간표를 만들고, 학생별 규칙과 교과 시수를 자동 반영 |
| 지원인력 배치 | 몇 번의 클릭으로 배치, 결근 시 대체 인력 자동 배정, 실시간 시간표 링크 공유 |
| NFC 행동 기록 | 학생 카드를 휴대폰에 태그하면 교시, 과목과 함께 행동, 지속시간, 강도를 기록하고 웹에 바로 동기화 |
| 분석 | IEP 목표 기준 AI 분석과 그래프 |
| 학급 보상 | 행동별 스탬프, 학생별 포인트, 학급 단위 보상 |

### 현장 검증 (PoC)

<img src="docs/pitch/09-poc.png" width="800" alt="PoC 결과: 수업 중 기록 88.3%, 기록 횟수 3배">

| 지표 | 도입 전 | 도입 후 |
|---|---|---|
| 시간표 제작 시간 | 65분 | 5분 |
| 주간 행동 기록 시간 | 5시간 | 30분 |
| 행동 기록 횟수 | 행동 10번 중 3.9번 기록 | 3배 |
| 수업 중(9~15시) 기록 비율 | 행동 직후 기록 25% | 88.3% |

<sub>팀 PoC 결과. 기록 시간대는 PoC 기간 웹 사용 로그(행동 기록 2,019건), 나머지는 참여 교사 응답 기준입니다.</sub>

- 특수교사 98명 체험단, 크라우드펀딩 238% 달성(특수교사 90명 구매), 특수학교 6개교 교사 30명 실증
- 학교장터(S2B) 입점으로 학교 예산 결제 가능
- 특허 3건 출원, SK AI 임팩트 솔루션 대상, 한국경제신문 중기으뜸제품 선정

### 운영 지표

| 가입 계정 | 계정이 연결된 학교와 기관 | 월간 활성 사용자 | 웹 요청 | 합류 후 커밋 |
|---|---|---|---|---|
| 304명 | 150곳 | 18명(2026.06) → 99명(2026.09) | 최근 30일 99,763건 | 954건 |

<sub>운영 DB 집계(관리자 제외), Vercel 지표 기준. 월간 활성 증가는 2학기 개학 시기와 겹칩니다.</sub>

---

## 개발 환경

- TypeScript, pnpm workspace 모노레포 (web, api, mobile, timetable-parser)
- PostgreSQL (Supabase)

## 기술 세부 스택

- Fastify 4 (API 서버)
- Next.js 16 App Router (웹, Vercel)
- React Native 0.81, Expo 54 (모바일 앱, NFC)
- Supabase: PostgreSQL, Row Level Security, Auth(ES256 JWT)
- jose (JWT 로컬 검증)
- OpenRouter (시간표 사진, PDF 인식용 VLM)

---

## 📚 기능 소개

### BE Architecture

<img src="docs/architecture.png" width="900" alt="Peering 백엔드 구조도">

번호는 운영하면서 고친 지점입니다. 빨간 번호는 운영 중 점검으로, 주황 번호는 교사 문의에서 찾았습니다.

| # | 문제 | 전 | 후 | 코드 |
|---|---|---|---|---|
| 1 | 인증 확인마다 Auth 서버와 DB 왕복 | 504 발생, `/api/executions` p95 5.29초 | 인증 단계 DB 왕복 0회 | [01-auth-local-jwt](code/01-auth-local-jwt) |
| 2 | 비로그인(anon) 역할로 실행되는 SECURITY DEFINER 함수 | 15개 | 2개 (로그인 전 단계용) | [02-revoke-security-definer](code/02-revoke-security-definer) |
| 3 | "RLS가 느리다"며 권한 검사를 건너뛰던 조회 | 9곳, FK 인덱스 19개 누락 | 인덱스 8개, 통계 갱신 후 단계 복귀 | [03-indexes-before-rls](code/03-indexes-before-rls) |
| 4 | 실패가 빈 값으로 보이던 조회 | 83개 학교 중 50곳에 시간표 오류 | 실패를 화면에 표시하고 app_errors에 기록 | [04-no-silent-failure](code/04-no-silent-failure) |
| 5 | NFC 동시 태그, 오프라인 재전송 시 기록 중복과 덮어쓰기 | 시간 기준 중복 추정 | 기록 고유 번호 + 유니크 제약 + 원장 재계산 | [05-nfc-idempotency](code/05-nfc-idempotency) |
| 6 | 학교마다 다른 시간표 파일(HWP, XLSX, PDF, 사진) | 총점 0.09 | 총점 0.97 | [06-timetable-parser-scoring](code/06-timetable-parser-scoring) |

### ERD (핵심 테이블)

```mermaid
erDiagram
    schools ||--o{ school_members : has
    schools ||--o{ students : has
    students ||--o{ student_cards : owns
    student_cards ||--o{ student_card_behaviors : links
    behaviors ||--o{ student_card_behaviors : linked
    students ||--o{ tag_events : records
    student_cards ||--o{ tag_events : tagged

    schools {
        uuid id PK
        text name
    }
    school_members {
        uuid school_id FK
        uuid user_id FK
        text role
        text status
    }
    students {
        uuid id PK
        uuid school_id FK
        text name
        int miso_balance "tag_events 합계로 재계산"
    }
    student_cards {
        uuid id PK
        uuid student_id FK
        uuid school_id FK
        text status
        text reward_mode "point 또는 stamp"
        int tag_count
        timestamptz last_tagged_at
    }
    behaviors {
        uuid id PK
        uuid school_id FK "null이면 공용 라이브러리"
        text slug
        int default_point
        bool is_positive
    }
    student_card_behaviors {
        uuid student_card_id FK
        uuid behavior_id FK
        int sort_order
    }
    tag_events {
        uuid id PK
        uuid student_id FK
        uuid school_id FK
        uuid teacher_id FK
        uuid card_id FK
        uuid client_event_id "UNIQUE(teacher_id, client_event_id)"
        int miso_delta
        timestamptz tagged_at
    }
    app_errors {
        uuid id PK
        uuid user_id
        text action
        text message
        jsonb context
    }
```

---

## 핵심 코드

### 1. 인증 확인을 로컬 JWT 검증으로 바꾸기

미들웨어가 보호된 요청마다 `getUser()`로 Auth 서버와 DB를 왕복했습니다. 작은 DB 인스턴스가 포화되면 10~13초씩 멈춰 Vercel 미들웨어 제한 시간을 넘겼고 504가 났습니다.
서명 키가 이미 ES256(비대칭)이라 공개키만으로 검증할 수 있었습니다. 미들웨어, 웹 인증 헬퍼, Fastify `requireAuth` 세 곳을 JWKS 캐시 기반 로컬 검증으로 바꿨습니다.
로컬 검증은 토큰 폐기를 만료(최대 1시간) 전까지 알지 못합니다. 그래서 계정 삭제, 학교 관리자 이전, 학교 탈퇴처럼 되돌릴 수 없는 작업은 서버 확인을 유지했습니다.

- [verifyAccessToken.ts](code/01-auth-local-jwt/verifyAccessToken.ts): 발급자, 대상, 알고리즘을 고정한 로컬 검증
- [auth.ts](code/01-auth-local-jwt/auth.ts): Fastify `requireAuth`, 로컬 검증 실패 시에만 서버 확인으로 폴백
- [middleware.ts](code/01-auth-local-jwt/middleware.ts): Next.js 미들웨어 `getClaims()` 전환

### 2. 브라우저 키로 실행되던 DB 함수 권한 회수

클라이언트가 DB를 직접 부르는 구조라 함수 실행 권한이 곧 보안 경계입니다. RLS를 건너뛰는 SECURITY DEFINER 함수 28개가 anon 역할로 실행 가능했고, 그중 15개는 사용자 ID와 학교 ID를 인자로 받았습니다.
가장 위험한 함수는 학교 ID 하나로 27개 테이블의 학생, 시간표, 인력 배치를 지우는 함수였습니다(조건에 맞는 학교 71곳, 학생 378명).
호출 위치를 전부 찾아 역할별로 나눈 뒤 필요한 역할만 남겼고, 호출처가 없는 관리자 승격 함수는 삭제했습니다. 새 함수가 다시 PUBLIC 실행 권한을 갖지 않도록 기본 권한도 바꿨습니다.

- [20260807110000_revoke_anon_security_definer.sql](code/02-revoke-security-definer/20260807110000_revoke_anon_security_definer.sql)

### 3. RLS로 되돌리기 전에 인덱스와 통계부터

이전 코드는 성능을 이유로 9곳의 조회를 권한 검사를 건너뛰는 관리자 키로 바꿔 두었고, 전후 측정 기록은 없었습니다.
측정해 보니 FK 인덱스 19개가 없었고, 60행짜리 과목 테이블이 중첩 반복 안쪽에 놓여 누적 순차 읽기가 2.9억 행이었습니다. 학교 테이블(1.2만 행)은 5개월간 통계가 갱신되지 않았습니다.
인덱스 8개를 서비스 중단 없이(`CONCURRENTLY`) 만들고 통계를 갱신한 다음 9곳을 사용자 권한 조회로 단계적으로 되돌렸습니다. 순서를 나눈 이유는 전환 후 느려졌을 때 원인이 인덱스인지 RLS인지 구분하기 위해서입니다.

- [20260807090000_perf_indexes_before_rls.sql](code/03-indexes-before-rls/20260807090000_perf_indexes_before_rls.sql)

### 4. 조용히 실패하던 조회를 드러내기

"시간표가 이상하다"는 문의를 따라가 보니 웹과 API의 9곳이 존재한 적 없는 테이블을 조회하고 있었습니다. supabase-js는 실패해도 예외를 던지지 않고 `{ data, error }`를 돌려주는데, 코드가 `data`만 꺼내 써서 권한 거부와 테이블 없음이 모두 빈 값으로 보였습니다.
실패하면 그럴듯하지만 틀린 화면이 나오는 조회에만 `mustSucceed` 래퍼를 씌워, 실패를 화면에 알리고 `app_errors`에 바로 남기게 했습니다.

- [mustSucceed.ts](code/04-no-silent-failure/mustSucceed.ts)
- [logServerError.ts](code/04-no-silent-failure/logServerError.ts)

### 5. NFC 기록 중복 방지와 포인트 원장

학생이 카드를 태그하면 기록, 포인트, 재고가 함께 바뀝니다. 요청이 동시에 오거나 앱이 오프라인 기록을 다시 보내면 한쪽 변경이 덮어써졌습니다. 처음에는 같은 학생 요청을 잠그고 짧은 시간 안의 재기록을 막았지만, 같은 요청인지를 시간으로 추정하는 방식이라 정확하지 않았습니다.
앱이 기록마다 `client_event_id`를 붙이고, DB가 `(teacher_id, client_event_id)` 유니크 제약으로 같은 기록을 한 번만 받습니다. 서버는 저장한 ID를 돌려주고, 앱은 그 ID를 확인한 기록만 큐에서 지웁니다. 잔액은 `tag_events` 합계로 언제든 다시 계산할 수 있습니다.

- [offlineQueue.ts](code/05-nfc-idempotency/offlineQueue.ts): 오프라인 큐, 재시도해도 같은 ID 유지
- [nfcEvents.ts](code/05-nfc-idempotency/nfcEvents.ts): 서버 확인(acknowledged_ids) 없으면 실패 처리
- [20260914233000_nfc_reward_record.sql](code/05-nfc-idempotency/20260914233000_nfc_reward_record.sql): 학생 행 잠금, 중복 ID 건너뛰기, 한 트랜잭션 기록
- [20260914231000_atomic_reward_recalc.sql](code/05-nfc-idempotency/20260914231000_atomic_reward_recalc.sql): 원장 기준 잔액 재계산

### 6. 시간표 파서 채점 기준

실제 업로드 파일 553개(HWP 333, XLSX 110, PDF 82, HWPX 28)로 채점 기준을 만들고 알고리즘을 11번 바꿔 가며 비교했습니다.
총점은 `파싱 성공률 × (1 - 충돌률) × 격자 밀도 × 과목 사전 일치율`로 곱합니다. 모든 셀을 받아들여 성공률만 올리면 충돌률이 같이 올라 총점이 내려가게 하려는 설계입니다.

| 반복 | 바꾼 것 | 총점 |
|---|---|---|
| v1 | 기존 프로덕션 로직 | 0.09 |
| v2 | 요일축 양방향 탐지, 교시축 없는 표 지원 | 0.30 |
| v3~v9 | 교시 셀 세로 병합 분리, 과목과 교실 분리 등 | 0.63 → 0.89 |
| v10 | 결함이 드러나는 파일로 정답 라벨 7개를 만들고, 라벨로 찾은 버그 수정 | 0.97 (라벨 F1 1.00) |

- [score.ts](code/06-timetable-parser-scoring/score.ts)
