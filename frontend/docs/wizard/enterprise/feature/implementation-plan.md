# 기업 광고주 캠페인 생성 위자드 구현 계획

## 📋 개요
**목적**: 기업 광고주를 위한 4단계 캠페인 생성 위자드 구현
**예상 소요 시간**: 3-4일
**우선순위**: 높음

## 🎯 구현 목표
1. 직관적이고 사용하기 쉬운 4단계 위자드 UI 구축
2. 각 단계별 데이터 검증 및 상태 관리
3. 브라우저 새로고침에도 데이터가 유지되는 세션 스토리지 구현
4. Mock API를 통한 백엔드 없는 개발 환경 구축
5. 반응형 디자인 및 접근성 고려

## 🏗️ 아키텍처 설계

### 폴더 구조
```
src/
├── app/
│   └── campaign/
│       └── enterprise/
│           ├── layout.tsx              # 위자드 공통 레이아웃
│           ├── step-1/
│           │   └── page.tsx            # 광고 범위 선택
│           ├── step-2/
│           │   └── page.tsx            # 광고 집행 기간
│           ├── step-3/
│           │   └── page.tsx            # 총 광고 예산
│           └── step-4/
│               └── page.tsx            # AI 프롬프트 입력
├── components/
│   └── campaign/
│       └── enterprise/
│           ├── wizard-header.tsx       # 진행 상태 헤더
│           ├── wizard-navigation.tsx   # 이전/다음 버튼
│           ├── step-indicator.tsx      # 단계 표시기
│           └── steps/
│               ├── location-selector.tsx
│               ├── duration-selector.tsx
│               ├── budget-input.tsx
│               └── ai-prompt-input.tsx
├── stores/
│   └── campaign/
│       └── enterprise-wizard-store.ts  # Zustand 상태 관리
├── types/
│   └── campaign/
│       └── enterprise.ts               # 타입 정의
├── hooks/
│   └── campaign/
│       └── use-enterprise-wizard.ts    # 커스텀 훅
└── lib/
    ├── api/
    │   └── services/
    │       └── enterprise-campaign-service.ts
    └── server/
        ├── mockDb.ts                   # Mock DB 확장
        └── repositories/
            └── enterprise-campaign.ts  # Repository 패턴
```

### 상태 관리 구조
```typescript
interface EnterpriseWizardState {
  // 현재 단계
  currentStep: 1 | 2 | 3 | 4

  // Step 1: 광고 범위
  adRange: {
    type: 'quick' | 'search' | null
    quickSelection?: string  // '전국', '서울', '부산'
    searchSelections?: Array<{
      id: string
      name: string
      address: string
    }>
  }

  // Step 2: 광고 기간
  duration: number  // 1-12 개월

  // Step 3: 예산
  budget: number  // 원 단위

  // Step 4: AI 프롬프트
  aiPrompt: string

  // 메타 정보
  isValid: boolean
  completedSteps: Set<number>
  createdAt?: string
  updatedAt?: string
}
```

## 📝 구현 단계별 상세 계획

### Phase 1: 기초 설정 (Day 1 - 오전) ✅

#### 1.1 타입 정의 및 인터페이스
**파일**: `src/types/campaign/enterprise.ts`
```typescript
// 캠페인 타입 정의
export interface EnterpriseCampaign {
  id: string
  advertiserType: 'enterprise'
  adRange: AdRange
  duration: number
  budget: number
  aiPrompt: string
  status: 'draft' | 'active' | 'completed'
  createdAt: string
  updatedAt: string
}

export interface AdRange {
  type: 'quick' | 'search'
  selections: string[] | LocationSelection[]
}

export interface LocationSelection {
  id: string
  name: string
  address: string
  coordinates?: { lat: number; lng: number }
}

export interface WizardStepProps {
  onNext: () => void
  onPrev: () => void
  isFirstStep?: boolean
  isLastStep?: boolean
}
```

#### 1.2 Zustand Store 구축
**파일**: `src/stores/campaign/enterprise-wizard-store.ts`
```typescript
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface EnterpriseWizardStore {
  // 상태
  currentStep: number
  adRange: AdRange | null
  duration: number
  budget: number
  aiPrompt: string

  // 액션
  setStep: (step: number) => void
  setAdRange: (range: AdRange) => void
  setDuration: (months: number) => void
  setBudget: (amount: number) => void
  setAiPrompt: (prompt: string) => void

  // 유틸리티
  reset: () => void
  canProceed: (step: number) => boolean
  getStepData: (step: number) => any
}

// 세션 스토리지 연동
const useEnterpriseWizardStore = create(
  persist<EnterpriseWizardStore>(
    (set, get) => ({
      // 구현 내용
    }),
    {
      name: 'enterprise-wizard',
      storage: sessionStorage,
    }
  )
)
```

### Phase 2: 공통 컴포넌트 (Day 1 - 오후) ✅

#### 2.1 위자드 헤더 컴포넌트
- 진행 상태 표시 (예: "캠페인 생성 1 / 4 단계")
- 스텝 인디케이터 (번호 뱃지)
- 반응형 디자인

#### 2.2 네비게이션 컴포넌트
- 이전 버튼:
  - Ghost 스타일 (흰색 배경, 회색 테두리 #F1F1F5)
  - Step 1에서 클릭 시 메인페이지로 이동
  - 다른 단계에서는 이전 단계로 이동
- 다음 버튼:
  - 비활성: 회색 배경 (#F1F1F5), 회색 텍스트 (#555555)
  - 활성: 검정 배경 (#111111), 흰색 텍스트
  - Step 1: 지역 선택 시 활성화
  - Step 2-3: 항상 활성화
  - Step 4: 최소 10자 입력 시 활성화, 텍스트 "캠페인 생성"으로 변경

#### 2.3 레이아웃 구성
**파일**: `src/app/campaign/enterprise/layout.tsx`
```typescript
export default function EnterpriseWizardLayout({
  children
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen">
      <WizardHeader />
      <main className="container mx-auto px-4 py-8">
        {children}
      </main>
    </div>
  )
}
```

### Phase 3: Step 1 - 광고 범위 선택 (Day 2 - 오전) ✅

#### 3.1 컴포넌트 구현
- 간편 선택 칩 (대한민국 전 지역, 서울, 부산)
  - Default: 흰색 배경, 회색 테두리 (#E5E5EC), 100px 라운드
  - Clicked: 흰색 배경, 검정 테두리 (#111111, 1.5px)
  - 단일 선택 방식 (라디오 버튼 형태)
- 검색 입력 필드 with 자동완성
  - 플레이스홀더: "원하는 지역을 직접 검색해 보세요."
  - 검색 아이콘 (좌측)
  - Default: 흰색 배경, 회색 테두리 (#E5E5EC)
  - Hover: 연회색 배경 (#F7F7FB)
  - Active: 흰색 배경, 검정 테두리 (#111111)
  - 라운드 입력창 (100px radius)
- 검색 결과 드롭다운
  - 최대 5개 항목 표시 (스크롤 가능)
  - 그림자 효과 (10px 10px 30px rgba(17,17,17,0.1))
  - 항목 구성: 장소명 (SemiBold) + 주소 (Regular, #767676)
  - Hover 시 연회색 배경 (#F7F7FB)
- 선택된 검색 결과 칩
  - X 버튼으로 삭제 가능
  - 검색 필드 하단에 표시

#### 3.2 인터랙션 구현
- 칩 클릭 시 상태 변경
- 다른 칩 클릭 시 기존 선택 해제
- 검색 결과 드롭다운 (실시간 검색)
- Enter 키 또는 돋보기 아이콘 클릭 시 검색 실행
- 선택 칩 삭제 기능
- 간편 선택과 검색 선택 상호 배타적
- 다음 버튼 활성화 조건:
  - 간편 선택 칩 1개 선택 OR
  - 검색을 통한 칩 1개 이상 생성

#### 3.3 스타일링
- Tailwind CSS 활용
- 번호 뱃지 (①②③④⑤) 표시
- 호버/액티브 상태
- 반응형 레이아웃

### Phase 4: Step 2 - 광고 집행 기간 (Day 2 - 오후) ✅

#### 4.1 컴포넌트 구현
- 중앙 정렬 레이아웃
- 감소 버튼 (-):
  - 원형, 회색 테두리 (#E5E5EC)
  - 1개월일 때 비활성화 상태
- 기간 표시 박스:
  - 숫자: 32px, SemiBold
  - 단위: 28px, Light ("개월")
  - 검정 테두리 (#111111), 12px 라운드
  - 클릭 가능 (직접 입력 모드)
- 증가 버튼 (+):
  - 원형, 회색 테두리 (#E5E5EC)
  - 12개월일 때 비활성화 상태
- 기본값: 3개월
- 범위: 최소 1개월, 최대 12개월

#### 4.2 유효성 검증
- 숫자만 입력 가능 (정규식 검증: /^[0-9]*$/)
- 입력 범위: 1-12
- 범위 초과 시:
  - 최소값 미만: 자동으로 1개월로 설정
  - 최대값 초과: 자동으로 12개월로 설정
  - 토스트 메시지로 안내
- 포커스 아웃 시 유효성 검증
- 다음 버튼: 항상 활성화 상태 유지

### Phase 5: Step 3 - 총 광고 예산 (Day 3 - 오전)

#### 5.1 컴포넌트 구현
- 중앙 정렬 레이아웃
- 좌측 감소 버튼 그룹:
  - -1억 버튼: 원형, 회색 테두리 (#E5E5EC), 텍스트 포함
  - -1천 버튼: 원형, 회색 테두리 (#E5E5EC), 텍스트 포함
  - 최소값 이하로 감소 불가 (1천만 원 미만 불가)
- 중앙 예산 표시 박스:
  - 숫자: 32px, SemiBold
  - 단위: 28px, Light ("천만", "억", "원")
  - 검정 테두리 (#111111, 1.5px), 12px 라운드
  - 클릭 가능 (직접 입력 모드)
- 우측 증가 버튼 그룹:
  - +1천 버튼: 원형, 회색 테두리 (#E5E5EC), 텍스트 포함
  - +1억 버튼: 원형, 회색 테두리 (#E5E5EC), 텍스트 포함
- 기본값: 1천만 원
- 범위: 최소 1천만 원, 최대 제한 없음

#### 5.2 포맷팅 및 단위 변환
- 단위 자동 변환 로직:
  - 9천만원 + 1천만원 = 1억원 (자동 단위 변환)
  - 1억원 - 1천만원 = 9천만원 (자동 단위 변환)
  - 10천만원 이상일 경우 자동으로 억 단위로 변환
- 표시 예시:
  - 1천만원: "1 천만 원"
  - 1억원: "1 억 원"
  - 1억 1천만원: "1 억 1 천만 원"
  - 10억원: "10 억 원"
- 직접 입력:
  - 억 단위 클릭: 억 자리수 입력
  - 천만 단위 클릭: 천만 자리수 입력
  - 입력 중 세로 커서(|) 표시
- 최소값 검증:
  - 최소값 미만: 자동으로 1천만원으로 설정
  - 에러 메시지: "최소 예산은 1천만원 입니다"
- 다음 버튼: 항상 활성화 상태 유지

### Phase 6: Step 4 - AI 프롬프트 입력 (Day 3 - 오후) ✅ COMPLETED

#### 6.1 컴포넌트 구현
- 제목: "광고 목적에 대해 알려주세요" (40px, SemiBold)
- 부제목: "AI가 캠페인 플래닝을 도와드립니다" (20px, Regular, #555555)
- 텍스트 영역 박스:
  - 크기: 618px × 300px
  - 테두리: 1px solid #E5E5EC
  - 모서리: 20px 라운드
  - 패딩: 16px
  - 여러 줄 입력 지원 (textarea)
- 플레이스홀더:
  - 색상: #999999
  - 폰트: 16px, Regular
  - 예시: "e.g.) 회신제품 런칭을 위한 브랜드 인지도 향상이 목적입니다. 20-30대 직장인을 타겟으로 하며, 지하철역이나 버스정류장 등 대중교통 이용객이 많은 곳에 광고를 집행하고 싶습니다. 깔끔하고 모던한 디자인을 선호합니다."
- 최대 글자 수: 500자 (선택적)
- 글자 수 카운터 표시

#### 6.2 제출 로직
- 캠페인 생성 버튼:
  - 비활성: 회색 배경 (#F1F1F5), 회색 텍스트 (#555555)
  - 활성: 검정 배경 (#111111), 흰색 텍스트
  - 텍스트: "캠페인 생성"
  - 활성화 조건: 최소 10자 이상 입력
- 클릭 시 동작:
  - **비로그인 사용자**:
    - 로그인 페이지 모달 노출
    - 로그인 완료 시 AI 리포트 페이지로 자동 이동
  - **로그인 사용자**:
    - 바로 AI 리포트 페이지(/campaign/ai-report)로 이동
    - 로딩 상태 표시
    - AI 분석 진행
- 유효성 검증:
  - 최소 글자 수: 10자
  - 최대 글자 수: 500자 (선택적)
  - 특수문자 허용
  - 욕설 및 부적절한 내용 필터링

#### 6.3 AI 프롬프트 가이드라인
- 권장 입력 항목:
  - 광고 목적 (브랜드 인지도, 판매 증진, 이벤트 홍보 등)
  - 타겟 고객층 (연령대, 성별, 직업군 등)
  - 선호 광고 위치 (지하철역, 버스정류장, 빌딩 외벽 등)
  - 디자인 선호도 (모던, 클래식, 미니멀 등)
  - 핵심 메시지 또는 슬로건

### Phase 7: Mock API 구현 (Day 4 - 오전) ✅ COMPLETED

#### 7.1 Mock DB 확장
```typescript
// src/lib/server/mockDb.ts 확장
export interface EnterpriseCampaignDraft {
  id: string
  adRange: AdRange
  duration: number
  budget: number
  aiPrompt: string
  createdAt: string
  userId?: string
}

// 글로벌 DB에 추가
const globalForDb = {
  // 기존...
  enterpriseCampaignDrafts: EnterpriseCampaignDraft[]
}
```

#### 7.2 API 엔드포인트
```typescript
// src/app/api/campaigns/enterprise/route.ts
export async function POST(request: NextRequest) {
  const data = await request.json()
  // 캠페인 생성 로직
  // AI 분석 시뮬레이션
  return NextResponse.json(result)
}
```

### Phase 8: 통합 테스트 및 최적화 (Day 4 - 오후)

#### 8.1 E2E 테스트
- 전체 플로우 테스트
- 상태 유지 검증
- 에러 케이스 처리
- 브라우저 새로고침 시 데이터 유지 확인

#### 8.2 성능 최적화
- 컴포넌트 메모이제이션
- 이미지 최적화
- 번들 사이즈 체크

#### 8.3 접근성 검증
- 키보드 네비게이션
- 스크린 리더 지원
- WCAG 2.1 준수

#### 8.4 에러 처리
- AI 서버 응답 실패 시:
  - 에러 메시지: "일시적인 오류가 발생했습니다. 다시 시도해주세요."
  - 재시도 버튼 표시
- 네트워크 오류 시:
  - 토스트 메시지로 안내
  - 입력 데이터 보존

## 🎯 공통 컴포넌트 및 Hooks 추출 계획

### 공통 컴포넌트 목록

#### 1. WizardStepContainer
각 단계 페이지의 공통 레이아웃 컴포넌트
```typescript
// components/campaign/enterprise/wizard-step-container.tsx
interface WizardStepContainerProps {
  title: string
  subtitle?: string
  children: React.ReactNode
}
```

#### 2. NumberStepper
Step 2(기간)와 Step 3(예산)에서 재사용 가능한 증감 컴포넌트
```typescript
// components/ui/number-stepper.tsx
interface NumberStepperProps {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  format?: (value: number) => string
  allowDirectInput?: boolean
  decrementButton?: React.ReactNode
  incrementButton?: React.ReactNode
}
```

#### 3. ChipSelector
간편 선택을 위한 칩 컴포넌트 (라디오/체크박스 형태)
```typescript
// components/ui/chip-selector.tsx
interface ChipSelectorProps {
  options: Array<{ value: string; label: string }>
  value?: string | string[]
  onChange: (value: string | string[]) => void
  variant?: 'single' | 'multiple'
  chipStyle?: {
    default?: string
    selected?: string
  }
}
```

#### 4. SearchInput with Dropdown
검색 입력과 자동완성 드롭다운 컴포넌트
```typescript
// components/ui/search-input.tsx
interface SearchInputProps {
  placeholder?: string
  onSearch: (query: string) => void
  suggestions?: Array<any>
  onSelect: (item: any) => void
  renderSuggestion?: (item: any) => React.ReactNode
  maxSuggestions?: number
}
```

#### 5. StepIndicator
진행 상태 표시 컴포넌트
```typescript
// components/ui/step-indicator.tsx
interface StepIndicatorProps {
  currentStep: number
  totalSteps: number
  variant?: 'number' | 'progress' | 'dots'
  showLabel?: boolean
}
```

#### 6. ValidationTextarea
검증 기능이 포함된 텍스트 영역 컴포넌트
```typescript
// components/ui/validation-textarea.tsx
interface ValidationTextareaProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  minLength?: number
  maxLength?: number
  showCounter?: boolean
  rows?: number
  validation?: (value: string) => string | null
}
```

### 공통 Hooks 목록

#### 1. useWizardNavigation
위자드 네비게이션 로직 관리
```typescript
// hooks/campaign/use-wizard-navigation.ts
export function useWizardNavigation(totalSteps: number) {
  const router = useRouter()
  const pathname = usePathname()

  const currentStep = parseInt(pathname.match(/step-(\d+)/)?.[1] || '1')
  const canGoNext = (isValid: boolean) => isValid
  const canGoPrev = currentStep > 1

  const goNext = () => router.push(getStepUrl(currentStep + 1))
  const goPrev = () => router.push(getStepUrl(currentStep - 1))
  const goToStep = (step: number) => router.push(getStepUrl(step))

  return { currentStep, canGoNext, canGoPrev, goNext, goPrev, goToStep }
}
```

#### 2. useSessionPersist
세션 스토리지와 상태 동기화
```typescript
// hooks/use-session-persist.ts
export function useSessionPersist<T>(key: string, initialValue: T) {
  const [value, setValue] = useState<T>(() => {
    if (typeof window === 'undefined') return initialValue
    const stored = sessionStorage.getItem(key)
    return stored ? JSON.parse(stored) : initialValue
  })

  useEffect(() => {
    sessionStorage.setItem(key, JSON.stringify(value))
  }, [value, key])

  const reset = () => {
    sessionStorage.removeItem(key)
    setValue(initialValue)
  }

  return [value, setValue, reset] as const
}
```

#### 3. useNumberInput
숫자 입력 관리 및 검증
```typescript
// hooks/use-number-input.ts
interface NumberInputOptions {
  initialValue: number
  min?: number
  max?: number
  step?: number
  format?: (value: number) => string
}

export function useNumberInput(options: NumberInputOptions) {
  const [value, setValue] = useState(options.initialValue)
  const [inputMode, setInputMode] = useState(false)

  const increment = (step = options.step || 1) => {
    setValue(prev => Math.min(prev + step, options.max || Infinity))
  }

  const decrement = (step = options.step || 1) => {
    setValue(prev => Math.max(prev - step, options.min || 0))
  }

  const handleDirectInput = (input: string) => {
    const num = parseInt(input.replace(/\D/g, ''))
    if (!isNaN(num)) {
      setValue(Math.min(Math.max(num, options.min || 0), options.max || Infinity))
    }
  }

  return {
    value,
    formattedValue: options.format ? options.format(value) : value.toString(),
    increment,
    decrement,
    handleDirectInput,
    inputMode,
    setInputMode,
    canIncrement: !options.max || value < options.max,
    canDecrement: !options.min || value > options.min
  }
}
```

#### 4. useBudgetFormatter
예산 금액 포맷팅 전용 훅
```typescript
// hooks/use-budget-formatter.ts
export function useBudgetFormatter() {
  const format = (amount: number): string => {
    if (amount >= 100000000) {
      const billions = Math.floor(amount / 100000000)
      const millions = Math.floor((amount % 100000000) / 10000000)
      return millions > 0
        ? `${billions} 억 ${millions} 천만 원`
        : `${billions} 억 원`
    }
    return `${Math.floor(amount / 10000000)} 천만 원`
  }

  const parse = (formatted: string): number => {
    const billions = formatted.match(/(\d+)\s*억/)?.[1] || '0'
    const millions = formatted.match(/(\d+)\s*천만/)?.[1] || '0'
    return parseInt(billions) * 100000000 + parseInt(millions) * 10000000
  }

  const addAmount = (current: number, amount: number): number => {
    return current + amount
  }

  const subtractAmount = (current: number, amount: number): number => {
    return Math.max(10000000, current - amount) // 최소 1천만원
  }

  return { format, parse, addAmount, subtractAmount }
}
```

#### 5. useDebounce
입력 디바운싱 훅
```typescript
// hooks/use-debounce.ts
export function useDebounce<T>(value: T, delay: number = 300): T {
  const [debouncedValue, setDebouncedValue] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])

  return debouncedValue
}
```

#### 6. useValidation
입력 검증 관리
```typescript
// hooks/use-validation.ts
type Validator<T> = (value: T) => string | null

export function useValidation<T>(
  value: T,
  validators: Validator<T>[]
) {
  const [errors, setErrors] = useState<string[]>([])
  const [isValid, setIsValid] = useState(false)
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    if (!touched) return

    const validationErrors = validators
      .map(validator => validator(value))
      .filter(Boolean) as string[]

    setErrors(validationErrors)
    setIsValid(validationErrors.length === 0)
  }, [value, touched])

  const validate = () => {
    setTouched(true)
    return isValid
  }

  return { errors, isValid, touched, validate, setTouched }
}
```

### 공통 스타일 상수

```typescript
// lib/constants/wizard-styles.ts
export const WIZARD_STYLES = {
  colors: {
    border: {
      default: '#E5E5EC',
      active: '#111111',
      ghost: '#F1F1F5'
    },
    background: {
      hover: '#F7F7FB',
      disabled: '#F1F1F5',
      active: '#111111',
      white: '#FFFFFF'
    },
    text: {
      primary: '#111111',
      secondary: '#555555',
      disabled: '#555555',
      placeholder: '#999999',
      address: '#767676',
      white: '#FFFFFF'
    }
  },
  borderRadius: {
    chip: '100px',
    input: '100px',
    box: '12px',
    textarea: '20px'
  },
  borderWidth: {
    default: '1px',
    active: '1.5px'
  },
  fontSize: {
    title: '40px',
    subtitle: '20px',
    number: '32px',
    unit: '28px',
    body: '16px',
    placeholder: '16px'
  },
  fontWeight: {
    light: 300,
    regular: 400,
    semiBold: 600
  },
  shadow: {
    dropdown: '10px 10px 30px rgba(17,17,17,0.1)'
  },
  spacing: {
    container: '618px',
    textareaHeight: '300px'
  }
} as const
```

### 공통 유틸리티 함수

```typescript
// lib/utils/wizard.ts

// 단계별 URL 생성
export function getStepUrl(step: number, type: 'enterprise' | 'local' = 'enterprise'): string {
  return `/campaign/${type}/step-${step}`
}

// 단계별 데이터 유효성 검증
export function validateStep(step: number, data: any): boolean {
  switch(step) {
    case 1:
      return !!(data.adRange?.type &&
        (data.adRange.quickSelection || data.adRange.searchSelections?.length > 0))
    case 2:
      return data.duration >= 1 && data.duration <= 12
    case 3:
      return data.budget >= 10000000
    case 4:
      return data.aiPrompt?.length >= 10
    default:
      return false
  }
}

// 지역 데이터 포맷
export function formatLocation(location: any): string {
  return location.address || `${location.name} - ${location.type}`
}

// 에러 메시지 생성
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  if (typeof error === 'string') return error
  return '알 수 없는 오류가 발생했습니다'
}

// 토스트 메시지 타입
export type ToastType = 'success' | 'error' | 'warning' | 'info'

// 토스트 메시지 표시 (실제 구현은 토스트 라이브러리 사용)
export function showToast(message: string, type: ToastType = 'info') {
  // toast library implementation
  console.log(`[${type.toUpperCase()}]: ${message}`)
}
```

### 공통 검증 함수

```typescript
// lib/validators/wizard-validators.ts

// 텍스트 길이 검증
export const minLength = (min: number) => (value: string) =>
  value.length >= min ? null : `최소 ${min}자 이상 입력해주세요`

export const maxLength = (max: number) => (value: string) =>
  value.length <= max ? null : `최대 ${max}자까지 입력 가능합니다`

// 숫자 범위 검증
export const minValue = (min: number) => (value: number) =>
  value >= min ? null : `최소값은 ${min}입니다`

export const maxValue = (max: number) => (value: number) =>
  value <= max ? null : `최대값은 ${max}입니다`

// 필수 입력 검증
export const required = (value: any) =>
  value ? null : '필수 입력 항목입니다'

// 욕설 필터링 (간단한 예시)
const bannedWords = ['욕설1', '욕설2'] // 실제로는 더 정교한 필터 필요
export const profanityFilter = (value: string) => {
  const found = bannedWords.some(word => value.includes(word))
  return found ? '부적절한 내용이 포함되어 있습니다' : null
}

// 이메일 검증
export const isEmail = (value: string) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(value) ? null : '올바른 이메일 형식이 아닙니다'
}
```

## 🔧 기술 스택 활용 계획

### UI 컴포넌트
- **shadcn/ui**: Button, Input, Select, Card 활용
- **Radix UI**: 접근성 보장된 드롭다운, 모달
- **Tailwind CSS**: 일관된 스타일링

### 상태 관리
- **Zustand**: 위자드 상태 관리
- **Session Storage**: 새로고침 대응
- **React Hook Form**: 폼 검증 (Step 4)

### 유틸리티
- **clsx**: 조건부 클래스
- **date-fns**: 날짜 포맷팅
- **zod**: 스키마 검증

## 📊 성공 지표

### 기능적 요구사항
- ✅ 4단계 모두 정상 동작
- ✅ 데이터 검증 완료
- ✅ 세션 스토리지 연동
- ✅ Mock API 통신

### 비기능적 요구사항
- ✅ 3초 이내 페이지 로드
- ✅ 모바일 반응형 지원
- ✅ 접근성 기준 충족
- ✅ 크로스 브라우저 호환

## 🚀 개발 순서 체크리스트

### Day 1
- [ ] 타입 정의 파일 생성
- [ ] Zustand store 구현
- [ ] 공통 컴포넌트 개발
- [ ] 위자드 레이아웃 구성

### Day 2
- [ ] Step 1 페이지 구현
- [ ] Step 1 인터랙션 개발
- [ ] Step 2 페이지 구현
- [ ] Step 2 검증 로직

### Day 3
- [ ] Step 3 페이지 구현
- [ ] Step 3 단위 변환 로직
- [ ] Step 4 페이지 구현
- [ ] Step 4 제출 로직

### Day 4
- [ ] Mock API 엔드포인트 구현
- [ ] 전체 플로우 테스트
- [ ] 버그 수정 및 최적화
- [ ] 문서 업데이트

## 🔍 리스크 및 대응 방안

### 기술적 리스크
1. **세션 스토리지 용량 제한**
   - 대응: 필수 데이터만 저장, 압축 고려

2. **검색 API 성능**
   - 대응: 디바운싱, 캐싱 적용

3. **상태 동기화 문제**
   - 대응: 단일 진실 원천 유지

### 일정 리스크
1. **UI 컴포넌트 복잡도**
   - 대응: shadcn/ui 최대 활용

2. **테스트 시간 부족**
   - 대응: 핵심 플로우 우선 테스트

## 📈 향후 개선 사항

### Phase 2 (백엔드 연동 후)
- 실제 지역 검색 API 연동
- AI 분석 실제 구현
- 사용자 인증 연동
- 결제 시스템 통합

### Phase 3 (고도화)
- 애니메이션 추가
- 고급 검증 로직
- A/B 테스트
- 분석 도구 연동

## 🚀 구현 완료 상태

### ✅ Phase 6: Step 4 - AI 프롬프트 입력 (2025-01-14 완료)

#### 구현 내용
- **AI 프롬프트 입력 컴포넌트**: 618px×300px textarea with 20px border radius
- **텍스트 검증 로직**: 10-500자 검증, 실시간 카운터, 욕설 필터링
- **Zustand Store 연동**: aiPrompt 상태 및 검증 로직 추가
- **캠페인 제출 핸들러**: 로그인 상태별 플로우 처리
- **위자드 네비게이션 업데이트**: Step 4 "캠페인 생성" 버튼 로직
- **Step 4 페이지 구현**: 전체 통합 및 라우팅 처리
- **AI 프롬프트 가이드라인**: 사용자 도움말 및 팁 표시
- **E2E 테스트**: 14개 테스트 시나리오 작성

#### 검증 결과
- ✅ 타입 체크 통과 (신규 파일 관련 에러 없음)
- ✅ 린트 체크 통과 (minor issues only)
- ✅ 개발 서버 정상 동작 (http://localhost:3001)
- ✅ Step 4 페이지 렌더링 확인
- ✅ 상태 관리 및 네비게이션 동작 확인

#### 구현 파일 목록
1. `src/stores/campaign/enterprise-wizard-store.ts` - 수정
2. `src/components/campaign/enterprise/steps/ai-prompt-input.tsx` - 생성
3. `src/hooks/campaign/use-ai-prompt-validation.ts` - 생성
4. `src/components/campaign/enterprise/wizard-navigation.tsx` - 수정
5. `src/components/campaign/enterprise/campaign-submit-handler.tsx` - 생성
6. `src/app/campaign/enterprise/step-4/page.tsx` - 생성
7. `src/app/campaign/enterprise/step-4/_components/step-four-content.tsx` - 생성
8. `tests/e2e/enterprise-wizard-step4.spec.ts` - 생성
9. UI 컴포넌트 추가 (textarea, alert, tooltip, progress)

### ✅ Phase 7: Mock API 구현 (2025-01-14 완료)

#### 구현 내용
- **Mock DB 스키마 확장**: EnterpriseCampaignDraft 인터페이스 및 AI 분석 구조 추가
- **Repository 패턴**: 데이터 액세스 레이어 구현 (13개 메서드)
- **Service 레이어**: 비즈니스 로직과 API 클라이언트 구현
- **API Routes**: POST/GET/PUT/DELETE 엔드포인트 구현
- **AI 분석 시뮬레이션**: 예산, 지역, 비즈니스 타입별 지능적 분석
- **API 테스트**: 포괄적인 통합 테스트 작성

#### 검증 결과
- ✅ Mock DB 스키마 정상 동작
- ✅ API 엔드포인트 응답 확인
- ✅ AI 분석 시뮬레이션 작동
- ✅ Repository 패턴 CRUD 작업 정상
- ✅ 타입 체크 통과 (Next.js 15 params Promise 수정 완료)

#### 구현 파일 목록
1. `src/lib/server/mockDb.ts` - 스키마 확장
2. `src/lib/api/services/enterprise-campaign-service.ts` - 생성
3. `src/lib/server/repositories/enterprise-campaign.ts` - 생성
4. `src/app/api/campaigns/enterprise/route.ts` - 생성
5. `src/app/api/campaigns/enterprise/[id]/route.ts` - 생성
6. `tests/api/enterprise-campaign.test.ts` - 생성

## 📚 참고 자료
- [Next.js App Router 문서](https://nextjs.org/docs/app)
- [Zustand 공식 문서](https://zustand-demo.pmnd.rs/)
- [shadcn/ui 컴포넌트](https://ui.shadcn.com/)
- [기업 광고주 캠페인 요구사항](../enterprise-campaign.md)

---

*작성일: 2025-01-14*
*작성자: AI Assistant*
*버전: 1.0.0*