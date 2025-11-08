# 블로그 체험단 SaaS 아키텍처 초안

## 1. 시스템 개요

- **Frontend**: Next.js 14 App Router, React Server Components + Client Components, Tailwind CSS, Shadcn UI, React Query, React Hook Form, Zod.
- **Backend**: Hono 기반 Route Handler (`src/app/api/[[...hono]]/route.ts`)에서 REST API 제공, Supabase Client (service role)로 데이터 액세스.
- **Auth**: Supabase Auth (Email OTP 또는 Magic Link). 최초 로그인 시 역할 기반 온보딩 프로필 생성.
- **Database**: Supabase Postgres. Row Level Security(RLS) + Policies로 역할 기반 접근 제어.
- **Infra/DevOps**: Supabase 호스팅, Vercel 배포 가정. Supabase Edge Functions는 v1 범위에서 미사용.

## 2. 핵심 도메인 모델

> Supabase `auth.users` 테이블은 기본 제공. 비즈니스 데이터는 `public` 스키마에 구성.

### 2.1 사용자 & 프로필

| 테이블 | 설명 | 주요 컬럼 |
| --- | --- | --- |
| `profiles` | 공통 프로필 | `id (uuid, pk = auth.users.id)`, `role (enum: advertiser/influencer)`, `name`, `phone`, `created_at`, `updated_at` |
| `advertiser_profiles` | 광고주 전용 상세 | `profile_id (fk)`, `company_name`, `business_number`, `location`, `category`, `homepage_url` |
| `influencer_profiles` | 인플루언서 전용 상세 | `profile_id (fk)`, `birthdate`, `primary_channel (enum)`, `bio` |
| `influencer_channels` | SNS 채널 다중 등록 | `id`, `profile_id`, `platform (enum: naver_blog, youtube, instagram, threads, other)`, `handle`, `url` |

### 2.2 체험단 캠페인

| 테이블 | 설명 | 주요 컬럼 |
| --- | --- | --- |
| `campaigns` | 체험단 마스터 | `id`, `advertiser_id (fk)`, `title`, `description`, `mission`, `benefits`, `store_info`, `recruitment_start`, `recruitment_end`, `capacity`, `status (enum: draft/recruiting/closed/selected)`, `created_at`, `updated_at` |
| `campaign_categories` | 캠페인-카테고리 매핑 | `campaign_id`, `category` |
| `campaign_media` | 이미지/첨부 (옵션) | `id`, `campaign_id`, `url`, `type`, `order` |

### 2.3 지원 & 선정

| 테이블 | 설명 | 주요 컬럼 |
| --- | --- | --- |
| `campaign_applications` | 인플루언서 지원 내역 | `id`, `campaign_id`, `influencer_id`, `status (enum: submitted/selected/rejected)`, `motivation`, `planned_visit_date`, `submitted_at`, `updated_at` |
| `campaign_selection_logs` | 선정 변경 이력 | `id`, `application_id`, `previous_status`, `new_status`, `changed_by`, `changed_at`, `note` |

### 2.4 공통

| 테이블 | 설명 | 주요 컬럼 |
| --- | --- | --- |
| `notifications` (추가 고려) | 상태 변경 알림 | `id`, `recipient_id`, `type`, `payload jsonb`, `read_at`, `created_at` |

## 3. 접근 제어 및 RLS 전략

- `profiles`: 본인만 `select/update`. 관리자 로직 없음.
- `advertiser_profiles`/`influencer_profiles`: 본인만 `select/update`.
- `campaigns`:
  - `insert`: role = advertiser.
  - `select`: 공개(`status != draft`)는 전체 공개, `draft`는 작성자만.
  - `update/delete`: 작성자만.
- `campaign_applications`:
  - `insert`: role = influencer, 캠페인 상태 `recruiting`.
  - `select`: 본인 신청 + 해당 캠페인 광고주.
  - `update`: 광고주는 `status` 변경 가능, 인플루언서는 자기 신청 취소(추가 고려).

## 4. 프론트엔드 라우팅

| 경로 | 설명 | 접근 제어 |
| --- | --- | --- |
| `/` | 홈/랜딩. 캠페인 리스트, 배너 | 공개 |
| `/login` `/signup` | Supabase Auth 래퍼 | 공개 |
| `/onboarding` | 역할 선택 및 정보 입력 | 로그인 필요, 온보딩 미완료 |
| `/campaigns` | 전체 캠페인 검색/필터 | 공개 |
| `/campaigns/[id]` | 캠페인 상세 + 지원 CTA | 로그인 시 CTA 표시, 인플루언서만 지원 |
| `/apply/[id]` | 지원 폼 | role = influencer |
| `/influencer/applications` | 내 지원 목록 | role = influencer |
| `/advertiser/campaigns` | 내 캠페인 목록 | role = advertiser |
| `/advertiser/campaigns/new` | 신규 캠페인 작성 (Dialog or page) | advertiser |
| `/advertiser/campaigns/[id]` | 캠페인 상세 & 지원자 관리 | advertiser |

대시보드 라우트(`src/app/(protected)/dashboard`)는 역할별 서브 네비게이션을 제공하도록 확장.

## 5. API 설계 (초안)

`/api` 이하 Hono 라우터.

| 메서드 | 경로 | 설명 | 권한 |
| --- | --- | --- | --- |
| `POST` | `/auth/onboarding` | 역할 + 기본 정보 등록 | 로그인 |
| `GET` | `/campaigns` | 캠페인 목록 (쿼리: status, category, keyword) | 공개 |
| `GET` | `/campaigns/:id` | 캠페인 상세 | 공개 |
| `POST` | `/campaigns` | 광고주 캠페인 생성 | advertiser |
| `PATCH` | `/campaigns/:id` | 캠페인 수정/상태 변경 | advertiser (owner) |
| `GET` | `/advertiser/campaigns` | 내 캠페인 목록 | advertiser |
| `GET` | `/advertiser/campaigns/:id/applications` | 특정 캠페인 지원자 목록 | advertiser (owner) |
| `POST` | `/campaigns/:id/applications` | 인플루언서 지원 | influencer |
| `GET` | `/influencer/applications` | 내 지원 목록 | influencer |
| `PATCH` | `/applications/:id/status` | 선정/반려 업데이트 | advertiser (campaign owner) |

> 이후 확장: 통계, 리뷰 수집, 알림 Webhook 등.

현재 구현된 API: `/auth/onboarding`, `/campaigns` 목록/생성/상세.

## 6. 상태 다이어그램

- **Campaign**
  1. `draft` (작성 중) → `recruiting` (공개 모집)
  2. `recruiting` → `closed` (모집 종료)
  3. `closed` → `selected` (선정 완료)

- **Application**
  1. `submitted`
  2. 광고주가 선정하면 `selected`, 미선정은 `rejected`
  3. (옵션) 인플루언서가 취소하면 `cancelled` 상태 추가 가능

## 7. 주요 UI 컴포넌트

- 공통 레이아웃: 역할 기반 사이드바, 상단 알림/프로필 드롭다운
- 카드 컴포넌트: 캠페인 카드, 지원자 카드
- 폼 컴포넌트: 캠페인 등록 Form (다단계), 인플루언서 지원 Form
- 데이터 테이블: 광고주 지원자 목록 (`status` 배지, 액션 버튼)
- 필터 패널: 카테고리, 위치, 모집 상태

## 8. 기술 고려사항

- **React Query**: Hono API 연동, `useQuery` + `useMutation` 래퍼 생성 (`api-client.ts` 확장).
- **Form Validation**: React Hook Form + Zod Resolver.
- **Date Handling**: `date-fns` 사용, 모든 날짜는 UTC ISO 포맷 저장.
- **Localization**: v1 한국어 고정, 다국어는 후속.
- **Error Handling**: Hono `error` 미들웨어 확장, API 에러코드 표준화 (`{ code, message, details }`).
- **Testing**: React Testing Library + Vitest (컴포넌트), Supertest + Hono (API) 계획.

## 9. 개발 단계 로드맵

1. **데이터베이스 스키마 정의 및 Supabase 마이그레이션 작성**
2. **Auth & 온보딩 플로우**: Supabase Auth 연동, 온보딩 폼
3. **캠페인 공개 영역 (홈/리스트/상세)**
4. **인플루언서 지원 플로우**
5. **광고주 캠페인 관리 플로우**
6. **알림/UX 개선 (토스트, 상태 배지)**
7. **테스팅 & QA**: 유닛/통합 테스트, 접근성 점검

> 현재 문서는 1차 초안이며, 구현 과정에서 세부 조정 가능.


