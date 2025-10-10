> AI 기반 옥외광고 캠페인 플랫폼

---

## 📌 필수 문서 읽기 순서

**⚠️ 중요**: 새로운 대화를 시작할 때 항상 아래 순서로 문서를 읽으세요.

1. **`@PLANNING.md`** - 프로젝트 아키텍처 및 폴더 구조
2. **`@PRD.md`** - 제품 요구사항 및 기능 스펙 (필요시)
3. **이 문서 (CLAUDE.md)** - 회사 코딩 규칙 및 AI 작업 가이드

---

## 🏗️ 회사 표준 아키텍처

### 핵심 원칙

- **Next.js 15 App Router** 기반
- **`_source` 패턴**: 페이지별 소스 체계적 관리
- **Server Components 우선**: Client Components는 필요시만
- **tokript2 자동화**: API/아이콘/이미지/테마 자동 생성

### 표준 폴더 구조

```
src/
├── app/                    # App Router (라우팅 전용)
│   ├── example/
│   │   ├── _source/       # ⭐ 페이지 전용 소스 패턴
│   │   │   ├── components/ # 이 페이지 전용 컴포넌트
│   │   │   ├── hooks/      # 이 페이지 전용 훅
│   │   │   ├── types/      # 이 페이지 전용 타입
│   │   │   └── utils/      # 이 페이지 전용 유틸
│   │   └── page.tsx
│   ├── layout.tsx
│   └── page.tsx
│
├── actions/                # Server Actions
│   └── cookie.ts
│
├── apis/                   # API 정의 및 React Query
│   └── example/
│       ├── types/
│       │   ├── dto/        # Data Transfer Objects
│       │   └── model/      # 데이터 모델
│       ├── ExampleApi.ts           # API 함수
│       ├── ExampleApi.query.ts     # React Query 훅
│       └── ExampleApi.mutation.ts  # React Mutation 훅
│
├── components/             # 공용 컴포넌트
│   ├── ui/                # shadcn/ui 컴포넌트
│   ├── @drawer/           # 드로어
│   ├── @layout/           # 레이아웃
│   ├── @modal/            # 모달
│   └── @template/         # 템플릿
│
├── configs/               # 앱 설정
│   ├── fetch/            # Fetch 클라이언트
│   ├── react-query/      # TanStack Query
│   └── theme/            # Chakra UI v3 테마
│
├── constants/             # 상수 정의
├── generated/             # ⚠️ 자동 생성 파일 (수정/삭제 절대 금지)
│   ├── swagger/          # API 자동 생성 (pnpm gen:api)
│   ├── fonts/            # 폰트 설정
│   ├── icons/            # SVG 아이콘 컴포넌트
│   ├── path/             # 이미지/라우트 경로 객체
│   └── tokens/           # 테마 타입 정의
│
├── hooks/                 # 공용 훅
├── providers/             # Context Providers
├── stores/                # Zustand 상태 관리
│   ├── cookie/
│   ├── global/
│   ├── local/            # localStorage 연동
│   └── session/          # sessionStorage 연동
│
├── types/                 # 공용 타입 정의
└── utils/                 # 유틸리티 함수
```

---

## 📝 네이밍 규칙

### 파일명

| 카테고리         | 규칙       | 예시                                   |
| ---------------- | ---------- | -------------------------------------- |
| **컴포넌트 (일반)** | kebab-case | `media-card.tsx`, `campaign-map.tsx`   |
| **컴포넌트 (_source)** | PascalCase | `MediaCard.tsx`, `CampaignMap.tsx`   |
| **API 파일**     | PascalCase | `ExampleApi.ts`, `ExampleApi.query.ts` |
| **훅**           | kebab-case | `use-auth.ts`, `use-media.ts`          |
| **스토어**       | kebab-case | `auth-store.ts`, `media-store.ts`      |
| **유틸리티**     | kebab-case | `format-price.ts`, `validate-form.ts`  |
| **타입 정의**    | kebab-case | `campaign.ts`, `advertiser.ts`         |
| **Next.js 특수** | 소문자     | `page.tsx`, `layout.tsx`, `error.tsx`  |

### 폴더명

```bash
# ✅ 올바른 폴더명
app/media-search/
app/media-detail/[id]/
components/@layout/
apis/example/

# ❌ 잘못된 폴더명
app/MediaSearch/
app/Media-Detail/
components/Layout/
```

### 내보내기 네이밍

```typescript
// ✅ 컴포넌트 - PascalCase 함수
export function MediaCard() { }
export function CampaignMap() { }

// ✅ 훅 - camelCase 함수
export function useAuth() { }
export function useMediaFilter() { }

// ✅ 스토어 - camelCase 변수
export const useAuthStore = create(...)
export const useMediaStore = create(...)

// ✅ 유틸리티 - camelCase 함수
export function formatKoreanWon(amount: number) { }
export function validateEmail(email: string) { }

// ✅ 타입/인터페이스 - PascalCase
export interface User { }
export type CampaignType = 'enterprise' | 'local'

// ✅ 상수 - UPPER_SNAKE_CASE
export const MAX_RETRY_COUNT = 3
export const API_BASE_URL = 'https://api.example.com'
```

### 변수 네이밍

```typescript
// ✅ 변수 - camelCase
const userName = 'John'
const isLoading = true
const mediaList = []

// ✅ 상수 - UPPER_SNAKE_CASE
const MAX_FILE_SIZE = 5 * 1024 * 1024
const DEFAULT_PAGE_SIZE = 20

// ✅ 이벤트 핸들러 - handle 접두사
const handleClick = () => { }
const handleSubmit = async () => { }
const handleFormChange = (e: ChangeEvent) => { }
```

### 타입/인터페이스

```typescript
// ✅ 접두사 없이 PascalCase
interface User {
  id: string
  name: string
}

type AuthState = {
  isAuthenticated: boolean
  user: User | null
}

// ✅ Props 타입 - 컴포넌트명 + Props
interface MediaCardProps {
  media: MediaDto
  onBookmark: (id: string) => void
}

// ❌ 피하기: I, T 접두사
interface IUser { }      // ❌
type TAuthState = { }    // ❌
```

---

## 🔄 Import 규칙

### 절대 경로 사용 (필수)

```typescript
// ✅ 올바른 import (절대 경로)
import { Button } from '@/components/ui/button'
import { ExampleForm } from '@/app/example/_source/components/ExampleForm'
import { useAuthStore } from '@/stores/auth-store'

// ❌ 잘못된 import (상대 경로)
import { Button } from '../../../components/ui/button'
import { ExampleForm } from './_source/components/ExampleForm'
```

### Import 순서

```typescript
// 1. React 및 Next.js
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

// 2. 외부 라이브러리
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

// 3. API (apis/ 폴더)
import { useGetExampleQuery } from '@/apis/example/ExampleApi.query'
import type { ExampleDto } from '@/apis/example/types/dto'

// 4. 페이지 전용 소스 (_source/)
import { ExampleForm } from './_source/components/ExampleForm'
import { useExampleForm } from './_source/hooks/useExampleForm'

// 5. 공용 컴포넌트
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

// 6. 훅, 스토어, 유틸리티
import { useAuth } from '@/hooks/use-auth'
import { useAuthStore } from '@/stores/auth-store'
import { formatKoreanWon } from '@/utils/format'

// 7. 타입 정의
import type { CampaignType } from '@/types/campaign'

// 8. 스타일
import styles from './page.module.css'
```

### Barrel Exports 금지

```typescript
// ❌ 금지 - index.ts 사용 금지
import { Button, Card, Input } from '@/components'

// ✅ 권장 - 명시적 경로
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
```

---

## 🎯 `_source` 패턴 (회사 표준)

### 언제 사용하나?

페이지에 **3개 이상의 전용 파일**이 필요할 때 `_source/` 폴더를 생성합니다.

### 폴더 구조

```
app/example/
├── _source/
│   ├── components/
│   │   ├── ExampleForm.tsx
│   │   ├── ExampleList.tsx
│   │   └── ExampleDetail.tsx
│   ├── hooks/
│   │   ├── useExampleForm.ts
│   │   └── useExampleData.ts
│   ├── types/
│   │   └── example.ts
│   └── utils/
│       └── validate.ts
└── page.tsx
```

### 사용 예시

```tsx
// app/example/page.tsx
import { ExampleForm } from './_source/components/ExampleForm'
import { ExampleList } from './_source/components/ExampleList'

export default function ExamplePage() {
  return (
    <div>
      <ExampleForm />
      <ExampleList />
    </div>
  )
}
```

```tsx
// app/example/_source/components/ExampleForm.tsx
import { Button } from '@/components/ui/button'
import { useExampleForm } from '../hooks/useExampleForm'

export function ExampleForm() {
  const { handleSubmit } = useExampleForm()

  return (
    <form onSubmit={handleSubmit}>
      <Button type="submit">제출</Button>
    </form>
  )
}
```

### 주의사항

- `_source/` 내부 파일은 **해당 페이지 전용**입니다
- 다른 페이지에서 재사용이 필요하면 `components/` 또는 `hooks/`로 이동하세요
- 파일명은 **PascalCase** (예: `ExampleForm.tsx`, `ExampleList.tsx`)

---

## 🚀 API 자동 생성 (tokript2)

### 명령어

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

### 자동 생성 파일 구조

**이 프로젝트는 `generated/swagger/` 구조를 사용합니다:**

```
generated/
└── swagger/              # ⚠️ 절대 수정/삭제 금지
    ├── @types/
    │   ├── data-contracts.ts    # API 응답/요청 타입
    │   ├── react-query-type.ts  # React Query 타입
    │   └── util-types.ts         # 유틸리티 타입
    ├── @http-client/             # HTTP 클라이언트 설정
    ├── @utils/                   # 유틸리티 함수
    └── <도메인>/
        ├── <도메인명>.api.ts     # API 함수 (직접 사용 비권장)
        └── <도메인명>.query.ts   # React Query 훅 (권장)
```

**예시:**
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

### 사용 예시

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

// 이렇게 하지 마세요!
const data = await MediaCategory.getMediaCategories()
```

### ⚠️ 중요 규칙

**절대 금지:**
- ❌ `generated/` 폴더 내 파일 직접 수정
- ❌ `generated/` 폴더 삭제
- ❌ `.api.ts` 파일 직접 import (`.query.ts` 훅 사용)

**허용:**
- ✅ `pnpm gen:api` 실행하여 재생성
- ✅ `.query.ts` React Query 훅 사용
- ✅ `@types/data-contracts.ts` 타입 import

### API 변경 워크플로우

1. 백엔드 Swagger 스펙 업데이트 확인
2. `pnpm gen:api` 실행
3. `pnpm type-check` 실행하여 타입 에러 확인
4. 영향받는 컴포넌트 수정
5. `pnpm test` 실행하여 테스트 통과 확인

---

## 🎨 스타일링 규칙

### Tailwind CSS 사용

```tsx
// ✅ Tailwind 유틸리티 클래스
<div className="flex items-center gap-4 p-6">
  <Button className="bg-blue-500 hover:bg-blue-600">
    클릭
  </Button>
</div>

// ⚠️ 커스텀 색상은 tailwind.config.ts에 정의
<div className="bg-brand-primary text-white">
  브랜드 색상
</div>

// ❌ 인라인 스타일 지양
<div style={{ display: 'flex', padding: '24px' }}>
  피하기
</div>
```

### 조건부 클래스

```tsx
import { cn } from '@/lib/utils'

// ✅ cn() 유틸리티 사용
<Button
  className={cn(
    "base-classes",
    isActive && "active-classes",
    disabled && "disabled-classes"
  )}
>
  버튼
</Button>
```

---

## 🧪 테스트 전략

### 테스트 실행

```bash
# 단위/컴포넌트 테스트
pnpm test              # Watch 모드
pnpm test:run          # 단일 실행
pnpm test:ui           # Vitest UI
pnpm test:coverage     # 커버리지

# E2E 테스트
pnpm test:e2e          # Playwright 실행
pnpm test:e2e:ui       # Playwright UI
pnpm test:e2e:debug    # 디버그 모드

# 타입 체크
pnpm type-check
```

### 테스트 작성 우선순위

1. **핵심 비즈니스 로직** - 유틸리티 함수, 커스텀 훅
2. **중요 사용자 플로우** - E2E 테스트
3. **UI 컴포넌트** - 필요시에만 (과도한 UI 테스트 지양)

---

## 🔒 Server Components vs Client Components

### Server Components (기본값)

```tsx
// Server Component - 'use client' 없음
export default async function ServerPage() {
  // 서버에서 데이터 페칭
  const data = await fetch('https://api.example.com/data', {
    cache: 'no-store' // 또는 { next: { revalidate: 60 } }
  })

  return <div>{/* ... */}</div>
}
```

### Client Components

```tsx
'use client' // ⭐ 최상단에 선언

import { useState } from 'react'

export function ClientComponent() {
  const [count, setCount] = useState(0)

  return (
    <button onClick={() => setCount(count + 1)}>
      {count}
    </button>
  )
}
```

### 언제 Client Component를 사용하나?

- `useState`, `useEffect` 등 React 훅 사용
- 브라우저 API 사용 (localStorage, window 등)
- 이벤트 핸들러 (`onClick`, `onChange` 등)
- 상태 관리 (Zustand 스토어 등)

---

## 🔧 Server Actions

### 정의

```typescript
// actions/example.ts
'use server'

export async function createExample(formData: FormData) {
  const name = formData.get('name') as string

  // 서버 작업 수행
  // ...

  return { success: true, data: { name } }
}
```

### 사용

```tsx
// app/example/_source/components/ExampleForm.tsx
import { createExample } from '@/actions/example'

export function ExampleForm() {
  return (
    <form action={createExample}>
      <input name="name" type="text" />
      <button type="submit">제출</button>
    </form>
  )
}
```

---

## 🧠 AI 작업 규칙

### 기본 원칙

- ❌ **누락된 컨텍스트를 가정하지 않는다** - 불확실하면 질문한다
- ❌ **라이브러리를 임의로 만들지 않는다** - 검증된 패키지만 사용
- ❌ **파일 존재 여부를 항상 확인한다** - Read 도구로 먼저 확인
- ❌ **기존 코드를 함부로 삭제하지 않는다** - 명시적 지시가 있을 때만

### 파일 생성 규칙

- **요청받은 것만 한다** - 더도 말고 덜도 말고
- **새 파일보다 기존 파일 편집 우선**
- **문서 파일(\*.md) 자동 생성 금지** - 명시적 요청 시에만

### 작업 진행 방식

- **커밋 가능한 단위로 작업** - 한 번에 모든 기능 구현 금지
- **각 단계 완료 후 테스트** - 개발 서버 실행 결과 확인
- **완성된 상태 유지** - 사용자가 언제든 커밋 가능하도록

### 코드 품질 기준

- **500줄 이상 파일 금지** - 하위 컴포넌트/유틸로 분할
- **타입 안정성 우선** - TypeScript strict mode 준수
- **회사 표준 준수** - 이 문서의 모든 규칙 따르기

---

## 📚 참고 문서

- **회사 템플릿 README**: `/README.md` (똑똑한개발자 표준)
- **프로젝트 아키텍처**: `@PLANNING.md`
- **제품 요구사항**: `@PRD.md`
- **Next.js 공식 문서**: https://nextjs.org/docs
- **shadcn/ui**: https://ui.shadcn.com/

---

## ⚠️ 주의사항

### 절대 하지 말 것

- ❌ **`generated/` 폴더 수정/삭제** (가장 중요!)
- ❌ 상대 경로 import
- ❌ Barrel exports (`index.ts`)
- ❌ 한글 파일명/폴더명
- ❌ 500줄 이상 파일
- ❌ 인라인 스타일 남용
- ❌ 테스트 없이 배포

### `generated/` 폴더 안전 규칙

**⚠️ 이 폴더는 자동 생성 전용입니다:**

```bash
generated/
├── swagger/       # pnpm gen:api로 생성
├── fonts/         # tokript2로 생성
├── icons/         # tokript2로 생성
├── path/          # tokript2로 생성
└── tokens/        # tokript2로 생성
```

**절대 금지:**
- ❌ 파일 직접 수정
- ❌ 파일 삭제
- ❌ 폴더 삭제
- ❌ 수동으로 파일 추가

**문제 발생 시:**
1. 해당 명령어 재실행 (`pnpm gen:api`, `pnpm tokript gen:icon` 등)
2. 타입 에러 확인 (`pnpm type-check`)
3. 영향받는 파일 수정

### 반드시 할 것

- ✅ 회사 표준 폴더 구조 준수
- ✅ `_source` 패턴 활용
- ✅ tokript2 자동 생성 도구 사용
- ✅ 절대 경로 import
- ✅ Server Components 우선 사용
- ✅ 타입 안정성 확보
- ✅ 테스트 작성

---

**마지막 업데이트**: 2025-01-10
**문서 버전**: 2.0 (회사 표준 준수)
