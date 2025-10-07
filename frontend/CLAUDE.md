## 🔄 프로젝트 인식 및 컨텍스트

### 📚 필수 문서 읽기 체인
**⚠️ 중요**: 새로운 대화를 시작할 때 항상 아래 문서를 읽어 프로젝트를 이해합니다.

1. **`@PLANNING.md`** (메인 아키텍처 문서)
   - 프로젝트의 폴더 구조, 아키텍처 원칙, 기술 스택 이해
   - 도메인 기반 설계 원칙 및 컴포넌트 배치 규칙
   - API 자동 생성 워크플로우 (tokript2 + Swagger)

2. **`@PRD.md`** (제품 요구사항 문서) - 필요시
   - 비즈니스 요구사항 및 기능 스펙 확인
   - 작업 중인 페이지와 관련된 상세 요구사항

### 🎯 프로젝트 특성 이해

#### 핵심 아키텍처
- **Next.js 15 App Router** 기반
- **도메인 중심 구조**: `domains/` 폴더에 비즈니스 로직 격리
- **API 자동 생성**: Swagger → tokript2 → React Query 훅
- **타입 안전성**: TypeScript strict mode + Zod 검증

#### 폴더 구조 원칙
```
src/
├── app/              # 라우팅 전용 (비즈니스 로직 최소화)
├── components/       # 공통 컴포넌트
│   ├── ui/          # shadcn/ui (범용)
│   ├── shared/      # 프로젝트 공통 (재사용)
│   ├── layouts/     # 레이아웃
│   └── map/         # 지도 관련
├── domains/         # 도메인별 비즈니스 로직
│   └── <domain>/components/  # 도메인 전용 컴포넌트
├── generated/       # 자동 생성 (수정 금지)
├── hooks/           # 커스텀 훅
├── stores/          # Zustand 전역 상태
└── types/           # 타입 정의
```

#### 컴포넌트 배치 결정 플로우
1. 특정 도메인 전용? → `domains/<domain>/components/`
2. 여러 곳에서 재사용? → `components/shared/`
3. 범용 UI 컴포넌트? → `components/ui/`

### 🧱 코드 구조 및 모듈화
- **500줄을 초과하는 컴포넌트나 파일을 절대 만들지 않는다.** 파일이 이 제한에 근접하면 하위 컴포넌트나 유틸리티 함수로 분할하여 리팩토링한다.

### 📝 **네이밍 규칙**

#### 파일 및 폴더 네이밍
- **컴포넌트 파일명**: kebab-case 사용 **MUST**
  ```
  ✅ media-card.tsx
  ✅ campaign-map.tsx
  ❌ MediaCard.tsx
  ❌ CampaignMap.tsx
  ```

- **비컴포넌트 파일명**: kebab-case 사용 **MUST**
  ```
  ✅ use-auth.ts
  ✅ format-price.ts
  ✅ media-store.ts
  ❌ useAuth.ts
  ❌ formatPrice.ts
  ```

- **폴더명**: kebab-case 사용 **MUST**
  ```
  ✅ domains/media/components/
  ✅ components/shared/
  ❌ domains/Media/Components/
  ```

- **Next.js 특수 파일**: 소문자 고정 **MUST**
  ```
  ✅ page.tsx, layout.tsx, loading.tsx, error.tsx
  ❌ Page.tsx, Layout.tsx
  ```

- **Barrel exports (index.ts)**: 사용 금지 **MUST NOT**
  ```typescript
  // ❌ 금지
  import { Button, Card } from '@/components'

  // ✅ 권장
  import { Button } from '@/components/ui/button'
  import { Card } from '@/components/ui/card'
  ```

#### 실제 프로젝트 예시
```
✅ 도메인 컴포넌트
domains/media/components/media-card.tsx          → export function MediaCard()
domains/campaign/components/campaign-map.tsx     → export function CampaignMap()

✅ 공통 컴포넌트
components/shared/price-display.tsx              → export function PriceDisplay()
components/shared/status-badge.tsx               → export function StatusBadge()

✅ UI 컴포넌트
components/ui/button.tsx                         → export function Button()
components/ui/card.tsx                           → export function Card()

✅ 훅
hooks/use-auth.ts                                → export function useAuth()
hooks/use-media-filter.ts                        → export function useMediaFilter()

✅ 스토어
stores/auth-store.ts                             → export const useAuthStore
stores/campaign-store.ts                         → export const useCampaignStore

✅ 유틸리티
lib/utils.ts                                     → export function formatKoreanWon()
lib/validators/campaign-schema.ts                → export const campaignSchema
```

#### TypeScript 타입/인터페이스
```typescript
// ✅ 권장: 접두사 없이 PascalCase
interface User {
  id: string
  name: string
}

type AuthState = {
  isAuthenticated: boolean
  user: User | null
}

// ✅ Props 타입: 컴포넌트명 + Props
interface MediaCardProps {
  media: MediaDto
  onBookmark: (id: string) => void
}

// ❌ 피하기: I, T 접두사
interface IUser { }
type TAuthState = { }
```

#### 변수 및 함수 네이밍
```typescript
// ✅ 변수: camelCase
const userName = 'John'
const isLoading = true

// ✅ 상수: UPPER_SNAKE_CASE
const MAX_RETRY_COUNT = 3
const API_BASE_URL = 'https://api.example.com'

// ✅ 함수: camelCase
function getUserData() { }
function formatKoreanWon(amount: number) { }

// ✅ 이벤트 핸들러: handle 접두사
const handleClick = () => { }
const handleSubmit = async () => { }
```

#### Next.js 특화 규칙
```typescript
// ✅ 동적 라우트
app/media-detail/[id]/page.tsx

// ✅ 라우트 그룹
app/(admin)/dashboard/page.tsx
app/(user)/profile/page.tsx

// ✅ API 라우트
app/api/media/[id]/route.ts
```

### 🎨 **색상 사용 규칙**

#### 필수 규칙 (MUST)
- ❌ **절대 하드코딩 색상 사용 금지**
  ```tsx
  // ❌ 금지
  <div className="text-[#111111]" />
  <div className="bg-[#6040B0]" />
  <div className="border-[#E5E5EC]" />
  ```

- ✅ **Tailwind 토큰 사용 필수**
  ```tsx
  // ✅ 권장
  <div className="text-neutral-800" />
  <div className="bg-brand-primary" />
  <div className="border-neutral-200" />
  ```

#### 색상 선택 가이드
1. **브랜드 색상**: 주요 CTA, 강조 → `brand-primary`
2. **에러/성공**: 상태 표시 → `error`, `success`
3. **텍스트**:
   - 제목/본문 → `text-neutral-800`
   - 부가 정보 → `text-neutral-500`
   - Placeholder → `placeholder:text-neutral-400`
4. **배경**: `bg-neutral-0` (흰색), `bg-neutral-50` (연한 회색)
5. **Border**: `border-neutral-200`

#### 참고 문서
- [색상 시스템 가이드](./docs/_development/COLOR_SYSTEM.md)

### 🔗 **Import 규칙**

#### 절대 경로 사용 (MUST)
```typescript
// ✅ 올바른 import
import { Button } from '@/components/ui/button'
import { MediaCard } from '@/domains/media/components/media-card'
import { useMedia카테고리GetMediaCategoriesQuery } from '@/generated/swagger/media-categories/Media카테고리.query'

// ❌ 상대 경로 금지
import { Button } from '../../../components/ui/button'
```

#### Import 순서 (권장)
```typescript
// 1. 외부 라이브러리
import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'

// 2. 자동 생성된 API
import { useMedia카테고리GetMediaCategoriesQuery } from '@/generated/swagger/media-categories/Media카테고리.query'
import type { MediaCategoryDto } from '@/generated/swagger/@types/data-contracts'

// 3. 도메인 컴포넌트
import { MediaCard } from '@/domains/media/components/media-card'

// 4. 공통 컴포넌트
import { Button } from '@/components/ui/button'
import { PriceDisplay } from '@/components/shared/price-display'

// 5. 훅, 스토어, 유틸리티
import { useAuth } from '@/hooks/use-auth'
import { useAuthStore } from '@/stores/auth-store'
import { formatKoreanWon } from '@/lib/utils'

// 6. 타입 정의
import type { CampaignType } from '@/types/campaign'
```

#### 중요 규칙
- ❌ `generated/` 폴더에서 직접 API 함수 import 금지 (React Query 훅 사용)
- ❌ 서버 전용 코드를 클라이언트에서 import 금지
- ❌ Barrel exports (index.ts) 사용 금지
- ✅ 순환 참조 방지 - 도메인 간 직접 참조 금지

### 🔨 작업 진행 방식
- **작업을 의미있는 커밋 가능한 단위로 나누어 진행한다**
- 한 번에 모든 기능을 구현하지 말고, 논리적 단위로 나누어 작업
- 각 단계가 완료되면 개발 서버에서 테스트하여 정상 동작 확인
- 사용자가 원할 때 커밋할 수 있도록 완성된 상태 유지
- **작업 단위 예시**:
1. 타입 정의 → 인터페이스 및 스키마 작성
2. 컴포넌트 구현 → 기본 UI 구조 작성
3. 비즈니스 로직 → 커스텀 훅으로 로직 분리
4. 스타일링 → Tailwind CSS로 디자인 적용
5. 테스트 작성 및 실행 → 단위 테스트와 E2E 테스트 작성
- **각 작업 단위 완료 시**:
- 구현한 내용 요약 제공
- 개발 서버 실행 결과 확인
- 다음 작업 단위 예고

- **절대 하지 말아야 할 것**:
- ❌ 여러 기능을 한꺼번에 구현
- ❌ 테스트 없이 다음 단계로 진행
- ❌ 미완성 상태로 다음 작업 시작

### 🧪 **테스트 전략**

#### 테스트 프레임워크
- **Vitest 3**: 단위 테스트 및 컴포넌트 테스트
- **@testing-library/react 16**: React 컴포넌트 테스트
- **Playwright 1.55**: E2E 테스트
- **Happy DOM / JSDOM**: DOM 환경

#### 테스트 실행 명령어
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
pnpm type-check        # TypeScript 타입 검증
```

#### 테스트 작성 우선순위
1. **핵심 비즈니스 로직**: 유틸리티 함수, 커스텀 훅
2. **중요 사용자 플로우**: E2E 테스트로 검증
3. **UI 컴포넌트**: 필요시에만 작성 (과도한 UI 테스트 지양)

### 🔧 API 자동 생성 코드 작업 규칙

#### 자동 생성된 파일 처리 (MUST)
```bash
# ❌ 절대 금지: generated/ 폴더 내 파일 직접 수정
# src/generated/swagger/**/* 파일 수정 금지

# ✅ 올바른 방법: Swagger 스펙 업데이트 후 재생성
pnpm gen:api
```

#### API 사용 패턴
```typescript
// ✅ 권장: 자동 생성된 React Query 훅 사용
import { useMedia카테고리GetMediaCategoriesQuery } from '@/generated/swagger/media-categories/Media카테고리.query'

export function MediaList() {
  const { data, isLoading, error } = useMedia카테고리GetMediaCategoriesQuery({
    queryParams: { page: 1, size: 10 }
  })

  if (isLoading) return <LoadingSpinner />
  if (error) return <ErrorMessage error={error} />

  return <div>{data?.items.map(item => <MediaCard key={item.id} {...item} />)}</div>
}

// ❌ 비권장: API 클라이언트 직접 사용
import { Media카테고리 } from '@/generated/swagger/media-categories/Media카테고리.api'
```

#### 타입 사용
```typescript
// ✅ 자동 생성된 타입 import
import type { MediaCategoryDto, MediaDto } from '@/generated/swagger/@types/data-contracts'

interface MediaCardProps {
  media: MediaDto
  onBookmark: (id: string) => void
}
```

#### API 변경 워크플로우
1. **백엔드 Swagger 스펙 업데이트 확인**
2. **프론트엔드에서 재생성**: `pnpm gen:api`
3. **타입 에러 확인**: `pnpm type-check`
4. **영향받는 컴포넌트 수정**
5. **테스트 실행**: `pnpm test`

#### 자동 생성 파일 구조 이해
```
src/generated/swagger/
├── @types/
│   ├── data-contracts.ts    # API 응답/요청 타입
│   ├── react-query-type.ts  # React Query 타입
│   └── util-types.ts         # 유틸리티 타입
├── <도메인>/
│   ├── <도메인명>.api.ts      # API 클라이언트 함수 (직접 사용 비권장)
│   └── <도메인명>.query.ts    # React Query 훅 (권장)
```

### 🧠 AI 동작 규칙

#### 코드 작업 원칙
- **누락된 컨텍스트를 가정하지 않는다. 불확실할 때는 질문한다.**
- **라이브러리나 함수를 임의로 만들지 않는다** - 알려진, 검증된 React/Next.js 패키지만 사용한다.
- **파일 경로와 컴포넌트 이름이 존재하는지 항상 확인한다.**
- **기존 코드를 삭제하거나 덮어쓰지 않는다** (명시적 지시가 없는 한)

#### API 작업 특수 규칙
- ❌ `generated/` 폴더 파일 절대 수정 금지
- ✅ API 변경 필요 시 백엔드 팀에 Swagger 스펙 업데이트 요청
- ✅ `pnpm gen:api` 실행 후 타입 에러 확인
- ✅ React Query 훅 사용, 직접 API 함수 호출 지양

#### 파일 생성 원칙
- **요청받은 것만 한다. 더도 말고 덜도 말고.**
- **목표 달성에 절대적으로 필요한 경우가 아니라면 파일을 생성하지 않는다.**
- **항상 새 파일을 만드는 것보다 기존 파일을 편집하는 것을 선호한다.**
- **사용자가 명시적으로 요청하지 않는 한 문서 파일(*.md)이나 README 파일을 생성하지 않는다.**