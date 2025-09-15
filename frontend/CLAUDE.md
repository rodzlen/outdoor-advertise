## 🔄 프로젝트 인식 및 컨텍스트
- **새로운 대화를 시작할 때 항상 `@PLANNING.md`를 읽어** 프로젝트의 아키텍처, 목표, 스타일, 제약사항을 이해한다.
- **`@PLANNING.md`에서 참조하는 관련 문서들도 함께 확인한다:**
  - `@MOCK-API-STRATEGY.md`: 백엔드 없이 개발하는 Mock API 전략
  - `@PRD.md`: 제품 요구사항 문서 (필요시)
- **문서에 설명된 일관된 명명 규칙, 파일 구조, 아키텍처 패턴을 사용한다.**

### 📚 필수 문서 읽기 체인
 **⚠️ 중요**: AI는 아래 문서를 읽을 때 반드시 연결된 모든 참조 문서도 함께 읽어야 합니다.
1. **`@PLANNING.md`** (메인 아키텍처 문서)
  - 프로젝트의 아키텍처, 목표, 스타일, 제약사항을 이해
    - **필수 참조 문서들:**
      - `@MOCK-API-STRATEGY.md` → 백엔드 없이 개발하는 Mock API 전략
      - `@PRD.md` → 제품 요구사항 문서
2. **`@PRD.md`** (제품 요구사항 문서)
    - **필수 참조 파일들:**
      - `docs/` 폴더 내의 모든 상세 요구사항 문서
      - 특히 작업 중인 페이지와 관련된 `.md` 파일 
3. **`@MOCK-API-STRATEGY.md`** (Mock API 전략)
    - API 관련 작업 시 반드시 참조
    - 서버 메모리 Mock DB 구조와 패턴 확인
 
 ### 🎯 문서 참조 규칙
 - **문서 내에 링크나 참조가 있으면 무조건 해당 문서도 읽기**
 - **파일 경로가 명시되어 있으면 해당 파일 확인**
 - **일관된 명명 규칙, 파일 구조, 아키텍처 패턴 사용**

### 🧱 코드 구조 및 모듈화
- **500줄을 초과하는 컴포넌트나 파일을 절대 만들지 않는다.** 파일이 이 제한에 근접하면 하위 컴포넌트나 유틸리티 함수로 분할하여 리팩토링한다.

### 📝 **네이밍 규칙**

#### 파일 및 폴더 네이밍
- **컴포넌트 파일명**: kebab-case 권장 (`user-profile.tsx`) 또는 PascalCase (`UserProfile.tsx`) - 팀 일관성 유지 **MUST**
- **비컴포넌트 파일명**: kebab-case 사용 (`use-auth.ts`, `format-date.ts`) **SHOULD**
- **폴더명**: kebab-case 사용 (`user-management/`, `auth-hooks/`) **SHOULD**
- **Next.js 특수 파일**: 소문자 고정 (`page.tsx`, `layout.tsx`, `loading.tsx`) **MUST**
- **테스트 파일**: 컴포넌트 파일 옆에 `.test.ts` 또는 `.spec.ts` 접미사 사용 **SHOULD**
- **Barrel exports (index.ts)**: 컴포넌트에서 사용 금지, 직접 import 사용 **MUST NOT**
  ```typescript
  // ❌ 금지
  import { Button, Card } from '@/components'

  // ✅ 권장
  import { Button } from '@/components/ui/button'
  import { Card } from '@/components/ui/card'
  ```

#### 컴포넌트 네이밍
- **React 컴포넌트**: PascalCase 사용
  ```typescript
  // 파일: user-profile.tsx
  export default function UserProfile() { }

  // 파일: product-card.tsx
  export function ProductCard() { }
  ```

#### 변수 및 함수 네이밍
- **변수/상수**: camelCase (`userName`, `isLoading`)
- **상수(불변값)**: UPPER_SNAKE_CASE (`MAX_RETRY_COUNT`, `API_BASE_URL`)
- **함수**: camelCase (`getUserData`, `handleSubmit`)
- **이벤트 핸들러**: `handle` 접두사 사용 (`handleClick`, `handleSubmit`)

#### TypeScript 타입/인터페이스
- **인터페이스/타입**: PascalCase, 접두사 없이 사용 (I, T 접두사 사용 안 함)
  ```typescript
  // ✅ 권장
  interface User {
    id: string
    name: string
  }

  type AuthState = {
    isAuthenticated: boolean
    user: User | null
  }

  // ❌ 피하기
  interface IUser { }
  type TAuthState = { }
  ```
- **Props 타입**: 컴포넌트명 + `Props` 접미사
  ```typescript
  interface UserProfileProps {
    userId: string
    onEdit: () => void
  }
  ```

#### 커스텀 훅 네이밍
- **커스텀 훅**: 반드시 `use` 접두사 사용
  ```typescript
  // hooks/use-auth.ts
  export function useAuth() { }

  // hooks/use-fetch-data.ts
  export function useFetchData() { }
  ```

#### API 및 유틸리티 함수
- **API 함수**: 동작을 나타내는 동사로 시작 (`fetchUser`, `createPost`, `updateProfile`)
- **유틸리티 함수**: 기능을 설명하는 이름 (`formatDate`, `validateEmail`, `parseJSON`)

#### Next.js 특화 규칙
- **동적 라우트**: `[param]` 형식 사용 (`[id]`, `[slug]`)
- **라우트 그룹**: `(folderName)` 형식으로 조직화 (`(auth)`, `(dashboard)`)
- **API 라우트**: RESTful 네이밍 (`/api/users/[id]`)

### 🔗 **Import 규칙**
- **절대 경로 import를 !!사용한다!!** (`@/components`, `@/lib`, `@/features` 등)
- **순환 참조를 피한다** - 피처 간 직접 참조 금지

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

### 🧪 **테스트 작성 및 실행 가이드**

#### 테스트 프레임워크
- **Vitest**: 단위 테스트 및 컴포넌트 테스트
- **Testing Library**: React 컴포넌트 테스트
- **Playwright**: E2E(End-to-End) 테스트

#### 테스트 파일 구조
```
tests/
├── unit/                    # 단위 테스트
│   ├── components/         # 컴포넌트 테스트
│   ├── hooks/             # 커스텀 훅 테스트
│   └── utils/             # 유틸리티 함수 테스트
├── e2e/                    # E2E 테스트
│   ├── *.spec.ts          # Playwright 테스트 파일
│   └── fixtures/          # 테스트 데이터
└── setup.ts               # 테스트 환경 설정
```

#### 테스트 작성 규칙
1. **컴포넌트 테스트 작성 시**:
   ```typescript
   // 파일: tests/unit/components/[component-name].test.tsx
   import { describe, expect, it } from 'vitest'
   import { render, screen } from '@testing-library/react'
   import userEvent from '@testing-library/user-event'

   describe('ComponentName', () => {
     it('should render correctly', () => {
       // 렌더링 테스트
     })

     it('should handle user interactions', async () => {
       // 사용자 인터랙션 테스트
     })
   })
   ```

2. **E2E 테스트 작성 시**:
   ```typescript
   // 파일: tests/e2e/[feature-name].spec.ts
   import { test, expect } from '@playwright/test'

   test.describe('Feature Name', () => {
     test('should perform expected behavior', async ({ page }) => {
       await page.goto('/path')
       // E2E 테스트 로직
     })
   })
   ```

#### 테스트 실행 명령어
```bash
# 단위 테스트
pnpm test              # Watch 모드로 실행
pnpm test:run          # 단일 실행
pnpm test:ui           # Vitest UI 모드
pnpm test:coverage     # 커버리지 포함 실행

# E2E 테스트
pnpm test:e2e          # Playwright 테스트 실행
pnpm test:e2e:ui       # Playwright UI 모드
pnpm test:e2e:debug    # 디버그 모드로 실행
```

#### 테스트 작성 시점
- **컴포넌트 구현 직후**: 기본 렌더링 및 props 테스트
- **비즈니스 로직 구현 후**: 상태 변경 및 이벤트 핸들러 테스트
- **페이지 완성 후**: E2E 테스트로 전체 플로우 검증
- **버그 수정 시**: 재발 방지를 위한 회귀 테스트 추가

#### 테스트 커버리지 목표
- **단위 테스트**: 주요 로직 80% 이상 커버
- **컴포넌트 테스트**: 사용자 인터랙션 중심 테스트
- **E2E 테스트**: 핵심 사용자 플로우 100% 커버

### 🧠 AI 동작 규칙
- **누락된 컨텍스트를 가정하지 않는다. 불확실할 때는 질문한다.**
- **라이브러리나 함수를 임의로 만들지 않는다** 
– 알려진, 검증된 React/Next.js 패키지만 사용한다.
- 코드에서 참조하기 전에 **파일 경로와 컴포넌트 이름이 존재하는지 항상 확인한다.**
- 명시적으로 지시받거나 작업의 일부가 아닌 한 **기존 코드를 삭제하거나 덮어쓰지 않는다.**

**중요 지시사항**
알림요청받은 것만 한다.
더도 말고 덜도 말고.
목표 달성에 절대적으로 필요한 경우가 아니라면 파일을 생성하지 않는다.
항상 새 파일을 만드는 것보다 기존 파일을 편집하는 것을 선호한다.
사용자가 명시적으로 요청하지 않는 한 문서 파일(*.md)이나 README 파일을 생성하지 않는다.