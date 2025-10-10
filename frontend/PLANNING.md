# Adrover 프로젝트 - 아키텍처 계획서

> **똑똑한개발자 Next.js Starter 기반**
> AI 기반 옥외광고 캠페인 플랫폼

---

## 📌 프로젝트 개요

**Adrover** - AI 기반 옥외광고 캠페인 플랫폼

### 핵심 기능
- AI 기술을 활용한 최적화된 옥외광고 캠페인 추천
- 기업 광고주와 로컬 광고주를 위한 맞춤형 UX
- 네이버 지도 기반 매체 위치 관리 및 시각화
- 실시간 매체 검색 및 필터링
- 관심 매체 북마크 시스템

### 사용자 유형
- **기업 광고주**: 대규모 캠페인, 복합 매체 관리
- **로컬 광고주**: 지역 기반 소규모 캠페인
- **관리자**: 매체 및 사용자 관리

---

## 🏗️ 아키텍처 원칙 (회사 표준)

### 핵심 원칙
1. **Next.js 15 App Router** - 최신 Next.js 기능 활용
2. **`_source` 패턴** - 페이지별 소스 체계적 관리
3. **Server Components 우선** - Client Components는 필요시만
4. **tokript2 자동화** - API/아이콘/이미지/테마 자동 생성
5. **타입 안정성** - TypeScript strict mode 철저히 준수

### 폴더 구조 철학
- **src 일원화** - 모든 소스 코드는 `src/` 하위에 배치
- **app은 라우팅만** - 비즈니스 로직은 `_source`로 분리
- **명확한 책임 분리** - 컴포넌트/훅/유틸 각각의 역할 명확히
- **재사용성 우선** - 공용 컴포넌트는 `components/`에 배치
- **자동 생성 보호** - `generated/` 폴더는 절대 수정/삭제 금지

---

## 📁 표준 폴더 구조

```
frontend/
├── src/
│   ├── app/                    # App Router (라우팅 전용)
│   │   ├── _source/           # 앱 전역 소스
│   │   │   ├── components/   # 전역 공용 컴포넌트
│   │   │   └── context/      # React Context
│   │   │
│   │   ├── media-search/      # 매체 검색 페이지
│   │   │   ├── _source/
│   │   │   │   ├── components/
│   │   │   │   ├── hooks/
│   │   │   │   └── types/
│   │   │   └── page.tsx
│   │   │
│   │   ├── media-detail/      # 매체 상세 페이지
│   │   │   └── [id]/
│   │   │       ├── _source/
│   │   │       │   ├── components/
│   │   │       │   └── hooks/
│   │   │       └── page.tsx
│   │   │
│   │   ├── media-bookmark/    # 관심 매체 페이지
│   │   │   ├── _source/
│   │   │   └── page.tsx
│   │   │
│   │   ├── campaign/          # 캠페인 페이지
│   │   │   ├── enterprise/   # 기업 캠페인
│   │   │   ├── local/        # 로컬 캠페인
│   │   │   └── ai-report/    # AI 리포트
│   │   │
│   │   ├── profile/           # 프로필 페이지
│   │   │   ├── _source/
│   │   │   └── page.tsx
│   │   │
│   │   ├── admin/             # 관리자 페이지
│   │   │   ├── _source/
│   │   │   └── page.tsx
│   │   │
│   │   ├── api/               # API Routes
│   │   │   └── auth/
│   │   │
│   │   ├── layout.tsx         # 루트 레이아웃
│   │   ├── page.tsx           # 홈 페이지
│   │   ├── not-found.tsx      # 404 페이지
│   │   └── error.tsx          # 에러 페이지
│   │
│   ├── actions/                # Server Actions
│   │   ├── auth.ts
│   │   └── media.ts
│   │
│   ├── components/             # 공용 컴포넌트
│   │   ├── ui/                # shadcn/ui 컴포넌트
│   │   │   ├── button.tsx
│   │   │   ├── card.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── input.tsx
│   │   │   └── ...
│   │   ├── @layout/           # 레이아웃 컴포넌트
│   │   │   ├── Header.tsx
│   │   │   ├── Footer.tsx
│   │   │   └── Sidebar.tsx
│   │   ├── @modal/            # 모달 컴포넌트
│   │   ├── @drawer/           # 드로어 컴포넌트
│   │   └── @template/         # 템플릿 컴포넌트
│   │
│   ├── configs/               # 앱 설정
│   │   ├── fetch/            # Fetch 클라이언트 설정
│   │   ├── react-query/      # TanStack Query 설정
│   │   └── env.ts            # 환경변수 타입
│   │
│   ├── constants/             # 상수 정의
│   │   ├── routes.ts         # 라우트 상수
│   │   └── api.ts            # API 엔드포인트
│   │
│   ├── generated/             # ⚠️ 자동 생성 (수정/삭제 절대 금지)
│   │   ├── swagger/          # API 자동 생성 (pnpm gen:api)
│   │   │   ├── @types/
│   │   │   │   ├── data-contracts.ts
│   │   │   │   ├── react-query-type.ts
│   │   │   │   └── util-types.ts
│   │   │   ├── @http-client/
│   │   │   ├── @utils/
│   │   │   ├── media-categories/
│   │   │   │   ├── MediaCategory.api.ts
│   │   │   │   └── MediaCategory.query.ts
│   │   │   ├── admin-users/
│   │   │   ├── user-users/
│   │   │   └── ...
│   │   ├── fonts/            # 폰트 설정
│   │   ├── icons/            # SVG 아이콘 컴포넌트
│   │   ├── path/             # 이미지/라우트 경로 객체
│   │   └── tokens/           # 테마 타입 정의
│   │
│   ├── hooks/                 # 공용 훅
│   │   ├── use-auth.ts
│   │   ├── use-media.ts
│   │   └── use-campaign.ts
│   │
│   ├── lib/                   # 유틸리티 라이브러리
│   │   ├── utils.ts          # 유틸리티 함수
│   │   └── validators/       # 검증 함수
│   │
│   ├── providers/             # Context Providers
│   │   ├── app-provider.tsx
│   │   └── query-provider.tsx
│   │
│   ├── stores/                # Zustand 전역 상태
│   │   ├── cookie/           # 쿠키 상태
│   │   ├── global/           # 전역 상태
│   │   ├── local/            # localStorage 연동
│   │   └── session/          # sessionStorage 연동
│   │
│   ├── types/                 # 공용 타입 정의
│   │   ├── campaign.ts
│   │   ├── media.ts
│   │   └── user.ts
│   │
│   └── utils/                 # 유틸리티 함수
│       ├── format.ts
│       └── validate.ts
│
├── public/                    # 정적 파일
│   ├── fonts/                # 폰트 파일
│   ├── icons/                # SVG 아이콘
│   └── images/               # 이미지 파일
│
├── .env.local                 # 환경 변수
├── next.config.js            # Next.js 설정
├── tailwind.config.ts        # Tailwind CSS 설정
├── tsconfig.json             # TypeScript 설정
└── package.json              # 프로젝트 설정
```

---

## 🎯 `_source` 패턴 (회사 표준)

### 개념

페이지별 전용 소스를 체계적으로 관리하는 패턴입니다.

### 언제 사용?

페이지에 **3개 이상의 전용 파일**이 필요할 때 `_source/` 폴더를 생성합니다.

### 구조 예시

```
app/media-search/
├── _source/
│   ├── components/          # 이 페이지 전용 컴포넌트
│   │   ├── MediaSearchForm.tsx
│   │   ├── MediaFilterPanel.tsx
│   │   └── MediaResultList.tsx
│   ├── hooks/               # 이 페이지 전용 훅
│   │   ├── useMediaSearch.ts
│   │   └── useMediaFilter.ts
│   ├── types/               # 이 페이지 전용 타입
│   │   └── search.ts
│   └── utils/               # 이 페이지 전용 유틸
│       └── filterMedia.ts
└── page.tsx
```

### 파일명 규칙

**`_source/` 내부는 PascalCase:**
```
_source/components/MediaSearchForm.tsx  ✅
_source/components/media-search-form.tsx ❌
```

**일반 폴더는 kebab-case:**
```
app/media-search/  ✅
app/MediaSearch/   ❌
```

### 사용 예시

```tsx
// app/media-search/page.tsx
import { MediaSearchForm } from './_source/components/MediaSearchForm'
import { MediaFilterPanel } from './_source/components/MediaFilterPanel'
import { MediaResultList } from './_source/components/MediaResultList'

export default function MediaSearchPage() {
  return (
    <div>
      <MediaSearchForm />
      <MediaFilterPanel />
      <MediaResultList />
    </div>
  )
}
```

```tsx
// app/media-search/_source/components/MediaSearchForm.tsx
import { Button } from '@/components/ui/button'
import { useMediaSearch } from '../hooks/useMediaSearch'

export function MediaSearchForm() {
  const { handleSearch } = useMediaSearch()

  return (
    <form onSubmit={handleSearch}>
      <Button type="submit">검색</Button>
    </form>
  )
}
```

### 주의사항

- `_source/` 내부 파일은 **해당 페이지 전용**
- 다른 페이지에서 재사용 필요 시 `components/` 또는 `hooks/`로 이동
- 절대 경로 import 사용 (`@/` 별칭)

---

## 🚀 API 자동 생성 (tokript2)

### 자동 생성 명령어

```bash
# API 자동 생성 (Swagger → TypeScript + React Query)
pnpm gen:api

# 아이콘 컴포넌트 생성 (SVG → React)
pnpm tokript gen:icon

# 이미지 경로 객체 생성
pnpm tokript gen:img

# 테마 타입 생성
pnpm tokript gen:theme
```

### 생성 파일 구조

```
generated/swagger/
├── @types/
│   ├── data-contracts.ts      # API 타입 정의
│   ├── react-query-type.ts    # React Query 타입
│   └── util-types.ts           # 유틸리티 타입
├── @http-client/               # HTTP 클라이언트
├── @utils/                     # 유틸리티
└── <도메인>/
    ├── <도메인명>.api.ts       # API 함수 (직접 사용 비권장)
    └── <도메인명>.query.ts     # React Query 훅 (권장)
```

### 실제 예시

```
generated/swagger/
├── media-categories/
│   ├── MediaCategory.api.ts
│   └── MediaCategory.query.ts
├── admin-users/
│   ├── AdminUser.api.ts
│   └── AdminUser.query.ts
└── user-users/
    ├── UserUser.api.ts
    └── UserUser.query.ts
```

### 사용 방법

```tsx
// ✅ 올바른 사용 - React Query 훅
import { useMediaCategoryGetMediaCategoriesQuery } from '@/generated/swagger/media-categories/MediaCategory.query'
import type { MediaCategoryDto } from '@/generated/swagger/@types/data-contracts'

export function MediaCategoryList() {
  const { data, isLoading, error } = useMediaCategoryGetMediaCategoriesQuery({
    queryParams: { page: 1, size: 10 }
  })

  if (isLoading) return <div>로딩 중...</div>
  if (error) return <div>에러 발생</div>

  return (
    <ul>
      {data?.items.map((item) => (
        <li key={item.id}>{item.name}</li>
      ))}
    </ul>
  )
}
```

```tsx
// ❌ 잘못된 사용 - API 함수 직접 호출
import { MediaCategory } from '@/generated/swagger/media-categories/MediaCategory.api'

const data = await MediaCategory.getMediaCategories()  // 이렇게 하지 마세요!
```

### ⚠️ 절대 금지 규칙

**generated/ 폴더:**
- ❌ 파일 직접 수정
- ❌ 파일 삭제
- ❌ 폴더 삭제
- ❌ 수동으로 파일 추가

**API 변경 시:**
1. 백엔드 Swagger 스펙 업데이트 확인
2. `pnpm gen:api` 실행
3. `pnpm type-check` 실행
4. 영향받는 컴포넌트 수정
5. `pnpm test` 실행

---

## 📝 컴포넌트 배치 전략

### 결정 플로우

```
새 컴포넌트 생성 시:

1. 특정 페이지 전용?
   YES → app/<페이지>/_source/components/

2. 여러 페이지에서 재사용?
   YES → components/ 에 배치

3. 프로젝트 특화 로직 포함?
   YES → components/@<카테고리>/
   NO  → components/ui/
```

### 예시

```tsx
// ✅ 페이지 전용
app/media-search/_source/components/MediaSearchForm.tsx

// ✅ 프로젝트 공용 (카테고리별)
components/@layout/Header.tsx
components/@modal/ConfirmModal.tsx

// ✅ 범용 UI
components/ui/button.tsx
components/ui/card.tsx
```

---

## 🗂️ 상태 관리 전략

### 상태 분류

| 상태 타입 | 관리 방법 | 위치 |
|---------|---------|------|
| **서버 상태** | React Query | `generated/swagger/` 자동 생성 |
| **전역 상태** | Zustand | `stores/global/` |
| **쿠키 상태** | Zustand | `stores/cookie/` |
| **로컬 상태** | Zustand | `stores/local/` (localStorage 연동) |
| **세션 상태** | Zustand | `stores/session/` (sessionStorage 연동) |
| **컴포넌트 상태** | useState | 컴포넌트 내부 |

### 사용 예시

```tsx
// 서버 상태 - React Query
import { useMediaCategoryGetMediaCategoriesQuery } from '@/generated/swagger/media-categories/MediaCategory.query'

export function MediaList() {
  const { data } = useMediaCategoryGetMediaCategoriesQuery()
  return <div>{/* ... */}</div>
}

// 전역 상태 - Zustand
import { useAuthStore } from '@/stores/global/auth-store'

export function Header() {
  const { user, logout } = useAuthStore()
  return <div>{/* ... */}</div>
}

// 로컬 상태 - useState
import { useState } from 'react'

export function Counter() {
  const [count, setCount] = useState(0)
  return <button onClick={() => setCount(count + 1)}>{count}</button>
}
```

---

## 🔄 데이터 페칭 전략

### Server Components (기본)

```tsx
// Server Component - 서버에서 데이터 페칭
export default async function MediaListPage() {
  const data = await fetch('https://api.example.com/media', {
    cache: 'no-store' // 또는 { next: { revalidate: 60 } }
  })

  return <MediaList data={data} />
}
```

### Client Components (상호작용 필요)

```tsx
'use client'

import { useMediaCategoryGetMediaCategoriesQuery } from '@/generated/swagger/media-categories/MediaCategory.query'

export function MediaList() {
  const { data, isLoading } = useMediaCategoryGetMediaCategoriesQuery()

  if (isLoading) return <div>로딩 중...</div>

  return <div>{/* ... */}</div>
}
```

---

## 📝 기술 스택

### 프레임워크
- **Next.js 15** - App Router, React 19, Turbopack
- **React 19** - 최신 React 기능
- **TypeScript 5** - strict mode

### 데이터 페칭 & 상태 관리
- **@tanstack/react-query 5** - 서버 상태
- **Zustand 5** - 클라이언트 상태
- **axios** - HTTP 클라이언트

### 스타일링
- **Tailwind CSS 4** - Utility-first CSS
- **shadcn/ui** - 컴포넌트 시스템
- **Radix UI** - 헤드리스 컴포넌트
- **Framer Motion** - 애니메이션

### 폼 & 검증
- **React Hook Form 7** - 폼 관리
- **Zod 4** - 스키마 검증
- **@hookform/resolvers** - 통합

### 개발 도구
- **@toktokhan-dev/cli** - tokript2 CLI
- **swagger-typescript-api** - API 자동 생성
- **ESLint 9** - 린팅
- **Prettier 3** - 포매팅

### 테스팅
- **Vitest 3** - 유닛 테스트
- **@testing-library/react 16** - 컴포넌트 테스트
- **Playwright 1.55** - E2E 테스트

### 지도
- **네이버 지도 API** - Web Dynamic Map
- **@types/navermaps** - TypeScript 타입

---

## 🔗 tsconfig.json 경로 별칭

```json
{
  "compilerOptions": {
    "baseUrl": "src",
    "paths": {
      "@/*": ["./*"]
    }
  }
}
```

**사용 예시:**
```typescript
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/use-auth'
import { MediaCategory } from '@/generated/swagger/media-categories/MediaCategory.query'
```

---

## 📋 마이그레이션 가이드

### 현재 구조 → 회사 표준

**변경 필요 사항:**

1. **`domains/` → `app/_source/` 패턴으로 전환**
   ```
   기존: domains/media/components/media-card.tsx
   변경: app/media-search/_source/components/MediaCard.tsx
   ```

2. **`components/shared/` → `components/` 직접 사용**
   ```
   기존: components/shared/price-display.tsx
   변경: components/PriceDisplay.tsx
   ```

3. **`components/layouts/` → `components/@layout/`**
   ```
   기존: components/layouts/header.tsx
   변경: components/@layout/Header.tsx
   ```

4. **파일명 규칙 통일**
   - `_source/` 내부: PascalCase
   - 일반 폴더: kebab-case
   - API 파일: 자동 생성 유지

---

## ⚠️ 중요 규칙

### 절대 금지
- ❌ `generated/` 폴더 수정/삭제
- ❌ 상대 경로 import
- ❌ Barrel exports (`index.ts`)
- ❌ 500줄 이상 파일
- ❌ 한글 파일명 (자동 생성 제외)

### 필수 준수
- ✅ 회사 표준 폴더 구조
- ✅ `_source` 패턴 활용
- ✅ tokript2 자동 생성 도구 사용
- ✅ 절대 경로 import
- ✅ TypeScript strict mode
- ✅ 테스트 작성

---

## 🔗 참고 문서

- **회사 템플릿**: `/README.md` (똑똑한개발자 표준)
- **AI 작업 가이드**: `@CLAUDE.md`
- **제품 요구사항**: `@PRD.md`
- **Next.js 공식 문서**: https://nextjs.org/docs
- **shadcn/ui**: https://ui.shadcn.com/

---

**마지막 업데이트**: 2025-01-10
**문서 버전**: 2.0 (회사 표준 준수)
