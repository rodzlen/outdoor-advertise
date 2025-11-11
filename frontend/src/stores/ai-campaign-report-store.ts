import { create } from 'zustand'
import type { AICampaignReport, MediaCategory } from '@/types/entities'

interface MediaQuantity {
  [mediaId: string]: number
}

interface AICampaignReportStore {
  // 상태
  report: AICampaignReport | null
  selectedCategory: MediaCategory
  mediaQuantities: MediaQuantity
  isLoading: boolean
  error: string | null
  isMapExpanded: boolean // 지도 전체 화면 상태
  campaignName: string // 캠페인 이름

  // Edit mode 상태
  isEditMode: boolean
  deletedMediaIds: Set<string>
  changedOptions: Record<string, { optionIds: number[], options: any[] }> // 옵션 변경 추적: { mediaId: { optionIds, options } }
  originalData: {
    mediaQuantities: MediaQuantity
    deletedMediaIds: Set<string>
    changedOptions: Record<string, { optionIds: number[], options: any[] }>
  } | null

  // 액션
  setReport: (report: AICampaignReport) => void
  setSelectedCategory: (category: MediaCategory) => void
  updateMediaQuantity: (mediaId: string, quantity: number) => void
  setLoading: (isLoading: boolean) => void
  setError: (error: string | null) => void
  resetStore: () => void
  setMapExpanded: (isExpanded: boolean) => void
  setCampaignName: (name: string) => void

  // Edit mode 액션
  setEditMode: (isEditMode: boolean) => void
  deleteMedia: (mediaId: string) => void
  setMediaOptions: (mediaId: string, optionIds: number[], options: any[]) => void
  saveChanges: () => void
  cancelChanges: () => void

  // 계산된 값
  getTotalAmount: () => number

  // Edit mode 헬퍼 함수
  canDeleteMedia: () => boolean
  getActiveMediaCount: () => number
  getFilteredTotalAmount: () => number
}

export const useAICampaignReportStore = create<AICampaignReportStore>((set, get) => ({
  // 초기 상태
  report: null,
  selectedCategory: 'all',
  mediaQuantities: {},
  isLoading: false,
  error: null,
  isMapExpanded: false,
  campaignName: '여름 프로모션 캠페인',

  // Edit mode 초기 상태
  isEditMode: false,
  deletedMediaIds: new Set<string>(),
  changedOptions: {},
  originalData: null,

  // 액션
  setReport: (report) => {
    // 리포트 설정 시 초기 수량 설정
    const quantities: MediaQuantity = {}
    report.recommendedMedia.forEach((media) => {
      quantities[media.mediaId] = media.quantity
    })
    set({ report, mediaQuantities: quantities })
  },

  setSelectedCategory: (category) => set({ selectedCategory: category }),

  updateMediaQuantity: (mediaId, quantity) =>
    set((state) => ({
      mediaQuantities: {
        ...state.mediaQuantities,
        [mediaId]: Math.min(12, Math.max(1, quantity)), // 최소 1개월, 최대 12개월
      },
    })),

  setLoading: (isLoading) => set({ isLoading }),

  setError: (error) => set({ error }),

  setMapExpanded: (isExpanded) => set({ isMapExpanded: isExpanded }),

  setCampaignName: (name) =>
    set((state) => ({
      campaignName: name,
      // report 객체도 함께 업데이트
      report: state.report
        ? {
            ...state.report,
            campaignName: name
          }
        : state.report
    })),

  resetStore: () =>
    set({
      report: null,
      selectedCategory: 'all',
      mediaQuantities: {},
      isLoading: false,
      error: null,
      isMapExpanded: false,
      campaignName: '여름 프로모션 캠페인',
      isEditMode: false,
      deletedMediaIds: new Set<string>(),
      changedOptions: {},
      originalData: null,
    }),

  // Edit mode 액션
  setEditMode: (isEditMode) => {
    const state = get()
    if (isEditMode) {
      // Edit mode 진입 시 현재 상태 백업
      set({
        isEditMode: true,
        originalData: {
          mediaQuantities: { ...state.mediaQuantities },
          deletedMediaIds: new Set(state.deletedMediaIds),
          changedOptions: { ...state.changedOptions },
        },
      })
    } else {
      // Edit mode 종료 시 originalData 클리어
      set({
        isEditMode: false,
        originalData: null,
      })
    }
  },

  deleteMedia: (mediaId) => {
    const state = get()
    // 최소 1개 제약 조건 확인
    if (state.getActiveMediaCount() <= 1) {
      console.warn('Cannot delete media: at least one media must remain active')
      return
    }

    set((state) => ({
      deletedMediaIds: new Set(state.deletedMediaIds).add(mediaId),
    }))
  },

  setMediaOptions: (mediaId, optionIds, options) => {
    set((state) => ({
      changedOptions: {
        ...state.changedOptions,
        [mediaId]: { optionIds, options },
      },
    }))
  },

  saveChanges: () => {
    // 변경 사항 저장 (originalData 클리어)
    set({
      originalData: null,
      isEditMode: false,
      deletedMediaIds: new Set<string>(), // 삭제된 미디어 목록 초기화
      changedOptions: {}, // 변경된 옵션도 초기화
    })
  },

  cancelChanges: () => {
    const state = get()
    if (state.originalData) {
      // originalData로부터 복원
      set({
        mediaQuantities: { ...state.originalData.mediaQuantities },
        deletedMediaIds: new Set(state.originalData.deletedMediaIds),
        changedOptions: { ...state.originalData.changedOptions },
        isEditMode: false,
        originalData: null,
      })
    }
  },

  // 계산된 값
  getTotalAmount: () => {
    const state = get()
    if (!state.report) return 0

    // 실제로는 media 정보를 가져와서 계산해야 하지만
    // 일단 간단히 report의 totalAmount 사용
    return state.report.totalAmount
  },

  // Edit mode 헬퍼 함수
  canDeleteMedia: () => {
    const state = get()
    return state.getActiveMediaCount() > 1
  },

  getActiveMediaCount: () => {
    const state = get()
    if (!state.report) return 0

    const totalMedia = state.report.recommendedMedia.length
    const deletedCount = state.deletedMediaIds.size
    return totalMedia - deletedCount
  },

  getFilteredTotalAmount: () => {
    const state = get()
    if (!state.report) return 0

    // 삭제된 media의 개수를 기반으로 비율 계산
    // TODO: 실제 Media 정보를 가져와서 정확한 금액 계산 필요
    const totalMediaCount = state.report.recommendedMedia.length
    const activeMediaCount = totalMediaCount - state.deletedMediaIds.size

    if (totalMediaCount === 0) return 0

    // 임시로 전체 금액을 활성 media 비율로 계산
    const activeRatio = activeMediaCount / totalMediaCount
    return Math.round(state.report.totalAmount * activeRatio)
  },
}))