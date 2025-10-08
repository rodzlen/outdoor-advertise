import type { LocationDetail } from '@/services/location/naver-search.service'

// Enterprise Campaign Type Definitions
export interface AdRange {
  /** 광고 기간 시작일 (YYYY-MM-DD) */
  startDate: string
  /** 광고 기간 종료일 (YYYY-MM-DD) */
  endDate: string
  /** 총 예산 (원) */
  totalBudget: number
  /** 일일 예산 제한 (원) */
  dailyBudget?: number
}

export interface LocationSelection {
  /** 선택된 지역 목록 */
  selectedAreas: string[]
  /** 선택된 지역 상세 정보 목록 */
  locationDetails?: LocationDetail[]
  /** 지도 좌표 (선택사항) */
  coordinates?: {
    lat: number
    lng: number
    /** 반경 (km) */
    radius?: number
  }
  /** 위치 우선순위 */
  priority?: 'high' | 'medium' | 'low'
  /** 특정 매체 ID 목록 (있는 경우) */
  specificMediaIds?: string[]
}

export interface TargetAudience {
  /** 연령대 */
  ageRange: {
    min: number
    max: number
  }
  /** 성별 */
  gender: 'all' | 'male' | 'female'
  /** 관심사/카테고리 */
  interests: string[]
  /** 직업군 */
  occupations?: string[]
  /** 소득 수준 */
  incomeLevel?: 'low' | 'middle' | 'high' | 'premium'
}

export interface CampaignContent {
  /** 캠페인 제목 */
  title: string
  /** 캠페인 설명 */
  description: string
  /** 메인 메시지 */
  mainMessage: string
  /** 서브 메시지 */
  subMessage?: string
  /** 콜투액션 */
  callToAction?: string
  /** 이미지/영상 파일 정보 */
  mediaAssets: {
    type: 'image' | 'video'
    url: string
    alt?: string
  }[]
  /** 브랜드 로고 */
  brandLogo?: {
    url: string
    alt: string
  }
}

export interface CampaignDuration {
  /** 캠페인 기간 (개월 수, 1-12) */
  months: number
}

export interface EnterpriseCampaign {
  /** 캠페인 기본 정보 */
  id?: string
  companyName: string
  businessType: string
  contactInfo: {
    email: string
    phone: string
    manager: string
  }

  /** Step 1: 타겟팅 위치 */
  locationSelection: LocationSelection

  /** Step 2: 광고 집행 기간 */
  duration: CampaignDuration

  /** Step 3: 광고 기간 및 예산 */
  adRange: AdRange

  /** Step 4: 타겟 오디언스 */
  targetAudience: TargetAudience

  /** Step 5: 캠페인 콘텐츠 */
  content: CampaignContent

  /** 메타 정보 */
  status: 'draft' | 'submitted' | 'approved' | 'active' | 'completed' | 'rejected'
  createdAt?: string
  updatedAt?: string
  submittedAt?: string
}

export interface WizardStepProps {
  /** 현재 단계 번호 (1-5) */
  currentStep: number
  /** 총 단계 수 */
  totalSteps: number
  /** 단계명 */
  stepName: string
  /** 다음 단계로 이동 가능 여부 */
  canProceed: boolean
  /** 이전 단계로 돌아가기 가능 여부 */
  canGoBack: boolean
  /** 단계 완료 여부 */
  isCompleted: boolean
}

export interface WizardNavigationProps {
  /** 이전 단계로 이동하는 함수 */
  onPrevious: () => void
  /** 다음 단계로 이동하는 함수 */
  onNext: () => void
  /** 이전 버튼 비활성화 여부 */
  isPreviousDisabled: boolean
  /** 다음 버튼 비활성화 여부 */
  isNextDisabled: boolean
  /** 현재 단계가 마지막 단계인지 여부 */
  isLastStep: boolean
  /** 로딩 상태 */
  isLoading?: boolean
}

// 유효성 검사 관련 타입
export interface ValidationResult {
  isValid: boolean
  errors: string[]
  warnings?: string[]
}

export interface StepValidation {
  step1: ValidationResult
  step2: ValidationResult
  step3: ValidationResult
  step4: ValidationResult
  step5: ValidationResult
}

// 위자드 상태 관리 타입
export interface EnterpriseCampaignWizardState {
  /** 현재 진행 중인 캠페인 데이터 */
  currentCampaign: Partial<EnterpriseCampaign>
  /** 현재 단계 (1-5) */
  currentStep: number
  /** 각 단계별 완료 상태 */
  completedSteps: boolean[]
  /** 각 단계별 유효성 검사 결과 */
  validation: StepValidation
  /** 전체 위자드 저장 상태 */
  isSaved: boolean
  /** 마지막 저장 시간 */
  lastSavedAt?: string
}