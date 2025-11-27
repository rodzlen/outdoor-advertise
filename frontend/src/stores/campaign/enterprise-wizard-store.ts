'use client'

import { create } from 'zustand'
import type {
  EnterpriseCampaign,
  EnterpriseCampaignWizardState,
  ValidationResult,
  StepValidation,
  AdRange,
  LocationSelection,
  TargetAudience,
  CampaignContent,
  CampaignDuration,
} from '@/types/campaign/enterprise'

// 기본 유효성 검사 결과
const createDefaultValidation = (): ValidationResult => ({
  isValid: false,
  errors: [],
  warnings: [],
})

const createDefaultStepValidation = (): StepValidation => ({
  step1: createDefaultValidation(),
  step2: createDefaultValidation(),
  step3: createDefaultValidation(),
  step4: createDefaultValidation(),
  step5: createDefaultValidation(),
})

// 기본 캠페인 데이터
const createDefaultCampaign = (): Partial<EnterpriseCampaign> => ({
  companyName: '',
  businessType: '',
  contactInfo: {
    email: '',
    phone: '',
    manager: '',
  },
  status: 'draft',
})

interface EnterpriseCampaignWizardStore extends EnterpriseCampaignWizardState {
  // State update actions
  setCurrentStep: (step: number) => void
  goToNextStep: () => void
  goToPreviousStep: () => void

  // Campaign data updates
  updateCampaignData: (data: Partial<EnterpriseCampaign>) => void
  updateLocationSelection: (locationSelection: Partial<LocationSelection>) => void
  updateDuration: (duration: Partial<CampaignDuration>) => void
  updateAdRange: (adRange: Partial<AdRange>) => void
  updateTargetAudience: (targetAudience: Partial<TargetAudience>) => void
  updateCampaignContent: (content: Partial<CampaignContent>) => void

  // Address management for enterprise campaigns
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
  setAddresses: (addresses: Array<{ 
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
  }>) => void
  validateAddresses: () => ValidationResult

  // Budget specific actions (Step 3)
  budget: number
  setBudget: (budget: number) => void
  nextStep: () => void
  previousStep: () => void

  // AI Prompt specific actions (Step 4)
  aiPrompt: string
  setAiPrompt: (prompt: string) => void
  validateAiPrompt: () => ValidationResult

  // Validation methods
  validateStep: (step: number) => ValidationResult
  validateLocationSelection: () => ValidationResult
  validateDuration: () => ValidationResult
  validateAdRange: () => ValidationResult
  validateTargetAudience: () => ValidationResult
  validateCampaignContent: () => ValidationResult

  // Step completion management
  setStepCompleted: (step: number, completed: boolean) => void
  isStepCompleted: (step: number) => boolean
  canProceedToStep: (step: number) => boolean

  // Persistence actions
  save: () => void
  reset: () => void
  load: () => void

  // Utility methods
  getCampaignCompletion: () => number
  isWizardCompleted: () => boolean
}

export const useEnterpriseCampaignWizardStore = create<EnterpriseCampaignWizardStore>((set, get) => ({
      // Initial state
      currentCampaign: createDefaultCampaign(),
      currentStep: 1,
      completedSteps: [false, false, false, false], // 4 steps only
      validation: createDefaultStepValidation(),
      isSaved: false,
      lastSavedAt: undefined,

      // Address state for enterprise campaigns
      addresses: [],

      // Budget state (Step 3)
      budget: 10000000, // Default 1천만원

      // AI Prompt state (Step 4)
      aiPrompt: '',

      // State update actions
      setCurrentStep: (step: number) => {
        if (step < 1 || step > 4) return
        set({ currentStep: step })
      },

      goToNextStep: () => {
        const { currentStep, canProceedToStep } = get()
        const nextStep = currentStep + 1
        if (nextStep <= 4 && canProceedToStep(nextStep)) {
          set({ currentStep: nextStep })
        }
      },

      goToPreviousStep: () => {
        const { currentStep } = get()
        const prevStep = currentStep - 1
        if (prevStep >= 1) {
          set({ currentStep: prevStep })
        }
      },

      // Campaign data updates
      updateCampaignData: (data: Partial<EnterpriseCampaign>) => {
        set((state) => ({
          currentCampaign: { ...state.currentCampaign, ...data },
          isSaved: false,
        }))
      },

      updateLocationSelection: (locationSelection: Partial<LocationSelection>) => {
        set((state) => ({
          currentCampaign: {
            ...state.currentCampaign,
            locationSelection: { ...(state.currentCampaign.locationSelection || { selectedAreas: [] }), ...locationSelection } as LocationSelection,
          },
          isSaved: false,
        }))
        // Validate and set step completed after update
        const { validateLocationSelection, setStepCompleted } = get()
        const validation = validateLocationSelection()
        setStepCompleted(1, validation.isValid)
      },

      // Address management methods
      setAddresses: (addresses: Array<{ 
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
      }>) => {
        set(() => ({
          addresses,
          isSaved: false,
        }))
        // Validate and set step completed after update
        const { validateAddresses, setStepCompleted } = get()
        const validation = validateAddresses()
        setStepCompleted(1, validation.isValid)
      },

      validateAddresses: () => {
        const { addresses } = get()
        const errors: string[] = []

        if (!addresses || addresses.length === 0) {
          errors.push('최소 1개 이상의 주소를 입력해주세요')
        } else if (addresses.length > 5) {
          errors.push('최대 5개의 주소만 입력할 수 있습니다')
        }

        const result: ValidationResult = {
          isValid: errors.length === 0,
          errors,
        }

        set((state) => ({
          validation: { ...state.validation, step1: result },
        }))

        return result
      },

      updateDuration: (duration: Partial<CampaignDuration>) => {
        set((state) => ({
          currentCampaign: {
            ...state.currentCampaign,
            duration: { ...(state.currentCampaign.duration || { months: 3 }), ...duration } as CampaignDuration,
          },
          isSaved: false,
        }))
        // Validate and set step completed after update
        const { validateDuration, setStepCompleted } = get()
        const validation = validateDuration()
        setStepCompleted(2, validation.isValid)
      },

      updateAdRange: (adRange: Partial<AdRange>) => {
        set((state) => ({
          currentCampaign: {
            ...state.currentCampaign,
            adRange: { ...(state.currentCampaign.adRange || {}), ...adRange } as AdRange,
          },
          isSaved: false,
        }))
        // Validation removed to prevent infinite loop
      },

      updateTargetAudience: (targetAudience: Partial<TargetAudience>) => {
        set((state) => ({
          currentCampaign: {
            ...state.currentCampaign,
            targetAudience: { ...(state.currentCampaign.targetAudience || { ageRange: { min: 18, max: 65 }, gender: 'all', interests: [] }), ...targetAudience } as TargetAudience,
          },
          isSaved: false,
        }))
        // Validation removed to prevent infinite loop
      },

      updateCampaignContent: (content: Partial<CampaignContent>) => {
        set((state) => ({
          currentCampaign: {
            ...state.currentCampaign,
            content: { ...(state.currentCampaign.content || { title: '', description: '', mainMessage: '', mediaAssets: [] }), ...content } as CampaignContent,
          },
          isSaved: false,
        }))
        // Validation removed to prevent infinite loop
      },

      // Budget specific methods (Step 3)
      setBudget: (budget: number) => {
        set((state) => ({
          budget: Math.max(budget, 10000000), // Ensure minimum 1천만원
          currentCampaign: {
            ...state.currentCampaign,
            adRange: {
              ...(state.currentCampaign.adRange || {}),
              totalBudget: budget,
            } as AdRange,
          },
          isSaved: false,
        }))
        // Step 3 is always considered complete since budget has a default
        const { setStepCompleted } = get()
        setStepCompleted(3, true)
      },

      nextStep: () => {
        const { currentStep } = get()
        if (currentStep < 4) {
          set({ currentStep: currentStep + 1 })
        }
      },

      previousStep: () => {
        const { currentStep } = get()
        if (currentStep > 1) {
          set({ currentStep: currentStep - 1 })
        }
      },

      // AI Prompt specific methods (Step 4)
      setAiPrompt: (prompt: string) => {
        set(() => ({
          aiPrompt: prompt,
          isSaved: false,
        }))
        // Validate step 4 after update
        const { validateAiPrompt, setStepCompleted } = get()
        const validation = validateAiPrompt()
        setStepCompleted(4, validation.isValid)
      },

      validateAiPrompt: () => {
        const { aiPrompt } = get()
        const errors: string[] = []
        const trimmedPrompt = aiPrompt.trim()

        if (!trimmedPrompt) {
          errors.push('AI 프롬프트를 입력해주세요')
        } else if (trimmedPrompt.length < 10) {
          errors.push('최소 10자 이상 입력해주세요')
        } else if (trimmedPrompt.length > 500) {
          errors.push('최대 500자까지 입력 가능합니다')
        }

        const result: ValidationResult = {
          isValid: errors.length === 0,
          errors,
        }

        set((state) => ({
          validation: { ...state.validation, step4: result },
        }))

        return result
      },

      // Validation methods
      validateStep: (step: number) => {
        switch (step) {
          case 1:
            return get().validateAddresses() // Changed to validate addresses for enterprise
          case 2:
            return get().validateDuration()
          case 3:
            return get().validateAdRange()
          case 4:
            return get().validateAiPrompt()
          case 5:
            return get().validateCampaignContent()
          default:
            return createDefaultValidation()
        }
      },

      validateAdRange: () => {
        const { budget } = get()
        const errors: string[] = []

        // Budget validation - Step 3 always has a valid budget (minimum enforced)
        if (budget < 10000000) {
          errors.push('최소 예산은 1천만원 입니다')
        }

        // Step 3 is always valid as budget has a minimum default
        const result: ValidationResult = {
          isValid: true, // Always valid since we enforce minimum
          errors,
          warnings: errors.length > 0 ? errors : undefined,
        }

        set((state) => ({
          validation: { ...state.validation, step3: result },
        }))

        return result
      },

      validateLocationSelection: () => {
        const { currentCampaign } = get()
        const locationSelection = currentCampaign.locationSelection
        const errors: string[] = []

        if (!locationSelection?.selectedAreas || locationSelection.selectedAreas.length === 0) {
          errors.push('최소 1개 이상의 지역을 선택해주세요')
        }

        const result: ValidationResult = {
          isValid: errors.length === 0,
          errors,
        }

        set((state) => ({
          validation: { ...state.validation, step1: result },
        }))

        return result
      },

      validateDuration: () => {
        const { currentCampaign } = get()
        const duration = currentCampaign.duration
        const errors: string[] = []

        if (!duration?.months) {
          errors.push('광고 기간을 선택해주세요')
        } else if (duration.months < 1 || duration.months > 12) {
          errors.push('광고 기간은 1개월에서 12개월 사이여야 합니다')
        }

        const result: ValidationResult = {
          isValid: errors.length === 0,
          errors,
        }

        set((state) => ({
          validation: { ...state.validation, step2: result },
        }))

        return result
      },

      validateTargetAudience: () => {
        const { currentCampaign } = get()
        const targetAudience = currentCampaign.targetAudience
        const errors: string[] = []

        if (!targetAudience?.ageRange) {
          errors.push('연령대를 설정해주세요')
        } else {
          if (targetAudience.ageRange.min < 0 || targetAudience.ageRange.min > 100) {
            errors.push('올바른 최소 연령을 입력해주세요')
          }
          if (targetAudience.ageRange.max < 0 || targetAudience.ageRange.max > 100) {
            errors.push('올바른 최대 연령을 입력해주세요')
          }
          if (targetAudience.ageRange.min >= targetAudience.ageRange.max) {
            errors.push('최대 연령은 최소 연령보다 커야 합니다')
          }
        }

        if (!targetAudience?.gender) errors.push('성별을 선택해주세요')
        if (!targetAudience?.interests || targetAudience.interests.length === 0) {
          errors.push('최소 1개 이상의 관심사를 선택해주세요')
        }

        const result: ValidationResult = {
          isValid: errors.length === 0,
          errors,
        }

        set((state) => ({
          validation: { ...state.validation, step4: result },
        }))

        return result
      },

      validateCampaignContent: () => {
        const { currentCampaign } = get()
        const content = currentCampaign.content
        const errors: string[] = []

        if (!content?.title?.trim()) errors.push('캠페인 제목을 입력해주세요')
        if (!content?.description?.trim()) errors.push('캠페인 설명을 입력해주세요')
        if (!content?.mainMessage?.trim()) errors.push('메인 메시지를 입력해주세요')
        if (!content?.mediaAssets || content.mediaAssets.length === 0) {
          errors.push('최소 1개 이상의 미디어 파일을 업로드해주세요')
        }

        const result: ValidationResult = {
          isValid: errors.length === 0,
          errors,
        }

        set((state) => ({
          validation: { ...state.validation, step5: result },
        }))

        return result
      },

      // Step completion management
      setStepCompleted: (step: number, completed: boolean) => {
        if (step < 1 || step > 4) return
        set((state) => {
          const newCompletedSteps = [...state.completedSteps]
          newCompletedSteps[step - 1] = completed
          return { completedSteps: newCompletedSteps }
        })
      },

      isStepCompleted: (step: number) => {
        if (step < 1 || step > 4) return false
        const { completedSteps } = get()
        return completedSteps[step - 1]
      },

      canProceedToStep: (step: number) => {
        if (step <= 1) return true
        if (step > 4) return false

        const { isStepCompleted } = get()
        // Can proceed to step N if step N-1 is completed
        return isStepCompleted(step - 1)
      },

      // Persistence actions
      save: () => {
        set({
          isSaved: true,
          lastSavedAt: new Date().toISOString(),
        })
      },

      reset: () => {
        set({
          currentCampaign: createDefaultCampaign(),
          currentStep: 1,
          completedSteps: [false, false, false, false, false],
          validation: createDefaultStepValidation(),
          isSaved: false,
          lastSavedAt: undefined,
          addresses: [],
          budget: 10000000,
          aiPrompt: '',
        })
      },

      load: () => {
        // No persistence - data is always fresh in memory
        console.log('캠페인 데이터는 메모리에서만 관리됩니다')
      },

      // Utility methods
      getCampaignCompletion: () => {
        const { completedSteps } = get()
        const completedCount = completedSteps.filter(Boolean).length
        return (completedCount / completedSteps.length) * 100
      },

      isWizardCompleted: () => {
        const { completedSteps } = get()
        return completedSteps.every(Boolean)
      },
    }))