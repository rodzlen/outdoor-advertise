import { apiClient } from '../client'

export const campaignService = {
  // 캠페인 조회
  get: (id: string) =>
    apiClient.get(`/api/campaigns/${id}`),

  // 캠페인 업데이트
  update: (id: string, data: unknown) =>
    apiClient.put(`/api/campaigns/${id}`, data),

  // 예약 문의하기
  submitInquiry: (id: string) =>
    apiClient.post(`/api/campaigns/${id}/inquiry`, {}),
}