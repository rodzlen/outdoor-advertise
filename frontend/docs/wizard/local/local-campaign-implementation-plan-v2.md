# 로컬 광고주 캠페인 생성 위자드 구현 계획서 v2.0

## 📋 개요

### 목적
로컬 광고주를 위한 3단계 캠페인 생성 위자드를 구현합니다. 지역 기반 소규모 비즈니스가 효과적인 옥외광고 캠페인을 쉽게 생성할 수 있도록 지원합니다.

### 주요 기능
- **Step 1**: 광고할 주소 검색 및 선택
- **Step 2**: 월 광고 예산 설정
- **Step 3**: AI 프롬프트 기반 광고 목적 입력
- 로그인 상태에 따른 조건부 처리
- 세션 스토리지를 통한 데이터 유지

### 기술 스택
- Next.js 15 App Router (Server Components 우선)
- TypeScript 5 (strict mode)
- Tailwind CSS 4
- Zustand 5 (전역 상태 관리)
- React Hook Form 7 + Zod (폼 관리 및 검증)
- shadcn/ui (UI 컴포넌트)

## 🏗️ 아키텍처 설계

### 라우팅 구조 (URL 패턴 수정)
```
src/app/
├── campaign/                              # 캠페인 관련 라우트
│   └── local/                             # 로컬 광고주 전용
│       ├── step-1/
│       │   └── page.tsx                   # Step 1: 주소 입력
│       ├── step-2/
│       │   └── page.tsx                   # Step 2: 예산 설정
│       ├── step-3/
│       │   └── page.tsx                   # Step 3: AI 프롬프트
│       └── _components/                   # 공통 컴포넌트
│           ├── wizard-header.tsx          # 진행 상태 헤더
│           ├── wizard-navigation.tsx      # 이전/다음 버튼
│           ├── address-search.tsx         # 주소 검색
│           ├── budget-selector.tsx        # 예산 선택
│           └── prompt-input.tsx           # 프롬프트 입력
```

### 상태 관리 구조 (개선)
```typescript
// src/stores/local-campaign-store.ts
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface Address {
  fullText: string
  placeName?: string      // 장소명 추가
  roadAddress?: string    // 도로명 주소
  latitude?: number
  longitude?: number
  region?: string
}

interface LocalCampaignStore {
  // Step 1: 주소 정보
  address: Address | null

  // Step 2: 예산 정보
  monthlyBudget: number // 원 단위, 기본값: 1000000

  // Step 3: AI 프롬프트
  aiPrompt: string

  // 현재 단계
  currentStep: 1 | 2 | 3

  // Actions
  setAddress: (address: Address | null) => void
  setBudget: (budget: number) => void
  setPrompt: (prompt: string) => void
  setCurrentStep: (step: 1 | 2 | 3) => void
  resetWizard: () => void

  // Validation
  isStep1Valid: () => boolean
  isStep2Valid: () => boolean
  isStep3Valid: () => boolean
  canProceedToNext: (step: 1 | 2 | 3) => boolean
}
```

## 📝 구현 상세

### Step 1: 광고 주소 입력 페이지

#### 페이지 구성 요소
```typescript
// campaign/local/step-1/page.tsx
export default function LocalCampaignStep1() {
  return (
    <div className="min-h-screen bg-white">
      {/* 헤더 */}
      <WizardHeader currentStep={1} totalSteps={3} />

      {/* 메인 콘텐츠 */}
      <main className="container mx-auto px-4 py-12">
        <h1 className="text-[40px] font-semibold text-center mb-12">
          광고할 주소를 알려주세요
        </h1>

        <div className="max-w-[618px] mx-auto">
          <label className="block text-[16px] font-semibold mb-4">
            원하는 지역을 입력해 주세요.
          </label>

          <AddressSearch
            value={address}
            onChange={handleAddressChange}
          />

          {/* 선택된 주소 칩 표시 */}
          {address && (
            <SelectedAddressChip
              address={address}
              onRemove={handleRemoveAddress}
            />
          )}
        </div>
      </main>

      {/* 네비게이션 */}
      <WizardNavigation
        onPrevious={() => router.push('/')}
        onNext={() => router.push('/campaign/local/step-2')}
        isNextDisabled={!address}
      />
    </div>
  )
}
```

#### 주소 검색 컴포넌트 상세
```typescript
// _components/address-search.tsx
interface AddressSearchProps {
  value: Address | null
  onChange: (address: Address) => void
}

export function AddressSearch({ value, onChange }: AddressSearchProps) {
  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [results, setResults] = useState<Address[]>([])

  // Debounced 검색
  const debouncedSearch = useMemo(
    () => debounce(async (searchQuery: string) => {
      const response = await fetch(`/api/address/search?query=${searchQuery}`)
      const data = await response.json()
      setResults(data.results)
    }, 300),
    []
  )

  return (
    <div className="relative">
      {/* 검색 입력 필드 */}
      <div className={cn(
        "flex items-center h-[56px] px-6 rounded-[100px] border transition-all",
        "bg-white",
        isOpen ? "border-[#111111]" : "border-[#E5E5EC]",
        "hover:bg-[#F7F7FB]"
      )}>
        <Search className={cn(
          "w-5 h-5 mr-3",
          isOpen ? "text-[#111111]" : "text-gray-400"
        )} />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            debouncedSearch(e.target.value)
          }}
          onFocus={() => setIsOpen(true)}
          placeholder="원하는 지역을 직접 검색해 보세요."
          className="flex-1 outline-none bg-transparent"
        />
      </div>

      {/* 검색 결과 드롭다운 */}
      {isOpen && results.length > 0 && (
        <div className="absolute top-full mt-2 w-full bg-white rounded-lg shadow-[10px_10px_30px_rgba(17,17,17,0.1)] max-h-[300px] overflow-y-auto">
          {results.slice(0, 5).map((result, index) => (
            <button
              key={index}
              onClick={() => {
                onChange(result)
                setQuery(result.placeName || result.fullText)
                setIsOpen(false)
              }}
              className="w-full px-4 py-3 text-left hover:bg-[#F7F7FB] transition-colors"
            >
              <div className="text-[14px] font-semibold text-[#111111]">
                {result.placeName}
              </div>
              <div className="text-[14px] text-[#767676]">
                {result.roadAddress}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
```

### Step 2: 월 광고 예산 입력 페이지

#### 예산 선택 컴포넌트 개선
```typescript
// _components/budget-selector.tsx
interface BudgetSelectorProps {
  value: number
  onChange: (budget: number) => void
}

export function BudgetSelector({ value, onChange }: BudgetSelectorProps) {
  const [isDirectInput, setIsDirectInput] = useState(false)
  const [inputValue, setInputValue] = useState(formatNumber(value))

  // 버튼 비활성화 조건
  const canDecrease1M = value > 1000000
  const canDecrease10M = value >= 10000000

  // 단위 변환 함수
  const formatDisplay = (amount: number): { value: string; unit: string } => {
    if (amount >= 100000000) {
      const 억 = Math.floor(amount / 100000000)
      const 천만 = Math.floor((amount % 100000000) / 10000000)
      if (천만 > 0) {
        return { value: `${억}억 ${천만}천`, unit: '만 원' }
      }
      return { value: `${억}`, unit: '억 원' }
    }
    if (amount >= 10000000) {
      const 천만 = amount / 10000000
      return { value: `${천만}천`, unit: '만 원' }
    }
    const 백만 = amount / 1000000
    return { value: `${백만}`, unit: '백만 원' }
  }

  const { value: displayValue, unit: displayUnit } = formatDisplay(value)

  return (
    <div className="flex items-center justify-center gap-6">
      {/* 감소 버튼 그룹 */}
      <div className="flex gap-2">
        <button
          onClick={() => onChange(Math.max(1000000, value - 10000000))}
          disabled={!canDecrease10M}
          className={cn(
            "w-20 h-20 rounded-full border flex flex-col items-center justify-center",
            canDecrease10M
              ? "border-[#E5E5EC] hover:bg-[#F7F7FB]"
              : "border-gray-200 opacity-50 cursor-not-allowed"
          )}
        >
          <Minus className="w-4 h-4" />
          <span className="text-xs mt-1">1천</span>
        </button>

        <button
          onClick={() => onChange(Math.max(1000000, value - 1000000))}
          disabled={!canDecrease1M}
          className={cn(
            "w-20 h-20 rounded-full border flex flex-col items-center justify-center",
            canDecrease1M
              ? "border-[#E5E5EC] hover:bg-[#F7F7FB]"
              : "border-gray-200 opacity-50 cursor-not-allowed"
          )}
        >
          <Minus className="w-4 h-4" />
          <span className="text-xs mt-1">1백</span>
        </button>
      </div>

      {/* 중앙 예산 표시 */}
      <button
        onClick={() => setIsDirectInput(true)}
        className="px-8 py-4 border-[1.5px] border-[#111111] rounded-[12px] min-w-[200px]"
      >
        {isDirectInput ? (
          <input
            type="text"
            value={inputValue}
            onChange={handleDirectInput}
            onBlur={handleInputBlur}
            autoFocus
            className="text-[32px] font-semibold text-center outline-none"
          />
        ) : (
          <>
            <span className="text-[32px] font-semibold">{displayValue}</span>
            <span className="text-[28px] font-light ml-2">{displayUnit}</span>
          </>
        )}
      </button>

      {/* 증가 버튼 그룹 */}
      <div className="flex gap-2">
        <button
          onClick={() => onChange(value + 1000000)}
          className="w-20 h-20 rounded-full border border-[#E5E5EC] hover:bg-[#F7F7FB] flex flex-col items-center justify-center"
        >
          <Plus className="w-4 h-4" />
          <span className="text-xs mt-1">1백</span>
        </button>

        <button
          onClick={() => onChange(value + 10000000)}
          className="w-20 h-20 rounded-full border border-[#E5E5EC] hover:bg-[#F7F7FB] flex flex-col items-center justify-center"
        >
          <Plus className="w-4 h-4" />
          <span className="text-xs mt-1">1천</span>
        </button>
      </div>
    </div>
  )
}
```

### Step 3: AI 프롬프트 입력 페이지

#### 프롬프트 입력 컴포넌트 개선
```typescript
// _components/prompt-input.tsx
interface PromptInputProps {
  value: string
  onChange: (prompt: string) => void
  maxLength?: number
}

export function PromptInput({
  value,
  onChange,
  maxLength = 500
}: PromptInputProps) {
  const [isFocused, setIsFocused] = useState(false)
  const charCount = value.length

  const placeholder = `e.g.) 회신제품 런칭을 위한 브랜드 인지도 향상이 목적입니다. 20-30대 직장인을 타겟으로 하며, 지하철역이나 버스정류장 등 대중교통 이용객이 많은 곳에 광고를 집행하고 싶습니다. 깔끔하고 모던한 디자인을 선호합니다.`

  return (
    <div className="relative">
      <textarea
        value={value}
        onChange={(e) => {
          if (e.target.value.length <= maxLength) {
            onChange(e.target.value)
          }
        }}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        placeholder={placeholder}
        className={cn(
          "w-full h-[300px] px-4 py-4 rounded-[20px] border resize-none transition-all",
          "text-[16px] leading-[1.5] placeholder:text-[#999999]",
          isFocused
            ? "border-[#111111] outline-none"
            : "border-[#E5E5EC]"
        )}
      />

      {/* 글자 수 카운터 */}
      <div className="absolute bottom-4 right-4 text-[12px] text-[#999999]">
        {charCount} / {maxLength}
      </div>

      {/* 프롬프트 가이드 */}
      {value.length === 0 && !isFocused && (
        <div className="mt-4 p-4 bg-[#F7F7FB] rounded-lg">
          <h4 className="text-[14px] font-semibold mb-2">
            💡 이런 정보를 입력해주세요
          </h4>
          <ul className="text-[12px] text-[#555555] space-y-1">
            <li>• 비즈니스 소개 (업종, 특징, 강점)</li>
            <li>• 광고 목적 (신규 고객 유치, 단골 확보, 이벤트 홍보)</li>
            <li>• 타겟 고객층 (연령대, 직업군, 생활 패턴)</li>
            <li>• 선호 광고 위치 (매장 근처, 지하철역, 주요 거리)</li>
            <li>• 핵심 메시지 또는 프로모션 내용</li>
          </ul>
        </div>
      )}
    </div>
  )
}
```

## 🔧 공통 컴포넌트 상세

### WizardHeader (개선)
```typescript
interface WizardHeaderProps {
  currentStep: 1 | 2 | 3
  totalSteps: 3
}

export function WizardHeader({ currentStep, totalSteps }: WizardHeaderProps) {
  return (
    <header className="w-full bg-white border-b border-[#E5E5EC]">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          {/* 로고 */}
          <Link href="/" className="text-xl font-bold">
            Adrover
          </Link>

          {/* 진행 상태 */}
          <div className="flex items-center gap-2">
            <span className="text-[14px] text-[#555555]">
              캠페인 생성
            </span>
            <span className="text-[14px] font-semibold">
              {currentStep} / {totalSteps} 단계
            </span>
          </div>

          {/* 진행률 바 */}
          <div className="absolute bottom-0 left-0 w-full h-1 bg-[#F1F1F5]">
            <div
              className="h-full bg-[#111111] transition-all duration-300"
              style={{ width: `${(currentStep / totalSteps) * 100}%` }}
            />
          </div>
        </div>
      </div>
    </header>
  )
}
```

### WizardNavigation (개선)
```typescript
interface WizardNavigationProps {
  onPrevious: () => void
  onNext: () => void
  previousLabel?: string
  nextLabel?: string
  isNextDisabled?: boolean
  isLoading?: boolean
  currentStep?: 1 | 2 | 3
}

export function WizardNavigation({
  onPrevious,
  onNext,
  previousLabel = "이전",
  nextLabel = "다음",
  isNextDisabled = false,
  isLoading = false,
  currentStep
}: WizardNavigationProps) {
  // Step 3에서는 "캠페인 생성" 버튼으로 변경
  const finalLabel = currentStep === 3 ? "캠페인 생성" : nextLabel

  return (
    <div className="fixed bottom-0 left-0 w-full bg-white border-t border-[#E5E5EC]">
      <div className="container mx-auto px-4 py-6">
        <div className="flex justify-between items-center">
          <button
            onClick={onPrevious}
            className="px-6 py-3 rounded-[100px] bg-white border border-[#F1F1F5] text-[14px] hover:bg-[#F7F7FB] transition-colors"
          >
            {previousLabel}
          </button>

          <button
            onClick={onNext}
            disabled={isNextDisabled || isLoading}
            className={cn(
              "px-6 py-3 rounded-[100px] text-[14px] font-semibold transition-all",
              "tracking-[-0.35px]",
              isNextDisabled || isLoading
                ? "bg-[#F1F1F5] text-[#555555] cursor-not-allowed"
                : "bg-[#111111] text-white hover:bg-black"
            )}
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              finalLabel
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
```

## 📊 Mock API 구현

### 주소 검색 API
```typescript
// app/api/address/search/route.ts
import { NextRequest, NextResponse } from 'next/server'

// Mock 주소 데이터
const mockAddresses = [
  {
    placeName: "강남역 2번 출구",
    roadAddress: "서울특별시 강남구 강남대로 396",
    fullText: "강남역 2번 출구 서울특별시 강남구 강남대로 396",
    latitude: 37.4979,
    longitude: 127.0276,
    region: "강남구"
  },
  // ... 더 많은 mock 데이터
]

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const query = searchParams.get('query')

  if (!query) {
    return NextResponse.json({ results: [] })
  }

  // 검색어로 필터링
  const results = mockAddresses.filter(addr =>
    addr.fullText.toLowerCase().includes(query.toLowerCase()) ||
    addr.placeName.toLowerCase().includes(query.toLowerCase())
  )

  // 검색 지연 시뮬레이션
  await new Promise(resolve => setTimeout(resolve, 200))

  return NextResponse.json({
    results: results.slice(0, 5)
  })
}
```

### 캠페인 생성 API
```typescript
// app/api/campaigns/local/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { mockDb } from '@/lib/server/mockDb'

export async function POST(request: NextRequest) {
  const body = await request.json()

  const { address, monthlyBudget, aiPrompt, userId } = body

  // 유효성 검증
  if (!address || !monthlyBudget || !aiPrompt) {
    return NextResponse.json(
      { error: '필수 항목이 누락되었습니다.' },
      { status: 400 }
    )
  }

  // 캠페인 생성
  const campaign = {
    id: generateId(),
    type: 'local',
    address,
    monthlyBudget,
    aiPrompt,
    userId: userId || 'anonymous',
    status: 'processing',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }

  // Mock DB에 저장
  mockDb.campaigns.push(campaign)

  // AI 처리 시뮬레이션 (2초 지연)
  setTimeout(() => {
    campaign.status = 'completed'
    campaign.aiReport = generateAIReport(campaign)
  }, 2000)

  return NextResponse.json({
    success: true,
    campaignId: campaign.id
  })
}
```

## 🧪 테스트 전략

### 단위 테스트 케이스
```typescript
// tests/unit/components/address-search.test.tsx
describe('AddressSearch Component', () => {
  it('should show search results on input', async () => {
    render(<AddressSearch value={null} onChange={jest.fn()} />)

    const input = screen.getByPlaceholderText(/원하는 지역/)
    await userEvent.type(input, '강남')

    await waitFor(() => {
      expect(screen.getByText('강남역 2번 출구')).toBeInTheDocument()
    })
  })

  it('should call onChange when result is selected', async () => {
    const onChange = jest.fn()
    render(<AddressSearch value={null} onChange={onChange} />)

    // 검색 및 선택
    const input = screen.getByPlaceholderText(/원하는 지역/)
    await userEvent.type(input, '강남')

    const result = await screen.findByText('강남역 2번 출구')
    await userEvent.click(result)

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        placeName: '강남역 2번 출구'
      })
    )
  })
})
```

### E2E 테스트 시나리오
```typescript
// tests/e2e/local-campaign-flow.spec.ts
test.describe('로컬 광고주 캠페인 생성 전체 플로우', () => {
  test('비로그인 사용자 플로우', async ({ page }) => {
    // 홈페이지에서 시작
    await page.goto('/')
    await page.click('text=로컬 광고주')

    // Step 1: 주소 검색
    await expect(page).toHaveURL('/campaign/local/step-1')
    await page.fill('[placeholder*="원하는 지역"]', '강남역')
    await page.click('text=강남역 2번 출구')
    await page.click('text=다음')

    // Step 2: 예산 설정
    await expect(page).toHaveURL('/campaign/local/step-2')
    await page.click('[aria-label="예산 1천만원 증가"]')
    await page.click('text=다음')

    // Step 3: AI 프롬프트
    await expect(page).toHaveURL('/campaign/local/step-3')
    await page.fill('textarea', '카페 홍보를 위한 광고입니다...')
    await page.click('text=캠페인 생성')

    // 로그인 모달 확인
    await expect(page.locator('text=로그인이 필요합니다')).toBeVisible()
  })

  test('로그인 사용자 플로우', async ({ page }) => {
    // 로그인 상태 설정
    await page.context().addCookies([
      { name: 'auth-token', value: 'test-token', domain: 'localhost' }
    ])

    // ... 위와 동일한 플로우 ...

    // AI 리포트 페이지로 이동
    await expect(page).toHaveURL('/campaign/ai-report')
  })
})
```

## 📅 상세 구현 일정

### Phase 1: 프로젝트 셋업 및 기초 구현 (Day 1)
- [x] 프로젝트 구조 설정
- [ ] 라우팅 구조 구현 (/campaign/local/step-{n})
- [ ] Zustand 스토어 설정 (persist 미들웨어 포함)
- [ ] 기본 레이아웃 컴포넌트 구현
- [ ] Tailwind CSS 커스텀 설정

### Phase 2: Step 1 - 주소 검색 구현 (Day 2)
- [ ] Mock 주소 데이터베이스 구축
- [ ] 주소 검색 API Route Handler 구현
- [ ] AddressSearch 컴포넌트 개발
- [ ] 검색 결과 드롭다운 UI 구현
- [ ] 선택된 주소 칩 컴포넌트 구현
- [ ] Debounce 및 로딩 상태 처리

### Phase 3: Step 2 - 예산 설정 구현 (Day 3)
- [ ] BudgetSelector 컴포넌트 개발
- [ ] 증감 버튼 로직 구현
- [ ] 직접 입력 모드 구현
- [ ] 단위 변환 함수 구현 및 테스트
- [ ] 최소값 검증 로직
- [ ] 애니메이션 효과 추가

### Phase 4: Step 3 - AI 프롬프트 구현 (Day 4)
- [ ] PromptInput 컴포넌트 개발
- [ ] 글자 수 카운터 구현
- [ ] 프롬프트 가이드 UI
- [ ] 로그인 체크 로직 구현
- [ ] 로그인 모달 컴포넌트
- [ ] 캠페인 생성 API 연동

### Phase 5: 통합 테스트 및 최적화 (Day 5)
- [ ] 전체 플로우 E2E 테스트
- [ ] 세션 스토리지 연동 테스트
- [ ] 성능 최적화 (번들 사이즈, 로딩 속도)
- [ ] 접근성 검증 (WCAG 2.1 AA)
- [ ] 반응형 디자인 검증
- [ ] 에러 핸들링 및 폴백 UI

## ✅ 개선된 체크리스트

### 기능 요구사항
- [ ] URL 패턴 준수 (/campaign/local/step-{n})
- [ ] 3단계 위자드 선형 플로우
- [ ] 주소 검색 드롭다운 (최대 5개 표시)
- [ ] 선택된 주소 칩 표시 (단일 선택)
- [ ] 예산 버튼 조작 (-1천, -1백, +1백, +1천)
- [ ] 예산 직접 입력 모드
- [ ] AI 프롬프트 500자 제한
- [ ] 비로그인 사용자 로그인 모달
- [ ] 세션 스토리지 데이터 유지

### UI/UX 요구사항
- [ ] 정확한 색상 코드 사용 (#111111, #F1F1F5, #E5E5EC, #F7F7FB)
- [ ] 폰트 크기 및 weight 준수 (40px, 32px, 28px, 16px, 14px)
- [ ] 100px radius 검색 입력창
- [ ] 드롭다운 그림자 효과
- [ ] 호버 상태 전환 효과
- [ ] 진행률 표시 바
- [ ] 버튼 비활성화 상태 스타일

### 기술 요구사항
- [ ] Server Components 우선 사용
- [ ] TypeScript strict mode
- [ ] Zod 스키마 검증
- [ ] React Hook Form 통합
- [ ] 에러 바운더리 구현
- [ ] 로딩 및 에러 상태 처리
- [ ] SEO 메타 태그

### 성능 요구사항
- [ ] 검색 Debounce 300ms
- [ ] 이미지 최적화 (next/image)
- [ ] 코드 스플리팅
- [ ] 번들 사이즈 < 200KB (per page)
- [ ] FCP < 1.5s
- [ ] TTI < 3s

## 🔍 추가 고려사항

### 접근성
- ARIA 레이블 추가
- 키보드 네비게이션 지원
- 스크린 리더 호환성
- 포커스 관리

### 보안
- XSS 방지 (입력 값 sanitization)
- CSRF 토큰 (캠페인 생성 시)
- Rate limiting (API 호출)

### 분석
- 각 단계 이탈률 추적
- 평균 완료 시간 측정
- 에러 발생 지점 모니터링

## 🔗 참고 자료

- [로컬 광고주 캠페인 요구사항](./local-campaign-needs.md)
- [PRD 문서](/PRD.md)
- [프로젝트 아키텍처](/PLANNING.md)
- [Mock API 전략](/MOCK-API-STRATEGY.md)
- [UI 디자인 가이드](./step-1/image/)

---

*이 문서는 로컬 광고주 캠페인 생성 위자드 구현을 위한 상세 계획서 v2.0입니다.*
*요구사항 문서와 UI 이미지를 기반으로 작성되었으며, 구현 과정에서 지속적으로 업데이트됩니다.*