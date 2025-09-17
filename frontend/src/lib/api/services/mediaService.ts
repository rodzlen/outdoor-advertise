import { apiClient } from '../client'
import type { Media, MediaCategory } from '@/lib/server/mockDb'

export interface MediaListResponse {
  data: Media[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface MediaFilters {
  category?: MediaCategory
  city?: string
  district?: string
  dong?: string
  searchQuery?: string
  page?: number
  limit?: number
}

export const mediaService = {
  list: async (filters?: MediaFilters) => {
    const params = new URLSearchParams()
    if (filters?.category) params.set('category', filters.category)
    if (filters?.city) params.set('city', filters.city)
    if (filters?.district) params.set('district', filters.district)
    if (filters?.dong) params.set('dong', filters.dong)
    if (filters?.searchQuery) params.set('q', filters.searchQuery)
    if (filters?.page) params.set('page', filters.page.toString())
    if (filters?.limit) params.set('limit', filters.limit.toString())

    const query = params.toString() ? `?${params}` : ''
    return apiClient.get<MediaListResponse>(`/api/media${query}`)
  },

  get: (id: string) =>
    apiClient.get<Media>(`/api/media/${id}`),

  search: async (query: string) => {
    const params = new URLSearchParams({ q: query })
    return apiClient.get<Media[]>(`/api/media/search?${params}`)
  },
}