import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import type { LocationDetail } from '@/services/location/naver-search.service'

export interface LocalCampaignStep1Data {
  searchAddress: string
  selectedLocations: string[]
  locationDetails: LocationDetail[]
  // AddressInput을 위한 addresses 필드
  addresses: Array<{
    id: string
    address: string
    lat: string
    lon: string
    legalCode: string
    adminCode: string
    region: {
      sido: string
      sigungu: string
      dong: string
    }
  }>
  // 기존 필드는 하위 호환성을 위해 유지
  selectedLocation: string | null
  locationDetail: LocationDetail | null
}

export interface LocalCampaignStep2Data {
  monthlyBudget: number
}

export interface LocalCampaignStep3Data {
  aiPrompt: string
}

export interface LocalCampaignData {
  step1: LocalCampaignStep1Data
  step2: LocalCampaignStep2Data
  step3: LocalCampaignStep3Data
  currentStep: number
  completedSteps: [boolean, boolean, boolean] // 3 steps for local wizard
}

interface LocalCampaignStore extends LocalCampaignData {
  updateStep1: (data: Partial<LocalCampaignStep1Data>) => void
  updateStep2: (data: Partial<LocalCampaignStep2Data>) => void
  updateStep3: (data: Partial<LocalCampaignStep3Data>) => void
  setCurrentStep: (step: number) => void
  setStepCompleted: (step: number, completed: boolean) => void
  isStepCompleted: (step: number) => boolean
  resetCampaign: () => void
}

const initialState: LocalCampaignData = {
  step1: {
    searchAddress: '',
    selectedLocations: [],
    locationDetails: [],
    addresses: [],
    // 기존 필드는 하위 호환성을 위해 유지
    selectedLocation: null,
    locationDetail: null,
  },
  step2: {
    monthlyBudget: 1000000, // 기본값 100만원
  },
  step3: {
    aiPrompt: '',
  },
  currentStep: 1,
  completedSteps: [false, false, false],
}

export const useLocalCampaignStore = create<LocalCampaignStore>()(
  devtools(
    (set) => ({
      ...initialState,

      updateStep1: (data) =>
        set((state) => ({
          step1: { ...state.step1, ...data },
        })),

      updateStep2: (data) =>
        set((state) => ({
          step2: { ...state.step2, ...data },
        })),

      updateStep3: (data) =>
        set((state) => ({
          step3: { ...state.step3, ...data },
        })),

      setCurrentStep: (step) =>
        set({ currentStep: step }),

      setStepCompleted: (step, completed) =>
        set((state) => {
          const newCompletedSteps = [...state.completedSteps] as [boolean, boolean, boolean]
          newCompletedSteps[step - 1] = completed
          return { completedSteps: newCompletedSteps }
        }),

      isStepCompleted: () => {
        return false // Placeholder, will be properly accessed via store hook in components
      },

      resetCampaign: () =>
        set(initialState),
    }),
    {
      name: 'local-campaign-store',
    }
  )
)