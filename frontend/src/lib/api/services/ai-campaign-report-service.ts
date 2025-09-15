import { apiClient } from '../client'
import type { AICampaignReport } from '@/lib/server/mockDb'

export interface WizardData {
  campaignName: string
  prompt: string
  region: string[]
  startDate: string
  endDate: string
  budget: number
}

export const aiCampaignReportService = {
  // 위자드 데이터로부터 AI 리포트 생성
  generateFromWizard: (wizardData: WizardData) =>
    apiClient.post<AICampaignReport>('/api/ai-reports', { wizardData }),

  // 리포트 조회
  get: (id: string) =>
    apiClient.get<AICampaignReport>(`/api/ai-reports/${id}`),

  // 리포트 업데이트 (상태 변경 등)
  update: (id: string, data: Partial<AICampaignReport>) =>
    apiClient.put<AICampaignReport>(`/api/ai-reports/${id}`, data),

  // 예약 문의하기 (상태를 'inquiring'으로 변경)
  submitInquiry: (id: string) =>
    apiClient.put<AICampaignReport>(`/api/ai-reports/${id}`, {
      status: 'inquiring',
    }),
}