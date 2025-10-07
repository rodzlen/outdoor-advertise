import { apiClient } from '../client'
import type { Location } from '@/lib/server/mockDb'

export interface LocationsResponse {
  data: Location[]
  total: number
}

export const locationsService = {
  list: async () => {
    return apiClient.get<LocationsResponse>('/api/locations')
  },

  getCities: async () => {
    return apiClient.get<LocationsResponse>('/api/locations?type=city')
  },

  getDistricts: async (cityId?: string) => {
    const params = new URLSearchParams({ type: 'district' })
    if (cityId) params.set('parentId', cityId)
    return apiClient.get<LocationsResponse>(`/api/locations?${params}`)
  },
}