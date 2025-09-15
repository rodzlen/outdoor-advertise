import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

export interface LocalCampaignStep1Data {
  searchAddress: string
  selectedLocation: string | null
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
}

interface LocalCampaignStore extends LocalCampaignData {
  updateStep1: (data: Partial<LocalCampaignStep1Data>) => void
  updateStep2: (data: Partial<LocalCampaignStep2Data>) => void
  updateStep3: (data: Partial<LocalCampaignStep3Data>) => void
  setCurrentStep: (step: number) => void
  resetCampaign: () => void
}

const initialState: LocalCampaignData = {
  step1: {
    searchAddress: '',
    selectedLocation: null,
  },
  step2: {
    monthlyBudget: 1000000, // 기본값 100만원
  },
  step3: {
    aiPrompt: '',
  },
  currentStep: 1,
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

      resetCampaign: () =>
        set(initialState),
    }),
    {
      name: 'local-campaign-store',
    }
  )
)