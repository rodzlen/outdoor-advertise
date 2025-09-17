import { apiClient } from '../client'
import type { MediaType } from '@/lib/server/mockDb'

export interface MediaTypesResponse {
  data: MediaType[]
  total: number
}

export const mediaTypesService = {
  list: async () => {
    return apiClient.get<MediaTypesResponse>('/api/media-types')
  },

  get: async (id: string) => {
    return apiClient.get<MediaType>(`/api/media-types/${id}`)
  },
}