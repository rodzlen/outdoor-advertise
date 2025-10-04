# 프로젝트 아키텍처 계획 - Adrover 옥외광고 플랫폼

## 프로젝트 개요
**Adrover** - AI 기반 옥외광고 캠페인 플랫폼
- AI 기술을 활용한 최적화된 옥외광고 캠페인 추천
- 기업 광고주와 로컬 광고주를 위한 맞춤형 UX
- 네이버 지도 기반 매체 위치 관리

## 아키텍처 패턴: Next.js 15 App Router (단순화된 구조)

### 핵심 원칙
- **src 일원화**: 모든 소스 코드는 `src/` 하위에 배치
- **app은 라우팅만**: 비즈니스 로직은 외부로 분리
- **코로케이션 허용**: 페이지 전용 컴포넌트는 해당 라우트 폴더에 함께 배치
- **Server Components 우선**: Client Components는 꼭 필요한 경우만 사용
- **점진적 복잡도**: 필요할 때만 추상화, 너무 이른 모듈화 회피

## 📁 폴더 구조

```
frontend/
├── src/
│   ├── app/                      # Next.js 15 App Router (라우팅 전용)
│   │   ├── (admin)/             # 관리자 페이지 라우트 그룹
│   │   ├── (user)/              # 사용자 페이지 라우트 그룹
│   │   ├── admin/               # 관리자 대시보드
│   │   ├── campaign/            # 캠페인 관련 페이지
│   │   ├── media-search/        # 매체 검색
│   │   ├── media-detail/        # 매체 상세
│   │   ├── media-bookmark/      # 관심 매체
│   │   ├── profile/             # 프로필
│   │   ├── api/                 # API 라우트 핸들러
│   │   ├── layout.tsx           # 루트 레이아웃
│   │   └── page.tsx             # 홈 페이지
│   │
│   ├── components/              # 공통 컴포넌트
│   │   ├── ui/                  # shadcn/ui 기반 UI 컴포넌트
│   │   │   ├── button.tsx
│   │   │   ├── card.tsx
│   │   │   ├── dialog.tsx
│   │   │   └── ...
│   │   ├── shared/              # 프로젝트 공통 컴포넌트
│   │   │   ├── price-display.tsx
│   │   │   ├── status-badge.tsx
│   │   │   └── data-table.tsx
│   │   ├── layouts/             # 레이아웃 컴포넌트
│   │   │   ├── header.tsx
│   │   │   └── footer.tsx
│   │   └── map/                 # 지도 관련 컴포넌트
│   │       ├── naver-map.tsx
│   │       └── map-marker.tsx
│   │
│   ├── domains/                 # 도메인별 비즈니스 로직 (Feature-based)
│   │   ├── auth/
│   │   │   └── components/      # 인증 관련 컴포넌트
│   │   ├── campaign/
│   │   │   └── components/      # 캠페인 도메인 컴포넌트
│   │   │       └── campaign-map.tsx
│   │   ├── media/
│   │   │   └── components/      # 매체 도메인 컴포넌트
│   │   │       ├── media-card.tsx
│   │   │       ├── media-list-map.tsx
│   │   │       ├── media-detail-map.tsx
│   │   │       └── location-filter.tsx
│   │   └── user/
│   │       └── components/      # 사용자 도메인 컴포넌트
│   │
│   ├── generated/               # 자동 생성된 코드 (수정 금지)
│   │   └── swagger/
│   │       ├── @types/          # 타입 정의
│   │       │   ├── data-contracts.ts
│   │       │   ├── react-query-type.ts
│   │       │   └── util-types.ts
│   │       ├── @http-client/    # HTTP 클라이언트
│   │       ├── @utils/          # 유틸리티
│   │       ├── admin-terms/     # 관리자 약관 API
│   │       │   ├── Admin약관.api.ts
│   │       │   └── Admin약관.query.ts
│   │       ├── admin-users/     # 관리자 사용자 API
│   │       ├── media-categories/# 매체 카테고리 API
│   │       ├── user-terms/      # 사용자 약관 API
│   │       └── user-users/      # 사용자 API
│   │
│   ├── hooks/                   # 커스텀 훅
│   │   ├── use-auth.ts
│   │   ├── use-media-filter.ts
│   │   └── use-campaign.ts
│   │
│   ├── lib/                     # 유틸리티 라이브러리
│   │   ├── api/                 # API 클라이언트 설정
│   │   ├── utils.ts             # 유틸리티 함수
│   │   └── validators/          # 검증 함수
│   │
│   ├── stores/                  # Zustand 전역 상태 관리
│   │   ├── auth-store.ts
│   │   ├── campaign-store.ts
│   │   └── media-store.ts
│   │
│   ├── types/                   # TypeScript 타입 정의
│   │   ├── campaign/
│   │   │   ├── common.ts
│   │   │   ├── enterprise.ts
│   │   │   └── index.ts
│   │   └── advertiser.ts
│   │
│   ├── constants/               # 상수 정의
│   ├── configs/                 # 설정 파일
│   ├── styles/                  # 전역 스타일
│   └── providers/               # React Providers
│
├── public/                      # 정적 파일
├── scripts/                     # 빌드/마이그레이션 스크립트
├── .env.local                   # 환경 변수
├── next.config.js              # Next.js 설정
├── tailwind.config.ts          # Tailwind CSS 설정
├── tsconfig.json               # TypeScript 설정
└── package.json                # 프로젝트 설정
```

## 🚀 단순화된 아키텍처 전략

### 1. **폴더 구조 원칙**
- **src 일원화**: 모든 소스는 `src/` 하위에 통일
- **라우팅 분리**: `src/app`은 라우팅만, 로직은 외부로
- **도메인 기반 설계**: `src/domains/`에 도메인별 비즈니스 로직 배치
- **공용/전용 구분**: 재사용은 `src/components`, 도메인 전용은 `src/domains/<domain>/components`

### 2. **API 자동 생성 워크플로우 (tokript2 + Swagger)**

#### Swagger 기반 API 자동 생성
```bash
# API 스펙 변경 후 자동 생성
pnpm gen:api

# 생성되는 파일
# src/generated/swagger/<도메인>/
#   ├── <도메인명>.api.ts      # API 클라이언트 함수
#   └── <도메인명>.query.ts    # React Query 훅
```

#### 사용 예시
```tsx
// ✅ 자동 생성된 React Query 훅 사용
import { useMedia카테고리GetMediaCategoriesQuery } from '@/generated/swagger/media-categories/Media카테고리.query'

export function MediaList() {
  const { data, isLoading, error } = useMedia카테고리GetMediaCategoriesQuery({
    queryParams: { page: 1, size: 10 }
  })

  if (isLoading) return <div>로딩 중...</div>
  if (error) return <div>에러 발생</div>

  return <div>{data?.items.map(/* ... */)}</div>
}
```

#### 중요 규칙
- ❌ `generated/` 폴더 내 파일 직접 수정 금지
- ✅ API 변경은 Swagger 스펙 업데이트 → `pnpm gen:api` 재실행
- ✅ `@tanstack/react-query` 자동 통합
- ✅ TypeScript 타입 자동 생성

### 3. **도메인 기반 설계 원칙**

#### `domains/` vs `components/` 구분 기준

**`domains/<domain>/components/`** - 도메인 특화 컴포넌트
- 특정 비즈니스 도메인에만 사용
- 해당 도메인의 비즈니스 로직 포함
- 다른 도메인에서 재사용 불가능

```tsx
// ✅ domains/media/components/media-card.tsx
// 매체 도메인 전용, 매체 관련 비즈니스 로직 포함
export function MediaCard({ media }: { media: Media }) {
  const { addToBookmark } = useMediaBookmark()
  // 매체 특화 로직...
}
```

**`components/shared/`** - 프로젝트 공통 컴포넌트
- 여러 도메인에서 재사용
- 비즈니스 로직 최소화, 표현에 집중
- 프로젝트 컨텍스트 의존

```tsx
// ✅ components/shared/price-display.tsx
// 여러 도메인에서 가격 표시에 사용
export function PriceDisplay({ amount }: { amount: number }) {
  return <span>{formatKoreanWon(amount)}</span>
}
```

**`components/ui/`** - 범용 UI 컴포넌트
- shadcn/ui 기반 디자인 시스템
- 프로젝트 무관, 완전히 재사용 가능
- 비즈니스 로직 없음

```tsx
// ✅ components/ui/button.tsx
// shadcn/ui 기반, 어디서나 사용 가능
export function Button({ children, ...props }: ButtonProps) {
  return <button {...props}>{children}</button>
}
```

#### 컴포넌트 배치 결정 플로우
```
컴포넌트 생성 시 질문:

1. 특정 도메인에만 사용?
   YES → domains/<domain>/components/
   NO  → 2번 질문으로

2. 프로젝트 특화 로직 포함?
   YES → components/shared/
   NO  → components/ui/
```

### 4. **상태 관리 위치**
- **전역 상태**: `src/stores/` (Zustand) - 인증, 테마 등
- **서버 상태**: React Query (자동 생성된 API 훅 사용)
- **로컬 상태**: 컴포넌트 내부 useState

### 5. **데이터 페칭 전략**
```tsx
// ✅ Client Component에서 자동 생성된 훅 사용
'use client'
import { useMedia카테고리GetMediaCategoriesQuery } from '@/generated/swagger/media-categories/Media카테고리.query'

export function MediaList() {
  const { data } = useMedia카테고리GetMediaCategoriesQuery()
  return <div>{/* ... */}</div>
}

// ✅ Server Component에서 직접 fetch (필요시)
export default async function Page() {
  const data = await fetch('...', { cache: 'no-store' })
  return <div>...</div>
}
```

### 6. **점진적 복잡도 증가**
- 처음엔 단순하게 시작
- 필요할 때만 `domains/` 폴더로 추출
- 너무 이른 추상화와 모듈화 피하기

## 📝 기술 스택

### 프레임워크 & 빌드
- **Next.js 15**: React 19 지원, App Router, Turbopack
- **TypeScript 5**: 타입 안정성
- **pnpm**: 빠른 패키지 관리

### API 자동 생성
- **@toktokhan-dev/cli**: tokript2 CLI 도구
- **@toktokhan-dev/cli-plugin-gen-api-react-query**: React Query 플러그인
- **swagger-typescript-api**: Swagger to TypeScript 변환

### 데이터 페칭
- **@tanstack/react-query 5**: 서버 상태 관리
- **axios**: HTTP 클라이언트

### 스타일링
- **Tailwind CSS 4**: Utility-first CSS
- **tailwindcss-animate**: 애니메이션
- **clsx + tailwind-merge**: 조건부 클래스

### 상태 관리
- **Zustand 5**: 전역 클라이언트 상태 관리
- **React Query**: 서버 상태 관리 (자동 생성)

### 폼 & 유효성 검사
- **React Hook Form 7**: 폼 관리
- **Zod 4**: 스키마 검증
- **@hookform/resolvers**: RHF + Zod 통합

### UI 컴포넌트
- **Radix UI**: 헤드리스 접근성 컴포넌트
- **shadcn/ui**: 커스터마이징 가능한 컴포넌트 시스템
- **Lucide React**: 아이콘
- **Framer Motion**: 애니메이션

### 지도
- **네이버 지도 API**: Web Dynamic Map
- **@types/navermaps**: TypeScript 타입

### 개발 도구
- **ESLint 9**: 코드 품질
- **Prettier 3**: 코드 포매팅
- **TypeScript ESLint**: TypeScript 린팅

### 테스팅
- **Vitest 3**: 유닛 테스트 프레임워크
- **@testing-library/react 16**: 컴포넌트 테스트
- **@vitest/ui**: 테스트 UI 대시보드
- **Playwright 1.55**: E2E 테스트 및 브라우저 자동화
- **Happy DOM / JSDOM**: DOM 환경

## 📝 tsconfig.json 경로 별칭 설정

```json
{
  "compilerOptions": {
    "baseUrl": "src",
    "paths": {
      "@/*": ["./*"]
    },
    // 기타 설정...
  }
}
```

사용 예시:
```typescript
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api/client'
import { useAuth } from '@/hooks/useAuth'
```

## 🔄 Import 규칙

```typescript
// ✅ 올바른 import 예시

// 1. 도메인 컴포넌트
import { MediaCard } from '@/domains/media/components/media-card'
import { CampaignMap } from '@/domains/campaign/components/campaign-map'

// 2. 공통 컴포넌트
import { Button } from '@/components/ui/button'
import { PriceDisplay } from '@/components/shared/price-display'
import { Header } from '@/components/layouts/header'

// 3. 자동 생성된 API
import { useMedia카테고리GetMediaCategoriesQuery } from '@/generated/swagger/media-categories/Media카테고리.query'
import type { MediaCategoryDto } from '@/generated/swagger/@types/data-contracts'

// 4. 훅, 스토어, 유틸리티
import { useAuth } from '@/hooks/use-auth'
import { useAuthStore } from '@/stores/auth-store'
import { formatKoreanWon } from '@/lib/utils'

// 5. 타입 정의
import type { CampaignType } from '@/types/campaign'

// ❌ 피해야 할 import

// 상대 경로 사용
import { Button } from '../../../components/ui/button'

// generated 폴더에서 직접 API 함수 import (query 훅 사용 권장)
import { Media카테고리 } from '@/generated/swagger/media-categories/Media카테고리.api'

// 서버 전용 코드를 클라이언트에서 import
import { db } from '@/lib/server/db'
```

## 📋 체크리스트

### 구조적 요구사항
- [ ] src 폴더 일원화
- [ ] 절대 경로 import (@/) 사용
- [ ] 코로케이션 패턴 적용
- [ ] Server/Client 컴포넌트 적절히 구분

### PRD 요구사항
- [ ] 기업/로컬 광고주 구분
- [ ] AI 리포트 기능
- [ ] 매체 검색 및 관리
- [ ] 네이버 지도 통합
- [ ] 관심 매체 북마크

### Next.js 15 활용
- [ ] App Router 사용
- [ ] Server Components 기본
- [ ] Server Actions 활용
- [ ] Metadata API 사용
- [ ] Turbopack 활용

### 기술 스택
- [ ] Next.js 15 설정
- [ ] TypeScript 5 strict mode
- [ ] Tailwind CSS 4 설정
- [ ] Zustand 스토어
- [ ] React Hook Form + Zod
- [ ] shadcn/ui 컴포넌트
- [ ] 네이버 지도 API

### 코드 품질
- [ ] ESLint 규칙 준수
- [ ] Prettier 포매팅
- [ ] 일관된 네이밍 컨벤션
- [ ] 타입 안정성

### 성능
- [ ] 코드 스플리팅
- [ ] 이미지 최적화
- [ ] 폰트 최적화
- [ ] 번들 사이즈 최적화

## 🔗 참고 자료

- [Next.js 15 App Router 문서](https://nextjs.org/docs/app)
- [shadcn/ui 컴포넌트](https://ui.shadcn.com/)
- [Zustand 문서](https://zustand-demo.pmnd.rs/)
- [네이버 지도 API 문서](https://www.ncloud.com/product/applicationService/maps)
- [React Hook Form](https://react-hook-form.com/)
- [Zod](https://zod.dev/)

---

*이 문서는 PRD.md를 기반으로 작성되었으며 지속적으로 업데이트됩니다.*