# 🏗️ 프론트엔드 폴더 구조 재편 계획

> **마이그레이션 목표**: [TOKTOKHAN-DEV/next-app-init](https://github.com/TOKTOKHAN-DEV/next-app-init) 사내 표준 구조로 전환

## 📋 목차

1. [사내 표준 구조 (TOKTOKHAN next-app-init)](#사내-표준-구조)
2. [현황 분석](#현황-분석)
3. [문제점 분석](#문제점-분석)
4. [목표 구조 설계](#목표-구조-설계)
5. [마이그레이션 전략](#마이그레이션-전략)
6. [실행 계획](#실행-계획)
7. [리스크 관리](#리스크-관리)

---

## 🎯 사내 표준 구조 (TOKTOKHAN next-app-init)

### 기술 스택
- **Framework**: Next.js 14.2+ (App Router)
- **Language**: TypeScript 5.4+
- **State Management**: Zustand
- **UI Framework**: Chakra UI v3 (Panda CSS)
- **Data Fetching**: TanStack Query v5 (React Query)
- **Package Manager**: pnpm

### 표준 디렉토리 구조

```typescript
src/
├── __mocks__/              # 테스트 Mock 데이터
├── actions/                # Server Actions
├── apis/                   # API 레이어
│   ├── @http-client/      # HTTP 클라이언트 설정
│   ├── [domain]/          # 도메인별 API
│   │   ├── types/
│   │   │   ├── dto/       # Data Transfer Object
│   │   │   └── model/     # 도메인 모델
│   │   ├── [Domain]Api.ts        # API 함수
│   │   ├── [Domain]Api.query.ts  # useQuery 훅
│   │   └── [Domain]Api.mutation.ts # useMutation 훅
│   └── s3-file-uploader/  # 파일 업로드 API
│
├── app/                    # Next.js App Router
│   ├── _source/           # 앱 전역 소스
│   │   ├── components/    # 전역 컴포넌트
│   │   └── context/       # 전역 Context
│   ├── [page]/            # 페이지 디렉토리
│   │   ├── _source/       # 페이지 전용 소스
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   └── types/
│   │   └── page.tsx
│   ├── api/               # API Routes
│   ├── layout.tsx
│   ├── page.tsx
│   ├── not-found.tsx
│   ├── error.tsx
│   ├── robots.ts
│   └── sitemap.xml
│
├── components/             # 재사용 가능한 컴포넌트
│   ├── @drawer/           # 드로어 컴포넌트 (@ 접두사)
│   ├── @layout/           # 레이아웃 컴포넌트
│   │   └── page-layout/
│   ├── @modal/            # 모달 컴포넌트
│   ├── @template/         # 템플릿 컴포넌트
│   └── ui/                # Chakra UI 확장 컴포넌트
│
├── configs/                # 설정 파일
├── constants/              # 상수
├── generated/              # 자동 생성 파일
│   ├── fonts/             # 폰트 타입 자동 생성
│   ├── icons/             # SVG → React 컴포넌트
│   ├── path/              # 이미지/라우트 경로 타입
│   └── tokens/            # 테마 토큰 타입
│
├── hooks/                  # 전역 커스텀 훅
├── providers/              # Context Provider
├── scripts/                # 유틸리티 스크립트
├── stores/                 # Zustand 상태 관리
│   ├── cookie/            # 쿠키 기반 상태
│   ├── global/            # 전역 상태 (theme 등)
│   ├── local/             # localStorage 연동
│   └── session/           # sessionStorage 연동
│
├── types/                  # 전역 타입 정의
└── utils/                  # 유틸리티 함수
    └── middleware/        # 미들웨어
```

### 주요 패턴 및 규칙

#### 1. **_source/ 패턴** (핵심)
```typescript
// 페이지별 소스 코드 격리
app/
├── _source/              // ✅ 앱 전역에서 사용되는 소스
│   ├── components/
│   └── context/
├── login/
│   ├── _source/          // ✅ login 페이지에서만 사용
│   │   ├── components/
│   │   ├── hooks/
│   │   └── types/
│   └── page.tsx
└── campaigns/
    ├── _source/          // ✅ campaigns에서만 사용
    └── [id]/
        ├── _source/      // ✅ [id] 페이지에서만 사용
        └── page.tsx
```

**원칙**:
- 한 페이지에서만 사용 → 해당 페이지의 `_source/`
- 한 도메인에서만 사용 → 해당 도메인의 `_source/`
- 여러 곳에서 사용 → `app/_source/` (전역)
- 외부에서 import 가능 → `components/`, `hooks/`, `utils/`

#### 2. **@ 접두사 컴포넌트 분류**
```typescript
components/
├── @drawer/      // 드로어 전용 컴포넌트
├── @layout/      // 레이아웃 전용 컴포넌트
├── @modal/       // 모달 전용 컴포넌트
├── @template/    // 템플릿/공용 복합 컴포넌트
└── ui/           // Chakra UI 기반 기본 UI 컴포넌트
```

**사용 목적**:
- 컴포넌트 역할을 디렉토리명으로 명확히 표현
- IDE에서 @ 접두사로 빠르게 필터링 가능
- 용도별 그룹핑으로 탐색 효율성 증대

#### 3. **APIs 구조화** (React Query 중심)
```typescript
apis/
├── @http-client/           // HTTP 클라이언트 설정
│   ├── client.ts
│   └── interceptors.ts
│
└── campaign/               // 도메인별 API
    ├── types/
    │   ├── dto/           // 서버 요청/응답 타입
    │   │   ├── CampaignRequest.ts
    │   │   └── CampaignResponse.ts
    │   └── model/         // 프론트엔드 모델
    │       └── Campaign.ts
    │
    ├── CampaignApi.ts           // API 함수 정의
    ├── CampaignApi.query.ts     // useQuery 훅 (GET)
    └── CampaignApi.mutation.ts  // useMutation 훅 (POST/PUT/DELETE)
```

**명명 규칙**:
- API 함수 파일: `[Domain]Api.ts`
- Query 훅: `[Domain]Api.query.ts` → `useCampaignQuery()`, `useCampaignDetailQuery()`
- Mutation 훅: `[Domain]Api.mutation.ts` → `useCreateCampaignMutation()`
- DTO 타입: `[Operation][Domain]Request/Response` (예: `CreateCampaignRequest`)

#### 4. **Stores 분류 체계** (Zustand)
```typescript
stores/
├── cookie/         // 쿠키 기반 상태 (토큰, 인증 정보)
│   └── auth.ts
├── global/         // 전역 상태 (테마, 언어 설정)
│   └── theme.ts
├── local/          // localStorage 연동 (사용자 설정)
│   └── user-preferences.ts
└── session/        // sessionStorage 연동 (임시 데이터)
    └── campaign.ts
```

**선택 기준**:
- **cookie**: 서버 접근 필요, 보안 중요 (인증 토큰)
- **global**: 앱 전체 공유, 새로고침 시 초기화 OK (테마)
- **local**: 지속 보관, 사용자별 설정 (선호도)
- **session**: 세션 중 유지, 탭 간 독립 (작성 중인 폼)

#### 5. **Generated 자동 생성 파일**
```typescript
generated/
├── fonts/          // next/font 타입 자동 생성
├── icons/          // SVG → React 컴포넌트 자동 변환
├── path/           // 이미지/라우트 경로 타입 안전성
└── tokens/         // Chakra UI 테마 토큰 타입
```

**자동화 스크립트**:
- `pnpm run tokript gen:api` - API 함수 생성
- `pnpm run tokript gen:icon` - SVG 아이콘 변환
- 빌드 시 자동 생성되므로 직접 수정 금지

#### 6. **Actions (Server Actions)**
```typescript
actions/
├── campaign/
│   ├── createCampaign.action.ts
│   └── updateCampaign.action.ts
└── media/
    └── uploadMedia.action.ts
```

**사용 시기**:
- 서버 컴포넌트에서 데이터 변경 작업
- Form Action으로 직접 사용
- Client Component는 React Query mutation 사용 권장

#### 7. **Types 구조화**
```typescript
types/
├── api/            // API 관련 공통 타입
├── common/         // 전역 공통 타입
└── [domain]/       // 도메인별 타입 (필요 시)
```

**원칙**:
- 페이지/도메인 전용 타입 → `_source/types/`
- API 타입 → `apis/[domain]/types/`
- 전역 공통 타입만 → `types/`

---

## 📊 현황 분석

### 프로젝트 규모

- **총 파일 수**: 226개 (TypeScript/TSX)
- **총 코드 라인**: ~31,710줄
- **페이지 수**: 32개 (App Router)
- **주요 디렉토리 크기**:
  - `app/`: 532KB (최대)
  - `features/`: 336KB
  - `components/`: 296KB
  - `lib/`: 188KB
  - `generated/`: 84KB

### 현재 폴더 구조

```
frontend/src/
├── app/                           # Next.js App Router (532KB)
│   ├── (admin)/admin/            # 관리자 페이지 (그룹 라우팅)
│   ├── admin/login/              # 관리자 로그인
│   ├── api/                      # API Routes
│   ├── campaign/                 # 캠페인 생성 플로우
│   ├── campaigns/                # 캠페인 목록
│   ├── media-*/                  # 매체 관련 페이지들
│   └── profile/                  # 프로필
│
├── components/                    # 공용 컴포넌트 (296KB)
│   ├── layouts/                  # 레이아웃
│   ├── shared/                   # 공통 컴포넌트
│   │   └── auth/                # 인증 관련
│   └── ui/                       # UI 컴포넌트
│       ├── icons/               # 아이콘
│       ├── modal/               # 모달
│       └── modal-v2/            # 모달 v2 (중복?)
│
├── features/                      # 도메인 기반 모듈 (336KB)
│   ├── admin/                    # 관리자 도메인
│   │   └── components/
│   ├── auth/                     # 인증 도메인
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── types/
│   │   └── utils/
│   ├── campaign/                 # 캠페인 도메인
│   │   ├── components/
│   │   ├── constants/
│   │   ├── hooks/
│   │   ├── types/
│   │   └── utils/
│   ├── home/                     # 홈 도메인
│   │   └── components/
│   ├── map/                      # 지도 도메인
│   │   ├── components/
│   │   │   ├── base/
│   │   │   ├── composites/
│   │   │   ├── core/
│   │   │   └── specialized/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── types/
│   │   └── utils/
│   ├── media/                    # 매체 도메인
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── types/
│   │   └── utils/
│   └── user/                     # 사용자 도메인
│       ├── components/
│       ├── hooks/
│       ├── types/
│       └── utils/
│
├── generated/                     # 자동 생성 파일 (84KB)
│   └── swagger/                  # Swagger 코드 생성
│       ├── @http-client/
│       ├── @types/
│       ├── @utils/
│       └── [API명]/              # 한글 디렉토리명
│
├── hooks/                         # 공용 훅 (20KB)
│   └── campaign/
│
├── lib/                           # 라이브러리 (188KB)
│   ├── api/
│   │   └── services/
│   ├── constants/
│   ├── server/
│   │   └── repositories/
│   ├── services/
│   ├── utils/
│   └── validators/
│
├── stores/                        # 상태 관리 (28KB)
│   └── campaign/
│
├── types/                         # 타입 정의 (8KB)
│   └── campaign/
│
├── configs/                       # 설정 (4KB)
│   └── axios/
│
├── constants/                     # 상수 (4KB)
│
├── styles/                        # 스타일 (8KB)
│
└── providers/                     # Provider (0KB - 거의 비어있음)
```

---

## ❌ 문제점 분석

### 1. 구조적 문제

#### 1.1 혼재된 아키텍처 패턴

- ❌ **Features 패턴**: `features/` (도메인 기반)
- ❌ **전통적 패턴**: `components/`, `hooks/`, `lib/`, `stores/`, `types/` (역할 기반)
- ❌ **App Router 패턴**: `app/[page]/_components/` (페이지 기반)
- **결과**: 같은 도메인 코드가 3곳 이상에 분산

#### 1.2 중복 및 불명확한 경계

```
중복 사례:
- hooks/ vs features/[domain]/hooks/
- types/ vs features/[domain]/types/
- lib/api/ vs generated/swagger/
- components/ui/modal/ vs components/ui/modal-v2/
- components/shared/auth/ vs features/auth/
```

#### 1.3 네이밍 일관성 부족

- `media-list`, `media-detail`, `media-search`, `media-bookmark` (4개로 분리)
- `campaign` vs `campaigns` (단수/복수 혼재)
- 한글 디렉토리명: `generated/swagger/Admin사용자/`

#### 1.4 스케일링 한계

- `lib/` 폴더가 역할별로만 구분되어 도메인별 관리 어려움
- `generated/swagger/` 내 한글 디렉토리명으로 협업 문제
- 페이지별 `_components/` 미사용 (회사 표준 불이행)

### 2. 기술 부채

#### 2.1 회사 표준 불이행

회사에서 제시한 구조와 실제 구현 불일치:

| 회사 표준                                         | 현재 상태                         | 문제                      |
| ------------------------------------------------- | --------------------------------- | ------------------------- |
| `app/[page]/_source/`                             | 미사용                            | 페이지별 소스 관리 부재   |
| `apis/`                                           | `lib/api/` + `generated/swagger/` | 이중 구조                 |
| `components/@[category]/`                         | `components/[category]/`          | 카테고리 표기법 불일치    |
| `generated/fonts/`, `icons/`, `path/`             | 일부만 존재                       | 불완전한 자동 생성 시스템 |
| `stores/cookie/`, `global/`, `local/`, `session/` | `stores/campaign/`                | 상태 관리 분류 방식 상이  |

#### 2.2 기술적 문제

- Swagger 코드 생성 결과물의 한글 디렉토리명
- Modal v1/v2 병존 (마이그레이션 미완료)
- `providers/` 폴더는 존재하나 거의 비어있음

---

## 🎯 목표 구조 설계

### 설계 원칙

1. **회사 표준 100% 준수**: 제시된 폴더 구조 완전 이행
2. **도메인 중심 설계**: Feature-Sliced Design 방식 적용
3. **명확한 경계**: 전역/도메인/페이지 컴포넌트 엄격 분리
4. **확장성**: 새 기능 추가 시 구조 변경 최소화
5. **자동화 우선**: 코드 생성, 경로 관리 자동화

### 목표 폴더 구조

```
frontend/
├── public/                       # 정적 자원
│   ├── fonts/                   # 폰트 파일
│   ├── icons/                   # SVG 아이콘
│   └── images/                  # 이미지 파일
│
└── src/
    ├── actions/                  # Server Actions
    │   └── cookie.ts            # 쿠키 관련
    │
    ├── app/                      # App Router (페이지 라우팅)
    │   ├── _source/             # 앱 전역 소스 ⭐
    │   │   ├── components/     # 공통 컴포넌트
    │   │   ├── contents/       # 페이지 콘텐츠
    │   │   └── context/        # React Context
    │   │
    │   ├── api/                 # API Routes
    │   │   └── cache/          # 캐시 무효화 API
    │   │
    │   ├── admin/
    │   │   ├── _source/        # 관리자 영역 전용 소스 ⭐
    │   │   │   ├── components/
    │   │   │   ├── hooks/
    │   │   │   ├── types/
    │   │   │   └── utils/
    │   │   ├── login/
    │   │   │   └── page.tsx
    │   │   ├── campaigns/
    │   │   │   ├── _source/   # 관리자 캠페인 페이지 전용 ⭐
    │   │   │   └── page.tsx
    │   │   ├── media/
    │   │   └── inquiries/
    │   │
    │   ├── (user)/             # 사용자 영역 (그룹 라우팅)
    │   │   ├── _source/        # 사용자 영역 전용 소스 ⭐
    │   │   ├── campaign/
    │   │   │   ├── _source/   # 캠페인 생성 영역 전용 ⭐
    │   │   │   ├── enterprise/
    │   │   │   │   ├── _source/  ⭐
    │   │   │   │   ├── step-1/
    │   │   │   │   │   ├── _source/  ⭐
    │   │   │   │   │   └── page.tsx
    │   │   │   │   └── ...
    │   │   │   └── local/
    │   │   ├── campaigns/
    │   │   │   ├── _source/   ⭐
    │   │   │   ├── [id]/
    │   │   │   │   ├── _source/  ⭐
    │   │   │   │   └── page.tsx
    │   │   │   └── page.tsx
    │   │   ├── media/
    │   │   │   ├── _source/   # 통합 매체 영역 ⭐
    │   │   │   ├── list/
    │   │   │   │   ├── _source/  ⭐
    │   │   │   │   └── page.tsx
    │   │   │   ├── search/
    │   │   │   ├── bookmark/
    │   │   │   └── [id]/      # 상세
    │   │   ├── profile/
    │   │   └── page.tsx       # 홈
    │   │
    │   ├── login/
    │   │   ├── _source/        ⭐
    │   │   └── page.tsx
    │   │
    │   ├── social/
    │   │   └── callback/
    │   │       ├── _source/    ⭐
    │   │       └── page.tsx
    │   │
    │   ├── layout.tsx          # 루트 레이아웃
    │   ├── page.tsx            # 루트 리다이렉트
    │   ├── not-found.tsx
    │   ├── error.tsx
    │   ├── robots.ts
    │   └── sitemap.xml
    │
    ├── components/              # 공용 컴포넌트
    │   ├── @drawer/            # 드로어 컴포넌트 ⭐
    │   ├── @layout/            # 레이아웃 관련 ⭐
    │   ├── @modal/             # 모달 컴포넌트 ⭐
    │   ├── @template/          # 템플릿 컴포넌트 ⭐
    │   ├── ui/                 # UI 컴포넌트 (Chakra UI v3)
    │   │   ├── avatar.tsx
    │   │   ├── button.tsx
    │   │   ├── dialog.tsx     # Modal 통합 완료
    │   │   └── ...
    │   ├── form-helper.tsx
    │   └── image-as-next.tsx
    │
    ├── configs/                 # 앱 설정 파일
    │   ├── fetch/              # Fetch 클라이언트 설정
    │   ├── react-query/        # TanStack Query 설정
    │   ├── theme/              # Chakra UI v3 테마
    │   │   ├── recipes/       # 컴포넌트 스타일
    │   │   ├── slot-recipes/  # 복합 컴포넌트 스타일
    │   │   ├── semantic-tokens/ # 시맨틱 토큰
    │   │   └── tokens/        # 디자인 토큰
    │   └── env.ts              # 환경변수 타입
    │
    ├── constants/               # 상수 정의
    │   └── [domain].ts         # 도메인별 상수
    │
    ├── generated/               # 자동 생성 파일
    │   ├── fonts/              # 폰트 설정 ⭐
    │   ├── icons/              # SVG → React 컴포넌트 ⭐
    │   ├── path/               # 이미지/라우트 경로 객체 ⭐
    │   ├── tokens/             # 테마 타입 정의 ⭐
    │   └── swagger/            # Swagger 코드 생성
    │       ├── @http-client/
    │       ├── @types/
    │       ├── @utils/
    │       ├── admin-users/   # 한글 → 영문 변환 ⭐
    │       ├── admin-terms/
    │       ├── media-categories/
    │       ├── user-users/
    │       └── user-terms/
    │
    ├── hooks/                   # 공용 훅
    │   ├── useAuth.ts          # 인증
    │   ├── useToast.ts         # 토스트
    │   └── useDebounce.ts      # 유틸리티 훅
    │
    ├── providers/               # Context Providers
    │   ├── app-provider.tsx    # 앱 전체 프로바이더 ⭐
    │   └── theme-provider.tsx  # 테마 프로바이더 ⭐
    │
    ├── stores/                  # Zustand 상태 관리
    │   ├── cookie/             # 쿠키 상태 ⭐
    │   ├── global/             # 전역 상태 ⭐
    │   ├── local/              # 로컬 상태 (localStorage) ⭐
    │   └── session/            # 세션 상태 (sessionStorage) ⭐
    │
    ├── types/                   # 공용 타입 정의
    │   ├── common.ts           # 공통 타입
    │   └── index.ts
    │
    └── utils/                   # 유틸리티 함수
        ├── format.ts           # 포맷팅
        ├── validation.ts       # 검증
        └── date.ts             # 날짜
```

### 주요 변경 사항

#### ✅ 추가 (회사 표준 준수)

1. **`apis/` 디렉토리**: React Query 기반 API 관리
2. **`_source/` 패턴**: 모든 페이지 및 영역별로 적용
3. **`components/@[category]/`**: @ 접두사로 카테고리 명확화
4. **`generated/` 확장**: fonts, icons, path, tokens 자동 생성
5. **`stores/` 재구성**: cookie, global, local, session 분류
6. **`providers/` 활성화**: app-provider, theme-provider

#### ❌ 제거

1. **`features/` 삭제**: `app/_source/`와 `apis/`로 재배치
2. **`lib/` 삭제**: `apis/`, `utils/`, `configs/`로 재배치
3. **중복 제거**: modal v1 삭제, hooks/types 통합

#### 🔄 변경

1. **페이지 재구성**: 도메인별 그룹 라우팅 적용
2. **API 통합**: `lib/api/` + `generated/swagger/` → `apis/`로 통합
3. **한글 디렉토리명**: 영문으로 변환

---

## 🚀 마이그레이션 전략

### 전략 개요

**접근 방식**: Strangler Fig Pattern (점진적 교체)

- 새 구조와 구 구조를 병행 운영
- 도메인별로 단계적 마이그레이션
- 각 단계마다 테스트 및 검증
- 안정화 후 다음 단계 진행

### 마이그레이션 원칙

1. **무중단 개발**: 기능 개발과 병행 가능
2. **점진적 개선**: 작은 단위로 자주 배포
3. **롤백 가능**: 각 단계별 롤백 가능
4. **테스트 우선**: 이동 전후 동작 검증
5. **문서화 동시**: 변경 사항 실시간 문서화

---

## 📅 실행 계획

### Phase 0: 사전 준비 (1주)

#### 목표

- 마이그레이션 환경 구축
- 자동화 도구 준비
- 팀 내 합의

#### 작업 항목

- [ ] 브랜치 전략 수립 (`feature/folder-restructure`)
- [ ] 자동화 스크립트 작성
  - [ ] import 경로 자동 변환 스크립트
  - [ ] 파일 이동 검증 스크립트
  - [ ] 사용하지 않는 파일 탐지 스크립트
- [ ] 테스트 전략 수립
  - [ ] E2E 테스트 시나리오 작성
  - [ ] 단위 테스트 커버리지 확인
- [ ] 팀 교육 및 문서화
  - [ ] 새 폴더 구조 가이드 작성
  - [ ] 컨벤션 문서 업데이트

**완료 조건**: 자동화 스크립트 동작 확인, 팀 합의 완료

---

### Phase 1: 기초 구조 구축 (1주)

#### 목표

- 회사 표준 기본 구조 생성
- 자동 생성 시스템 구축

#### 작업 항목

**1.1 디렉토리 생성**

```bash
# 회사 표준 디렉토리 생성
mkdir -p src/apis/@http-client
mkdir -p src/app/_source/{components,contents,context}
mkdir -p src/components/@{drawer,layout,modal,template}
mkdir -p src/generated/{fonts,icons,path,tokens}
mkdir -p src/stores/{cookie,global,local,session}
mkdir -p src/providers
```

**1.2 자동 생성 시스템**

- [ ] `generated/fonts/`: 폰트 설정 자동 생성
- [ ] `generated/icons/`: SVG → React 컴포넌트 변환
- [ ] `generated/path/`: 이미지/라우트 경로 타입 안전 객체
- [ ] `generated/tokens/`: 테마 타입 정의 생성

**1.3 Provider 구성**

- [ ] `providers/app-provider.tsx` 작성
- [ ] `providers/theme-provider.tsx` 작성
- [ ] `app/layout.tsx`에 통합

**완료 조건**:

- 새 디렉토리 구조 생성 완료
- 자동 생성 스크립트 동작 확인
- Provider 정상 작동

---

### Phase 2: Swagger 한글 디렉토리명 영문 변환 (1주)

#### 목표

- ✅ **`generated/swagger/`는 이미 사내 표준 구조** (API 클래스 + React Query 훅)
- **한글 디렉토리명만 영문으로 변환**
- `lib/api/services/` 중복 제거

#### 현재 상태 분석

```typescript
// ✅ 이미 완벽한 구조 (사내 표준)
generated/swagger/
├── @http-client/           // HTTP 클라이언트 (완료)
├── @types/                 // 공통 타입 (완료)
├── Admin사용자/            // ❌ 한글 디렉토리명
│   ├── Admin사용자.api.ts      // ✅ API 클래스
│   └── Admin사용자.query.ts    // ✅ useQuery 훅
└── ...

// 문제점: 한글 디렉토리명만 수정 필요
```

**중요**: `apis/` 디렉토리를 **새로 만들 필요 없음**. 이미 `generated/swagger/`가 완벽하게 구성되어 있습니다!

#### 작업 항목

**2.1 Swagger 생성 스크립트 수정** (가장 중요)

현재 프로젝트의 Swagger 생성 설정 확인:

```bash
# Swagger 생성 설정 파일 위치 확인
# 1. tok-cli.config.ts 또는
# 2. package.json scripts 또는
# 3. swagger-codegen.config.json
```

**디렉토리명 변환 규칙 설정**:
```json
{
  "outputPath": "generated/swagger",
  "directoryNameTransform": {
    "Admin사용자": "admin-users",
    "Admin약관": "admin-terms",
    "Media카테고리": "media-categories",
    "User사용자": "user-users",
    "User약관": "user-terms"
  }
}
```

**2.2 Swagger 재생성**

```bash
# 1. 기존 한글 디렉토리 백업
cp -r src/generated/swagger src/generated/swagger.backup

# 2. Swagger 재생성
pnpm run tokript gen:api  # 또는 npm run generate:api

# 3. 생성 결과 확인
ls -la src/generated/swagger/

# 예상 결과:
# ✅ admin-users/
# ✅ admin-terms/
# ✅ media-categories/
# ✅ user-users/
# ✅ user-terms/
```

**2.3 Import 경로 자동 변경**

```bash
# 한글 → 영문 import 경로 일괄 변경
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i '' \
  -e 's|generated/swagger/Admin사용자|generated/swagger/admin-users|g' \
  -e 's|generated/swagger/Admin약관|generated/swagger/admin-terms|g' \
  -e 's|generated/swagger/Media카테고리|generated/swagger/media-categories|g' \
  -e 's|generated/swagger/User사용자|generated/swagger/user-users|g' \
  -e 's|generated/swagger/User약관|generated/swagger/user-terms|g' \
  {} +

# 또는 tsconfig paths 활용
# tsconfig.json에서:
{
  "compilerOptions": {
    "paths": {
      "@/apis/*": ["./generated/swagger/*"]
    }
  }
}
```

**2.4 중복 코드 제거**

```bash
# lib/api/services/ 삭제 (generated/swagger로 대체)
rm -rf src/lib/api/services/

# lib/api/client.ts 확인
# → generated/swagger/@http-client/ 와 중복 시 삭제
```

**변경해야 할 파일 목록**:

```bash
# Import 경로 사용하는 모든 파일 찾기
grep -r "from.*generated/swagger/Admin사용자" src/
grep -r "from.*generated/swagger/Admin약관" src/
grep -r "from.*generated/swagger/Media카테고리" src/
grep -r "from.*generated/swagger/User사용자" src/
grep -r "from.*generated/swagger/User약관" src/

# lib/api/services/ 대신 generated/swagger 사용하는 파일 찾기
grep -r "from.*lib/api/services" src/
```

**2.5 검증**

- [ ] Swagger 재생성 후 영문 디렉토리명 확인
- [ ] 모든 import 경로 변경 완료
- [ ] `pnpm run build` 성공
- [ ] `pnpm run type-check` 성공
- [ ] 런타임 API 호출 정상 작동

**2.6 기존 백업 삭제**

```bash
# 모든 검증 완료 후
rm -rf src/generated/swagger.backup
rm -rf src/lib/api/  # 더 이상 사용하지 않는 경우
```

#### 완료 조건

- ✅ Swagger 디렉토리명 모두 영문으로 변환
- ✅ 모든 import 경로 업데이트 완료
- ✅ `lib/api/services/` 중복 제거
- ✅ 빌드 및 타입 체크 성공
- ✅ API 호출 정상 작동

#### 참고 사항

**왜 `apis/`를 만들지 않나요?**

현재 `generated/swagger/`는 이미:
- ✅ API 클래스 정의 (`*.api.ts`)
- ✅ React Query 훅 (`*.query.ts`)
- ✅ HTTP 클라이언트 설정 (`@http-client/`)
- ✅ 타입 정의 (`@types/`)

모두 갖추고 있어 **사내 표준과 100% 일치**합니다!

**커스텀 API가 필요한 경우만** 별도로 관리:
```typescript
// Swagger로 생성되지 않는 특수 API만
src/apis/
└── custom/
    ├── s3-uploader/      // 파일 업로드
    └── websocket/        // 실시간 통신
```

---

## 📂 상세 파일 이동 매핑 (File Migration Mapping)

### 개요

이 섹션은 **실제 파일 단위**로 어디에서 어디로 이동해야 하는지를 명확히 합니다.
각 Phase에서 참조하여 파일 유실 없이 마이그레이션을 수행할 수 있습니다.

### features/ 디렉토리 완전 매핑 (59개 파일)

#### 1. features/admin/ → app/admin/\_source/ (6개 파일)

```bash
# 이동할 파일 목록
features/admin/components/data-table.tsx      → app/admin/_source/components/data-table.tsx
features/admin/components/error.tsx           → app/admin/_source/components/error.tsx
features/admin/components/form-fields.tsx     → app/admin/_source/components/form-fields.tsx
features/admin/components/loading.tsx         → app/admin/_source/components/loading.tsx
features/admin/components/notification.tsx    → app/admin/_source/components/notification.tsx
features/admin/index.ts                       → app/admin/_source/index.ts
```

**영향받는 페이지** (import 경로 수정 필요):

- `app/(admin)/admin/inquiries/page.tsx`
- `app/(admin)/admin/campaigns/list/page.tsx`
- `app/(admin)/admin/campaigns/pending/page.tsx`
- `app/(admin)/admin/media/list/page.tsx`
- `app/(admin)/admin/layout.tsx`

**import 변경 예시**:

```typescript
// Before
import { DataTable } from '@/features/admin'

// After
import { DataTable } from '@/app/admin/_source'
```

---

#### 2. features/auth/ → 전역 + app/login/\_source/ (auth는 전역 사용)

```bash
# 컴포넌트 (로그인 페이지 전용)
features/auth/components/*                    → app/login/_source/components/

# 전역 Hook (여러 곳에서 사용)
features/auth/hooks/*                         → hooks/auth/

# 전역 Types (API, 컴포넌트에서 공통 사용)
features/auth/types/*                         → types/auth.ts

# 전역 Utils (인증 로직)
features/auth/utils/*                         → utils/auth.ts

# index.ts는 분산
features/auth/index.ts                        → [각 위치에서 개별 export]
```

**영향받는 파일**:

- `app/login/page.tsx`
- `app/social/callback/page.tsx`
- `components/layouts/Header.tsx` (로그인 상태 확인)
- `components/shared/auth/login-modal.tsx`
- `components/shared/auth/signup-modal.tsx`
- 기타 인증 상태를 사용하는 모든 컴포넌트

---

#### 3. features/campaign/ → app/(user)/campaign/\_source/ + campaigns/\_source/ (가장 복잡)

```bash
# Campaign 생성 관련 컴포넌트
features/campaign/components/campaign-layout/*  → app/(user)/campaign/_source/components/layout/
features/campaign/components/enterprise/*       → app/(user)/campaign/enterprise/_source/components/
features/campaign/components/local/*            → app/(user)/campaign/local/_source/components/
features/campaign/components/media-showcase/*   → app/(user)/campaign/_source/components/media-showcase/

# Campaign 관리 관련 hooks (목록, 상세)
features/campaign/hooks/use-campaign-data.ts          → app/(user)/campaigns/_source/hooks/use-campaign-data.ts
features/campaign/hooks/use-media-management.ts       → app/(user)/campaign/_source/hooks/use-media-management.ts
features/campaign/hooks/index.ts                      → [분산]

# 공통 타입 및 유틸
features/campaign/types/index.ts              → app/(user)/campaign/_source/types/index.ts
features/campaign/utils/feature-flags.ts      → app/(user)/campaign/_source/utils/feature-flags.ts
features/campaign/constants/*                 → app/(user)/campaign/_source/constants/
```

**영향받는 페이지** (19개 이상):

```
# Campaign 생성 플로우 (Enterprise)
- app/campaign/enterprise/step-1/page.tsx
- app/campaign/enterprise/step-2/page.tsx
- app/campaign/enterprise/step-3/page.tsx
- app/campaign/enterprise/step-4/page.tsx
- ... (총 10+ steps)

# Campaign 생성 플로우 (Local)
- app/campaign/local/step-1/page.tsx
- app/campaign/local/step-2/page.tsx
- app/campaign/local/step-3/page.tsx
- ... (총 5+ steps)

# AI Report
- app/campaign/ai-report/_components/ai-report-content.tsx
- app/campaign/ai-report/_components/map-view-section.tsx
- app/campaign/ai-report/_components/media-list-section.tsx

# Campaign 목록/상세
- app/campaigns/page.tsx
- app/campaigns/_components/campaign-list-content.tsx
- app/campaigns/[id]/page.tsx
- app/campaigns/[id]/_components/campaign-detail-content.tsx
```

**주의사항**:

- campaign (단수) = 캠페인 생성
- campaigns (복수) = 캠페인 목록/상세
- 두 영역의 컴포넌트는 명확히 분리

---

#### 4. features/home/ → app/\_source/components/home/ (홈 페이지 전용)

```bash
features/home/components/advertiser-card.tsx          → app/_source/components/home/advertiser-card.tsx
features/home/components/alternative-link.tsx         → app/_source/components/home/alternative-link.tsx
features/home/components/hero-section.tsx             → app/_source/components/home/hero-section.tsx
features/home/index.ts                                → app/_source/components/home/index.ts
```

**영향받는 페이지**:

- `app/page.tsx` (루트 페이지)

---

#### 5. features/map/ → app/\_source/components/map/ (여러 도메인에서 공통 사용)

```bash
# 핵심 Map 컴포넌트 (전역 사용)
features/map/components/core/naver-map-script.tsx    → app/_source/components/map/core/naver-map-script.tsx
features/map/components/core/naver-map.tsx            → app/_source/components/map/core/naver-map.tsx

# Base 컴포넌트 (재사용 가능한 기본 컴포넌트)
features/map/components/base/map-controls.tsx         → app/_source/components/map/base/map-controls.tsx
features/map/components/base/map-overlay.tsx          → app/_source/components/map/base/map-overlay.tsx
features/map/components/base/map-container.tsx        → app/_source/components/map/base/map-container.tsx
features/map/components/base/index.ts                 → app/_source/components/map/base/index.ts

# Composites (조합 컴포넌트)
features/map/components/composites/filterable-map.tsx → app/_source/components/map/composites/filterable-map.tsx
features/map/components/composites/expandable-map.tsx → app/_source/components/map/composites/expandable-map.tsx
features/map/components/composites/index.ts           → app/_source/components/map/composites/index.ts

# Specialized (도메인 특화) - 각 도메인으로 이동
features/map/components/specialized/media-detail-map.tsx  → app/(user)/media/_source/components/media-detail-map.tsx
features/map/components/specialized/media-list-map.tsx    → app/(user)/media/_source/components/media-list-map.tsx
features/map/components/specialized/campaign-map.tsx      → app/(user)/campaign/_source/components/campaign-map.tsx
features/map/components/specialized/index.ts              → [분산]

# 레거시 파일 (중복, 삭제 예정)
features/map/components/naver-map-script.tsx         → [삭제 - core/naver-map-script.tsx 사용]
features/map/components/naver-map.tsx                 → [삭제 - core/naver-map.tsx 사용]

# Context (전역)
features/map/context/map-context.tsx                  → app/_source/context/map-context.tsx

# Hooks (전역)
features/map/hooks/use-map-filter.ts                  → hooks/use-map-filter.ts
features/map/hooks/use-map-expand.ts                  → hooks/use-map-expand.ts
features/map/hooks/use-map-markers.ts                 → hooks/use-map-markers.ts
features/map/hooks/index.ts                           → hooks/map.ts (re-export)

# Types (전역)
features/map/types/index.ts                           → types/map.ts

# Utils (전역)
features/map/utils/*                                  → utils/map.ts
```

**영향받는 페이지** (가장 많음):

```
# Media 관련
- app/media-list/media-list-client.tsx
- app/media-detail/[id]/media-detail-client.tsx
- app/media-search/page.tsx
- app/media-bookmark/media-bookmark-client.tsx

# Campaign 관련
- app/campaign/ai-report/_components/map-view-section.tsx
- app/campaign/enterprise/step-*/page.tsx (여러 step)
- app/campaign/local/step-*/page.tsx

# Admin 관련
- app/(admin)/admin/campaigns/*/page.tsx
```

**주의사항**:

- Map 컴포넌트는 Media, Campaign, Admin 모든 영역에서 사용
- Core/Base/Composites는 전역 위치에 유지
- Specialized는 각 도메인으로 이동

---

#### 6. features/media/ → app/(user)/media/\_source/

```bash
features/media/components/location-filter.tsx         → app/(user)/media/_source/components/location-filter.tsx
features/media/components/media-card.tsx              → app/(user)/media/_source/components/media-card.tsx
features/media/hooks/*                                → app/(user)/media/_source/hooks/
features/media/types/*                                → app/(user)/media/_source/types/
features/media/utils/*                                → app/(user)/media/_source/utils/
features/media/index.ts                               → app/(user)/media/_source/index.ts
```

**영향받는 페이지**:

- `app/media-list/media-list-client.tsx`
- `app/media-detail/[id]/media-detail-client.tsx`
- `app/media-search/page.tsx`
- `app/media-bookmark/media-bookmark-client.tsx`
- `app/campaign/ai-report/_components/media-list-section.tsx` (Campaign에서도 사용)

---

#### 7. features/user/ → app/(user)/\_source/

```bash
features/user/components/*                            → app/(user)/_source/components/
features/user/hooks/*                                 → app/(user)/_source/hooks/
features/user/types/*                                 → app/(user)/_source/types/
features/user/utils/*                                 → app/(user)/_source/utils/
features/user/index.ts                                → app/(user)/_source/index.ts
```

**영향받는 페이지**:

- `app/profile/page.tsx`
- 사용자 정보를 표시하는 모든 페이지

---

### components/ 디렉토리 재구성 매핑 (47개 파일)

#### 1. components/layouts/ → components/@layout/

```bash
components/layouts/ConditionalHeader.tsx              → components/@layout/ConditionalHeader.tsx
components/layouts/Header.tsx                         → components/@layout/Header.tsx
```

---

#### 2. components/shared/ → 적절한 위치로 분산

```bash
# Auth 관련 (로그인 페이지 전용)
components/shared/auth/login-modal.tsx                → app/login/_source/components/login-modal.tsx
components/shared/auth/signup-modal.tsx               → app/login/_source/components/signup-modal.tsx

# Location Selector (전역 사용)
components/shared/location-selector.tsx               → components/@template/location-selector.tsx
```

---

#### 3. components/ui/modal/ + modal-v2/ → components/ui/dialog.tsx (통합)

```bash
# Modal v1 (삭제 예정)
components/ui/modal/index.ts                          → [통합 후 삭제]
components/ui/modal/modal-provider.tsx                → [통합 후 삭제]
components/ui/modal/modal-variants.tsx                → [통합 후 삭제]
components/ui/modal/modal.tsx                         → [통합 후 삭제]
components/ui/modal/use-modal.ts                      → [통합 후 삭제]

# Modal v2 (삭제 예정)
components/ui/modal-v2/core/*                         → [통합 후 삭제]
components/ui/modal-v2/hooks/*                        → [통합 후 삭제]
components/ui/modal-v2/store/*                        → [통합 후 삭제]
components/ui/modal-v2/styles/*                       → [통합 후 삭제]
components/ui/modal-v2/variants/*                     → [통합 후 삭제]

# ✅ Chakra UI v3 Dialog 사용 (이미 존재)
components/ui/dialog.tsx                              → [유지 - 이미 통합됨]
```

**마이그레이션 필요**:

- Modal v1/v2를 사용하는 모든 컴포넌트를 `dialog.tsx`로 변경
- `useModal()` → Chakra UI의 `useDisclosure()` 사용

---

#### 4. components/ui/icons/ → generated/icons/ (자동 생성)

```bash
components/ui/icons/*                                 → generated/icons/ (SVG 자동 변환)
```

**작업 내용**:

- SVG 파일을 React 컴포넌트로 자동 변환하는 스크립트 작성
- `generated/icons/` 폴더로 이동 후 자동 생성 시스템 구축

---

### lib/ 디렉토리 재구성 매핑

> ⚠️ **중요**: `lib/api/` 와 `generated/swagger/` 중복 확인 필수!

#### 현재 상황 분석

```bash
# ✅ 이미 존재 (사내 표준)
generated/swagger/
├── @http-client/        # HTTP 클라이언트
├── @types/              # API 타입
└── [API]/
    ├── *.api.ts        # API 클래스
    └── *.query.ts      # React Query 훅

# ❓ 확인 필요 (중복 여부)
lib/api/
├── client.ts           # HTTP 클라이언트 (중복?)
└── services/           # API 서비스 (중복?)
```

#### 1. lib/api/ → **삭제** (generated/swagger로 대체)

```bash
# ❌ 삭제 대상 (generated/swagger와 중복)
lib/api/client.ts                                     → [삭제 - generated/swagger/@http-client 사용]
lib/api/services/ai-campaign-report-service.ts        → [삭제 - Swagger 자동 생성 사용]
lib/api/services/campaign-service.ts                  → [삭제 - Swagger 자동 생성 사용]
lib/api/services/enterprise-campaign-service.ts       → [삭제 - Swagger 자동 생성 사용]
lib/api/services/locationsService.ts                  → [삭제 - Swagger 자동 생성 사용]
lib/api/services/mediaService.ts                      → [삭제 - Swagger 자동 생성 사용]
lib/api/services/mediaTypesService.ts                 → [삭제 - Swagger 자동 생성 사용]
```

**마이그레이션 방법**:

```bash
# 1. lib/api/services 사용하는 파일 찾기
grep -r "from.*lib/api/services" src/

# 2. generated/swagger 로 import 경로 변경
# Before:
import { campaignService } from '@/lib/api/services/campaign-service'

# After (Swagger 자동 생성 사용):
import { 캠페인Api } from '@/generated/swagger/Campaign/Campaign.api'
import { useV1CampaignsListQuery } from '@/generated/swagger/Campaign/Campaign.query'

# 3. lib/api/ 삭제
rm -rf src/lib/api/
```

---

#### 2. lib/server/ → **actions/** (Server Actions로 전환)

```bash
lib/server/mockDb.ts                                  → [테스트용 - 삭제]

# Server-side 로직은 actions/로 이동
lib/server/repositories/ai-campaign-report.ts         → actions/campaign/ai-report.action.ts
lib/server/repositories/campaign.ts                   → actions/campaign/campaign.action.ts
lib/server/repositories/enterprise-campaign.ts        → actions/campaign/enterprise.action.ts
lib/server/repositories/locations.ts                  → actions/location/locations.action.ts
lib/server/repositories/media.ts                      → actions/media/media.action.ts
lib/server/repositories/mediaTypes.ts                 → actions/media/types.action.ts
```

**Server Actions 형식 예시**:

```typescript
// actions/campaign/campaign.action.ts
'use server'

export async function createCampaign(data: CampaignData) {
  // 서버 측 로직
}

export async function updateCampaign(id: string, data: CampaignData) {
  // 서버 측 로직
}
```

---

#### 3. lib/services/ → **삭제 또는 generated/swagger 활용**

```bash
lib/services/bookmark-service.ts
→ [Swagger에 API 있다면] 삭제 후 generated/swagger 사용
→ [Swagger에 API 없다면] apis/custom/bookmark/ 으로 이동
```

---

#### 4. lib/constants/ → constants/

```bash
lib/constants/location.ts                             → constants/location.ts
```

---

#### 5. lib/utils/ → utils/

```bash
lib/utils/cn.ts                                       → utils/cn.ts
lib/utils/price.ts                                    → utils/price.ts
lib/utils.ts                                          → [분산 → 각 유틸 파일]
```

---

#### 6. lib/validators/ → utils/validators/

```bash
lib/validators/*                                      → utils/validators/
```

---

### stores/ 디렉토리 재구성 매핑

```bash
# 현재 Campaign Store
stores/campaign/*                                     → stores/session/campaign.ts

# 새로운 분류 체계
[신규] stores/cookie/                                 # 쿠키 기반 상태
[신규] stores/global/                                 # 전역 상태 (theme 등)
[신규] stores/local/                                  # localStorage 상태
stores/session/                                       # sessionStorage 상태
```

---

### types/ 디렉토리 재구성 매핑

```bash
# Campaign 관련 타입
types/campaign/enterprise.ts                          → app/(user)/campaign/_source/types/enterprise.ts
                                                         + apis/campaign/types/dto/enterprise.ts

# Advertiser 타입
types/advertiser.ts                                   → types/advertiser.ts (전역 유지)
```

---

### hooks/ 디렉토리 재구성 매핑

```bash
# Campaign 관련 hooks
hooks/campaign/*                                      → app/(user)/campaign/_source/hooks/
```

---

### 페이지 라우팅 재구성 매핑

#### Media 페이지 통합 (우선순위 높음)

```bash
# 기존 4개 분산 페이지
app/media-list/                                       → app/(user)/media/list/
app/media-detail/[id]/                                → app/(user)/media/[id]/
app/media-search/                                     → app/(user)/media/search/
app/media-bookmark/                                   → app/(user)/media/bookmark/
```

**세부 파일 이동**:

```bash
# 목록 페이지
app/media-list/page.tsx                               → app/(user)/media/list/page.tsx
app/media-list/media-list-client.tsx                  → app/(user)/media/list/_source/media-list-client.tsx

# 상세 페이지
app/media-detail/[id]/page.tsx                        → app/(user)/media/[id]/page.tsx
app/media-detail/[id]/media-detail-client.tsx         → app/(user)/media/[id]/_source/media-detail-client.tsx

# 검색 페이지
app/media-search/page.tsx                             → app/(user)/media/search/page.tsx

# 북마크 페이지
app/media-bookmark/page.tsx                           → app/(user)/media/bookmark/page.tsx
app/media-bookmark/media-bookmark-client.tsx          → app/(user)/media/bookmark/_source/media-bookmark-client.tsx
```

---

#### Campaign 페이지 재구성

```bash
# Campaign 생성 영역 (유지)
app/campaign/                                         → app/(user)/campaign/

# Campaign 목록/상세 (유지)
app/campaigns/                                        → app/(user)/campaigns/
```

---

### 자동 생성 파일 (generated/) 재구성

```bash
# Swagger 생성 파일 (한글 → 영문)
generated/swagger/Admin사용자/                        → generated/swagger/admin-users/
generated/swagger/Admin약관/                          → generated/swagger/admin-terms/
generated/swagger/Media카테고리/                      → generated/swagger/media-categories/
generated/swagger/User사용자/                         → generated/swagger/user-users/
generated/swagger/User약관/                           → generated/swagger/user-terms/

# 새로 추가될 자동 생성 파일
[신규] generated/fonts/                               # 폰트 설정 자동 생성
[신규] generated/icons/                               # SVG → React 컴포넌트
[신규] generated/path/                                # 이미지/라우트 경로 타입
[신규] generated/tokens/                              # 테마 타입 정의
```

---

## 📊 파일 이동 체크리스트

### features/ (59개 파일) ✅

- [ ] admin (6개)
- [ ] auth (분산)
- [ ] campaign (가장 많음)
- [ ] home (4개)
- [ ] map (20+ 개)
- [ ] media (5+ 개)
- [ ] user (분산)

### components/ (47개 파일) ✅

- [ ] layouts → @layout (2개)
- [ ] shared → 분산 (3개)
- [ ] ui/modal → dialog 통합 (10+ 개)
- [ ] ui/icons → generated (분산)

### lib/ (19개 파일) ✅

- [ ] api → apis (7개)
- [ ] server → apis (6개)
- [ ] services → apis (1개)
- [ ] constants → constants (1개)
- [ ] utils → utils (3개)
- [ ] validators → utils/validators (1개)

### stores/ ✅

- [ ] campaign → session (재분류)

### types/ ✅

- [ ] campaign → 분산
- [ ] advertiser → 유지

### hooks/ ✅

- [ ] campaign → app/\_source (재배치)

### 페이지 라우팅 ✅

- [ ] media-\* → media/ (4개 페이지)
- [ ] campaign → (user)/campaign (유지)
- [ ] campaigns → (user)/campaigns (유지)

---

### Phase 3: App Router \_source 패턴 적용 (3주)

#### 목표

- 페이지별 `_source/` 패턴 적용
- 도메인별 그룹 라우팅 재구성
- **위의 "파일 이동 매핑" 섹션 참조하여 진행**

#### 작업 항목

**3.1 앱 전역 \_source 구성**

```
app/_source/
├── components/      # 공통 레이아웃, 헤더, 푸터 등
├── contents/        # 개발 가이드, 공통 콘텐츠
└── context/         # 앱 전역 Context
```

**3.2 그룹 라우팅 재구성**

```bash
# (user) 그룹 생성 - 사용자 영역
app/(user)/
├── _source/         # 사용자 영역 공통 소스
├── campaign/
├── campaigns/
├── media/           # media-* 통합
└── profile/

# admin 그룹 유지 - 관리자 영역 (이미 존재)
app/admin/
├── _source/         # 관리자 영역 공통 소스
├── campaigns/
├── media/
└── inquiries/
```

**3.3 Media 페이지 통합** (우선순위 높음)
현재 분산된 4개 페이지 통합:

```
기존:
- app/media-list/
- app/media-detail/[id]/
- app/media-search/
- app/media-bookmark/

변경 후:
app/(user)/media/
├── _source/              # 매체 영역 공통 컴포넌트
│   ├── components/
│   │   ├── media-card.tsx
│   │   ├── media-filter.tsx
│   │   └── media-map.tsx
│   ├── hooks/
│   └── types/
├── list/
│   ├── _source/         # 목록 페이지 전용
│   └── page.tsx
├── search/
│   ├── _source/         # 검색 페이지 전용
│   └── page.tsx
├── bookmark/
│   ├── _source/         # 북마크 페이지 전용
│   └── page.tsx
└── [id]/
    ├── _source/         # 상세 페이지 전용
    └── page.tsx
```

**3.4 Campaign 페이지 정리**

```
app/(user)/campaign/
├── _source/              # 캠페인 생성 영역 공통
│   ├── components/
│   │   ├── step-navigation.tsx
│   │   └── progress-indicator.tsx
│   └── hooks/
├── enterprise/
│   ├── _source/         # 기업 캠페인 공통
│   ├── step-1/
│   │   ├── _source/
│   │   └── page.tsx
│   ├── step-2/
│   └── ...
└── local/
    ├── _source/         # 로컬 캠페인 공통
    ├── step-1/
    └── ...

app/(user)/campaigns/
├── _source/              # 캠페인 목록/상세 공통
├── [id]/
│   ├── _source/
│   └── page.tsx
└── page.tsx
```

**3.5 페이지별 \_source 적용 (단계별)**

**Week 1: Media 도메인**

- [ ] `app/(user)/media/_source/` 생성
- [ ] 공통 컴포넌트 이동 (media-card, filter, map 등)
- [ ] 각 하위 페이지 `_source/` 생성
- [ ] import 경로 업데이트

**Week 2: Campaign 도메인**

- [ ] `app/(user)/campaign/_source/` 생성
- [ ] `app/(user)/campaigns/_source/` 생성
- [ ] Step 공통 컴포넌트 이동
- [ ] 각 step별 `_source/` 생성

**Week 3: Admin 및 기타**

- [ ] `app/admin/_source/` 생성
- [ ] 관리자 공통 컴포넌트 이동
- [ ] `app/login/_source/` 생성
- [ ] `app/(user)/_source/` 생성 (전체 사용자 영역 공통)

**3.6 기존 features/ 마이그레이션**

각 `features/[domain]/`의 내용을 적절한 위치로 이동:

```
features/media/
├── components/ → app/(user)/media/_source/components/
├── hooks/      → app/(user)/media/_source/hooks/
├── types/      → app/(user)/media/_source/types/
└── utils/      → app/(user)/media/_source/utils/

features/campaign/
├── components/ → app/(user)/campaign/_source/components/
                  + app/(user)/campaigns/_source/components/
├── hooks/      → app/(user)/campaign/_source/hooks/
├── types/      → app/(user)/campaign/_source/types/
└── utils/      → app/(user)/campaign/_source/utils/

features/auth/
├── components/ → app/login/_source/components/
                  + app/_source/components/auth/
├── hooks/      → hooks/ (전역 사용)
├── types/      → types/ (전역 사용)
└── utils/      → utils/ (전역 사용)

features/map/
├── components/ → app/_source/components/map/ (여러 곳에서 사용)
├── context/    → app/_source/context/
├── hooks/      → hooks/
├── types/      → types/
└── utils/      → utils/

features/user/
├── components/ → app/(user)/_source/components/
├── hooks/      → hooks/
├── types/      → types/
└── utils/      → utils/

features/admin/
├── components/ → app/admin/_source/components/
```

**완료 조건**:

- 모든 페이지에 `_source/` 패턴 적용
- 그룹 라우팅 재구성 완료
- `features/` 디렉토리 비움 (삭제 전 단계)

---

### Phase 4: Components 재구성 (1주)

#### 목표

- @ 접두사 카테고리 적용
- 중복 컴포넌트 제거
- UI 컴포넌트 정리
- **"파일 이동 매핑 > components/ 디렉토리 재구성 매핑" 섹션 참조**

#### 작업 항목

**4.1 카테고리별 재배치**

```bash
# @ 접두사 적용
components/layouts/ → components/@layout/
components/shared/  → components/@template/ or @layout/

# 새 카테고리 생성
components/@drawer/   # 드로어 컴포넌트
components/@modal/    # 모달 컴포넌트 (v1/v2 통합)
```

**4.2 Modal 통합** (중요)

- [ ] Modal v1 → Dialog (Chakra UI v3) 마이그레이션
- [ ] Modal v2 검토 및 통합
- [ ] `components/ui/modal/`, `modal-v2/` 삭제

**4.3 공통 컴포넌트 정리**

- [ ] `components/shared/auth/` → `app/login/_source/components/`로 이동 (페이지 전용)
- [ ] 중복 컴포넌트 찾기 및 통합
- [ ] 사용하지 않는 컴포넌트 삭제

**4.4 UI 컴포넌트 정리**

- [ ] Chakra UI v3 컴포넌트 확장 체계 정리
- [ ] icons/ 폴더 → `generated/icons/`로 이동 (자동 생성)

**완료 조건**:

- @ 접두사 카테고리 적용 완료
- Modal v1/v2 통합 완료
- 중복 컴포넌트 제거
- UI 컴포넌트 체계 명확화

---

### Phase 5: Stores & Hooks 재구성 (1주)

#### 목표

- Zustand stores 회사 표준 분류 적용
- 전역 hooks 정리
- **"파일 이동 매핑 > stores/ 디렉토리 재구성 매핑" 및 "hooks/ 디렉토리 재구성 매핑" 섹션 참조**

#### 작업 항목

**5.1 Stores 재구성**

```
현재:
stores/campaign/

변경 후:
stores/
├── cookie/       # 쿠키 상태
├── global/       # 전역 상태 (현재 theme 등)
├── local/        # localStorage 연동 (사용자 설정 등)
└── session/      # sessionStorage 연동 (임시 데이터)
```

- [ ] `stores/campaign/` → `stores/session/campaign.ts` 이동
- [ ] 테마 상태 → `stores/global/theme.ts`
- [ ] 사용자 설정 → `stores/local/user-preferences.ts`
- [ ] 쿠키 상태 → `stores/cookie/auth.ts`

**5.2 Hooks 정리**

```
현재:
hooks/
└── campaign/

변경 후:
hooks/
├── useAuth.ts        # 인증 (전역)
├── useToast.ts       # 토스트 (전역)
└── useDebounce.ts    # 유틸리티 (전역)

도메인별 hooks:
app/(user)/campaign/_source/hooks/
app/(user)/media/_source/hooks/
```

- [ ] `hooks/campaign/` → `app/(user)/campaign/_source/hooks/`로 이동
- [ ] 전역 hooks만 `hooks/`에 유지
- [ ] 도메인별 hooks는 `_source/hooks/`로 이동

**완료 조건**:

- Stores 분류 체계 적용 완료
- Hooks 전역/도메인 분리 완료

---

### Phase 6: Types & Utils 정리 (1주)

#### 목표

- 전역 types/utils만 루트에 유지
- 도메인 types/utils는 `_source/`로 이동
- **"파일 이동 매핑 > types/ 디렉토리 재구성 매핑" 및 "lib/ 디렉토리 재구성 매핑" 섹션 참조**

#### 작업 항목

**6.1 Types 정리**

```
현재:
types/
└── campaign/

변경 후:
types/
├── common.ts         # 공통 타입 (전역)
└── index.ts

도메인별 types:
app/(user)/campaign/_source/types/
app/(user)/media/_source/types/
apis/campaign/types/
```

- [ ] `types/campaign/` → `app/(user)/campaign/_source/types/` + `apis/campaign/types/`로 이동
- [ ] 전역 공통 타입만 `types/`에 유지

**6.2 Utils 정리**

```
현재:
lib/utils/

변경 후:
utils/
├── format.ts         # 포맷팅 (전역)
├── validation.ts     # 검증 (전역)
└── date.ts           # 날짜 (전역)

도메인별 utils:
app/(user)/campaign/_source/utils/
app/(user)/media/_source/utils/
```

- [ ] `lib/utils/` → `utils/`로 이동
- [ ] 도메인 특화 유틸은 `_source/utils/`로 이동
- [ ] 전역 유틸만 `utils/`에 유지

**6.3 Constants 정리**

- [ ] `lib/constants/` → `constants/`로 이동
- [ ] 도메인별 상수는 `_source/constants/` 또는 `apis/[domain]/types/`로 이동

**완료 조건**:

- Types/Utils/Constants 전역/도메인 분리 완료
- `lib/` 디렉토리 비움 (삭제 전 단계)

---

### Phase 7: 최종 정리 및 삭제 (1주)

#### 목표

- 구 디렉토리 삭제
- import 경로 최종 점검
- 문서 업데이트

#### 작업 항목

**7.1 구 디렉토리 삭제**

- [ ] `features/` 삭제 (모두 마이그레이션 완료 확인 후)
- [ ] `lib/` 삭제 (모두 마이그레이션 완료 확인 후)
- [ ] `components/ui/modal/`, `modal-v2/` 삭제
- [ ] 빈 디렉토리 정리

**7.2 Import 경로 최종 점검**

- [ ] 자동화 스크립트로 전체 import 경로 검사
- [ ] 상대 경로 → 절대 경로 변환 (필요시)
- [ ] TypeScript 타입 에러 해결

**7.3 테스트**

- [ ] E2E 테스트 전체 실행
- [ ] 수동 테스트 (주요 플로우)
- [ ] 빌드 검증 (`pnpm run build`)

**7.4 문서 업데이트**

- [ ] `frontend/docs/_development/folder-structure.md` 업데이트
- [ ] README.md 업데이트
- [ ] 컨벤션 문서 업데이트
- [ ] 마이그레이션 가이드 작성

**7.5 배포 준비**

- [ ] 프로덕션 빌드 테스트
- [ ] 성능 측정 및 비교
- [ ] 롤백 계획 수립

**완료 조건**:

- 구 디렉토리 모두 삭제
- 빌드 및 테스트 통과
- 문서 업데이트 완료
- 배포 준비 완료

---

### Phase 8: 모니터링 및 안정화 (지속)

#### 목표

- 신규 구조 안정화
- 피드백 수집 및 개선

#### 작업 항목

- [ ] 개발자 피드백 수집
- [ ] 성능 모니터링
- [ ] 발견된 이슈 해결
- [ ] 베스트 프랙티스 문서화

---

## ⚠️ 리스크 관리

### 식별된 리스크

#### 1. 개발 중단 리스크 (높음)

- **위험**: 대규모 리팩토링으로 기능 개발 지연
- **완화**: Strangler Fig 패턴으로 병행 개발 가능하도록 설계
- **대응**: Phase별 독립 실행 가능하도록 구성

#### 2. Import 경로 변경 리스크 (중간)

- **위험**: 수백 개 파일의 import 경로 변경 시 오류 발생 가능
- **완화**: 자동화 스크립트 작성 및 테스트
- **대응**: Phase별로 작은 단위로 변경, 각 단계마다 빌드 검증

#### 3. 타입 에러 발생 리스크 (중간)

- **위험**: 구조 변경으로 TypeScript 타입 에러 대량 발생 가능
- **완화**: 타입 정의 먼저 이동, 점진적 적용
- **대응**: Phase 2에서 API 타입 먼저 정리

#### 4. 테스트 깨짐 리스크 (낮음)

- **위험**: 파일 이동으로 테스트 경로 깨질 수 있음
- **완화**: 테스트 파일도 함께 이동, import 경로 자동 업데이트
- **대응**: 각 Phase마다 테스트 실행 필수

#### 5. 성능 저하 리스크 (낮음)

- **위험**: 구조 변경이 번들 크기나 성능에 영향 줄 수 있음
- **완화**: Phase 0에서 성능 기준선 측정
- **대응**: Phase 7에서 성능 재측정 및 비교

#### 6. 팀 학습 곡선 리스크 (중간)

- **위험**: 새 구조에 익숙해지는데 시간 소요
- **완화**: Phase 0에서 팀 교육 및 문서화
- **대응**: 상세한 가이드 문서 및 예제 코드 제공

### 롤백 계획

#### 각 Phase별 롤백 포인트

- **Phase 1-2**: `feature/folder-restructure` 브랜치 삭제
- **Phase 3-6**: 각 Phase 완료 시 태그 생성 (`phase-3-complete` 등)
- **Phase 7**: 배포 전 최종 롤백 포인트 태그 생성

#### 긴급 롤백 절차

1. 현재 Phase 작업 중단
2. 이전 Phase 태그로 체크아웃
3. 핫픽스 적용 (필요시)
4. 재배포
5. 문제 분석 후 재시작

---

## 📊 성공 지표

### 정량적 지표

| 지표             | 현재         | 목표          | 측정 방법          |
| ---------------- | ------------ | ------------- | ------------------ |
| 폴더 깊이        | 평균 4-5단계 | 평균 3-4단계  | 디렉토리 트리 분석 |
| 중복 코드        | 미측정       | 20% 감소      | SonarQube 분석     |
| Import 경로 길이 | 평균 ~40자   | 평균 ~30자    | 코드 분석          |
| 빌드 시간        | 측정 필요    | 현재 대비 ±5% | CI/CD 로그         |
| 번들 크기        | 측정 필요    | 현재 대비 ±5% | Next.js 빌드 출력  |
| 파일당 코드 라인 | ~140줄       | ~120줄        | Cloc 분석          |

### 정성적 지표

- [ ] 개발자가 파일 위치를 3초 내 찾을 수 있음
- [ ] 신규 기능 추가 시 어디에 둘지 고민하지 않음
- [ ] import 경로가 직관적이고 예측 가능함
- [ ] 회사 표준 100% 준수
- [ ] 코드 리뷰 시 구조 관련 논의 감소

---

## 📚 참고 자료

### 내부 문서

- [현재 프로젝트 구조 가이드](./project-structure-guide.md)
- [Map 컴포넌트 리팩토링](./map-component-refactoring.md)
- [Card UI 통합 계획](./card-ui-unification-plan.md)

### 외부 참고

- [Feature-Sliced Design](https://feature-sliced.design/)
- [Next.js App Router 공식 문서](https://nextjs.org/docs/app)
- [Strangler Fig Pattern](https://martinfowler.com/bliki/StranglerFigApplication.html)

---

## 🤝 기여 및 피드백

### 이슈 제기

- 구조 변경 과정에서 문제 발견 시 즉시 팀 공유
- GitHub Issues에 `restructure` 라벨로 등록

### 제안 및 개선

- 더 나은 구조나 방법이 있다면 언제든 제안 환영
- 각 Phase 완료 후 회고를 통해 다음 Phase 개선

---

## ✅ 체크리스트

### 시작 전 확인

- [ ] 팀 전체 합의 완료
- [ ] 브랜치 생성 (`feature/folder-restructure`)
- [ ] 자동화 스크립트 준비 완료
- [ ] 백업 계획 수립

### Phase별 체크리스트

각 Phase 시작 전:

- [ ] 이전 Phase 완료 확인
- [ ] 태그 생성 (롤백 포인트)
- [ ] 목표 및 범위 재확인

각 Phase 완료 후:

- [ ] 빌드 성공 확인
- [ ] 테스트 통과 확인
- [ ] 코드 리뷰 완료
- [ ] 문서 업데이트
- [ ] 태그 생성

### 최종 확인

- [ ] 모든 Phase 완료
- [ ] 전체 테스트 통과
- [ ] 성능 지표 목표 달성
- [ ] 문서 완성
- [ ] 배포 승인

---

**작성일**: 2025-10-02
**버전**: 1.0
**상태**: 초안 (팀 검토 필요)
