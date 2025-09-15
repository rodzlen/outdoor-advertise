# 로컬 광고주 캠페인 생성 위자드 구현 계획서

## 📋 개요

### 목적
로컬 광고주를 위한 3단계 캠페인 생성 위자드를 구현합니다. 주소 검색, 예산 설정, AI 프롬프트 입력을 통해 맞춤형 옥외광고 캠페인을 생성합니다.

### 주요 기능
- 주소 검색 및 선택 (Step 1)
- 월 광고 예산 설정 (Step 2)
- AI 프롬프트 기반 캠페인 목적 입력 (Step 3)
- 로그인 상태에 따른 조건부 처리

### 기술 스택
- Next.js 15 App Router
- TypeScript 5
- Tailwind CSS 4
- Zustand (상태 관리)
- React Hook Form (폼 관리)
- shadcn/ui (UI 컴포넌트)

## 🏗️ 아키텍처 설계

### 라우팅 구조
```
src/app/
├── campaigns/
│   └── create/
│       └── local/
│           ├── page.tsx                    # Step 1 (기본 페이지)
│           ├── step-2/
│           │   └── page.tsx                # Step 2
│           ├── step-3/
│           │   └── page.tsx                # Step 3
│           └── _components/               # 공통 컴포넌트
│               ├── wizard-header.tsx      # 진행 상태 헤더
│               ├── wizard-navigation.tsx  # 이전/다음 버튼
│               ├── address-search.tsx     # 주소 검색 (Step 1)
│               ├── budget-selector.tsx    # 예산 선택 (Step 2)
│               └── prompt-input.tsx       # 프롬프트 입력 (Step 3)
```

### 상태 관리 구조
```typescript
// src/stores/local-campaign-store.ts
interface LocalCampaignStore {
  // Step 1
  address: {
    fullText: string
    latitude?: number
    longitude?: number
    region?: string
  } | null

  // Step 2
  monthlyBudget: number // 원 단위

  // Step 3
  aiPrompt: string

  // Actions
  setAddress: (address: LocalCampaignStore['address']) => void
  setBudget: (budget: number) => void
  setPrompt: (prompt: string) => void
  resetWizard: () => void

  // Validation
  isStep1Valid: () => boolean
  isStep2Valid: () => boolean
  isStep3Valid: () => boolean
}
```

## 📝 구현 상세

### Step 1: 주소 검색 페이지

#### 컴포넌트 구조
```typescript
// campaigns/create/local/_components/address-search.tsx
interface AddressSearchProps {
  value: string | null
  onChange: (address: AddressResult) => void
}

interface AddressResult {
  fullText: string
  latitude?: number
  longitude?: number
  region?: string
}
```

#### 주요 기능
1. **주소 검색 API 연동**
   - Debounced 검색 (300ms)
   - 최대 5개 결과 표시
   - 로딩 상태 표시

2. **검색 결과 표시**
   - 드롭다운 형태
   - 장소명 + 주소 표시
   - Hover 효과

3. **선택된 주소 관리**
   - 칩 형태로 표시
   - X 버튼으로 삭제 가능
   - 단일 선택만 허용

#### 스타일링 상세
```css
/* 검색 입력 필드 */
- Default: border-[#E5E5EC]
- Hover: bg-[#F7F7FB]
- Active: border-[#111111]
- Border-radius: 100px
- Height: 56px

/* 검색 결과 드롭다운 */
- Shadow: 10px 10px 30px rgba(17,17,17,0.1)
- Item hover: bg-[#F7F7FB]
- Max items: 5
```

### Step 2: 예산 설정 페이지

#### 컴포넌트 구조
```typescript
// campaigns/create/local/_components/budget-selector.tsx
interface BudgetSelectorProps {
  value: number // 원 단위
  onChange: (budget: number) => void
  min?: number // 기본값: 1000000 (1백만)
  max?: number // 제한 없음
}
```

#### 주요 기능
1. **버튼 방식 조정**
   - -1천만원, -1백만원 버튼
   - +1백만원, +1천만원 버튼
   - 최소값 체크 (1백만원)

2. **직접 입력 모드**
   - 숫자만 입력 가능
   - 실시간 포맷팅
   - 자동 단위 변환

3. **단위 변환 로직**
   ```typescript
   formatBudget(value: number): string {
     if (value >= 100000000) {
       const 억 = Math.floor(value / 100000000)
       const 천만 = Math.floor((value % 100000000) / 10000000)
       return 천만 ? `${억}억 ${천만}천만 원` : `${억}억 원`
     }
     if (value >= 10000000) {
       return `${value / 10000000}천만 원`
     }
     return `${value / 1000000}백만 원`
   }
   ```

### Step 3: AI 프롬프트 입력 페이지

#### 컴포넌트 구조
```typescript
// campaigns/create/local/_components/prompt-input.tsx
interface PromptInputProps {
  value: string
  onChange: (prompt: string) => void
  maxLength?: number // 기본값: 500
  placeholder?: string
}
```

#### 주요 기능
1. **텍스트 영역 관리**
   - 여러 줄 입력 지원
   - 글자 수 카운터
   - 자동 높이 조절

2. **유효성 검증**
   - 최소 10자 이상
   - 최대 500자 제한
   - 부적절한 내용 필터링

3. **로그인 체크 로직**
   ```typescript
   const handleSubmit = async () => {
     const isLoggedIn = await checkAuthStatus()

     if (!isLoggedIn) {
       openLoginModal({
         onSuccess: () => {
           submitCampaign()
           router.push('/campaign/ai-report')
         }
       })
     } else {
       await submitCampaign()
       router.push('/campaign/ai-report')
     }
   }
   ```

## 🔧 공통 컴포넌트

### WizardHeader
```typescript
interface WizardHeaderProps {
  currentStep: 1 | 2 | 3
  totalSteps: 3
}
```
- 진행 상태 표시
- 현재 단계 강조

### WizardNavigation
```typescript
interface WizardNavigationProps {
  onPrevious: () => void
  onNext: () => void
  previousLabel?: string
  nextLabel?: string
  isNextDisabled?: boolean
  isLoading?: boolean
}
```
- 이전/다음 버튼
- 로딩 상태 처리
- 조건부 활성화

## 🎨 디자인 시스템

### 색상 팔레트
```typescript
const colors = {
  primary: '#111111',      // 검정 (활성 상태)
  secondary: '#F1F1F5',    // 연회색 (비활성 배경)
  border: '#E5E5EC',       // 테두리
  hover: '#F7F7FB',        // 호버 배경
  text: {
    primary: '#111111',    // 기본 텍스트
    secondary: '#555555',  // 보조 텍스트
    disabled: '#999999'    // 비활성 텍스트
  }
}
```

### 타이포그래피
```typescript
const typography = {
  title: 'text-[40px] font-semibold',
  subtitle: 'text-[20px] font-normal text-[#555555]',
  body: 'text-[16px] font-normal',
  button: 'text-[14px] tracking-[-0.35px]',
  label: 'text-[16px] font-semibold'
}
```

## 📊 데이터 플로우

### API 엔드포인트
```typescript
// Mock API 구조
POST /api/campaigns/local
{
  address: {
    fullText: string
    latitude?: number
    longitude?: number
  },
  monthlyBudget: number,
  aiPrompt: string,
  userId?: string
}

// 주소 검색 API
GET /api/address/search?query={query}
Response: AddressResult[]
```

### 세션 스토리지 관리
```typescript
// 브라우저 새로고침 대응
const saveToSession = (step: number, data: any) => {
  sessionStorage.setItem(`local-wizard-step-${step}`, JSON.stringify(data))
}

const loadFromSession = (step: number) => {
  const data = sessionStorage.getItem(`local-wizard-step-${step}`)
  return data ? JSON.parse(data) : null
}
```

## 🧪 테스트 계획

### 단위 테스트
1. **주소 검색 컴포넌트**
   - 검색 API 호출
   - 결과 표시
   - 선택/삭제 기능

2. **예산 선택 컴포넌트**
   - 증감 버튼 동작
   - 직접 입력 유효성
   - 단위 변환 정확성

3. **프롬프트 입력 컴포넌트**
   - 글자 수 제한
   - 유효성 검증
   - 제출 로직

### E2E 테스트
```typescript
// tests/e2e/local-campaign-wizard.spec.ts
test.describe('로컬 광고주 캠페인 생성 위자드', () => {
  test('전체 플로우 완료', async ({ page }) => {
    // Step 1: 주소 검색
    await page.goto('/campaigns/create/local')
    await page.fill('[data-testid="address-search"]', '강남역')
    await page.click('[data-testid="search-result-0"]')
    await page.click('[data-testid="next-button"]')

    // Step 2: 예산 설정
    await page.click('[data-testid="budget-increase-1000"]')
    await page.click('[data-testid="next-button"]')

    // Step 3: 프롬프트 입력
    await page.fill('[data-testid="ai-prompt"]', '테스트 프롬프트...')
    await page.click('[data-testid="submit-button"]')

    // 결과 확인
    await expect(page).toHaveURL('/campaign/ai-report')
  })
})
```

## 📅 구현 일정

### Phase 1: 기초 설정 (Day 1)
- [ ] 라우팅 구조 설정
- [ ] Zustand 스토어 구현
- [ ] 공통 컴포넌트 개발 (Header, Navigation)

### Phase 2: Step 1 구현 (Day 2)
- [ ] 주소 검색 API Mock 구현
- [ ] 주소 검색 컴포넌트 개발
- [ ] 검색 결과 드롭다운 UI

### Phase 3: Step 2 구현 (Day 3)
- [ ] 예산 선택 컴포넌트 개발
- [ ] 단위 변환 로직 구현
- [ ] 직접 입력 모드 추가

### Phase 4: Step 3 구현 (Day 4)
- [ ] 프롬프트 입력 컴포넌트 개발
- [ ] 로그인 체크 로직 구현
- [ ] 캠페인 제출 API 연동

### Phase 5: 통합 및 테스트 (Day 5)
- [ ] 전체 플로우 테스트
- [ ] 세션 스토리지 연동
- [ ] 성능 최적화
- [ ] 접근성 검증

## ✅ 체크리스트

### 기능 요구사항
- [ ] 3단계 위자드 플로우 구현
- [ ] 주소 검색 및 선택 기능
- [ ] 예산 설정 (버튼 + 직접 입력)
- [ ] AI 프롬프트 입력
- [ ] 로그인 상태 체크
- [ ] 세션 스토리지 연동

### UI/UX 요구사항
- [ ] 반응형 디자인
- [ ] 호버/액티브 상태 구현
- [ ] 로딩 상태 표시
- [ ] 에러 처리 및 안내
- [ ] 접근성 (WCAG 2.1 AA)

### 기술 요구사항
- [ ] TypeScript 타입 안정성
- [ ] Tailwind CSS 스타일링
- [ ] Zustand 상태 관리
- [ ] React Hook Form 폼 관리
- [ ] 테스트 커버리지 80% 이상

## 🔗 참고 자료

- [로컬 광고주 캠페인 요구사항](./local-campaign-needs.md)
- [PRD 문서](/PRD.md)
- [프로젝트 계획서](/PLANNING.md)
- [Mock API 전략](/MOCK-API-STRATEGY.md)

---

*이 문서는 로컬 광고주 캠페인 생성 위자드 구현을 위한 상세 계획서입니다.*
*구현 과정에서 필요에 따라 업데이트될 수 있습니다.*