import { db, mockLatency, Media, MediaCategory } from '../mockDb'

export const mediaRepository = {
  list: async (filters?: {
    type?: Media['type']
    category?: MediaCategory
    availability?: Media['availability']
    minPrice?: number
    maxPrice?: number
    city?: string
    district?: string
    dong?: string
    searchQuery?: string
    tags?: string[]
    page?: number
    limit?: number
  }) => {
    await mockLatency()
    let media = [...db.media]

    // 필터링
    if (filters?.type) {
      media = media.filter(m => m.type === filters.type)
    }
    if (filters?.category) {
      media = media.filter(m => m.category === filters.category)
    }
    if (filters?.availability) {
      media = media.filter(m => m.availability === filters.availability)
    }
    if (filters?.minPrice !== undefined) {
      media = media.filter(m => m.price >= filters.minPrice!)
    }
    if (filters?.maxPrice !== undefined) {
      media = media.filter(m => m.price <= filters.maxPrice!)
    }
    if (filters?.city) {
      // city ID를 한글 이름으로 변환
      const cityLocation = db.locations?.find(loc => loc.id === filters.city && loc.type === 'city')
      if (cityLocation) {
        media = media.filter(m => m.location.city === cityLocation.name)
      }
    }
    if (filters?.district) {
      // district ID를 한글 이름으로 변환
      const districtLocation = db.locations?.find(loc => loc.id === filters.district && loc.type === 'district')
      if (districtLocation) {
        media = media.filter(m => m.location.district === districtLocation.name)
      }
    }
    if (filters?.dong) {
      // dong ID를 한글 이름으로 변환
      const dongLocation = db.locations?.find(loc => loc.id === filters.dong && loc.type === 'dong')
      if (dongLocation) {
        // 현재 mock 데이터에는 dong 정보가 없으므로 주소에서 찾기
        media = media.filter(m => m.location.address?.includes(dongLocation.name))
      }
    }
    if (filters?.searchQuery) {
      const query = filters.searchQuery.toLowerCase()
      media = media.filter(m =>
        m.name.toLowerCase().includes(query) ||
        m.location.address.toLowerCase().includes(query) ||
        m.tags?.some(tag => tag.toLowerCase().includes(query))
      )
    }
    if (filters?.tags && filters.tags.length > 0) {
      media = media.filter(m =>
        filters.tags!.some(tag => m.tags?.includes(tag))
      )
    }

    // 페이지네이션
    const page = filters?.page || 1
    const limit = filters?.limit || 10
    const start = (page - 1) * limit
    const end = start + limit

    return {
      data: media.slice(start, end),
      total: media.length,
      page,
      limit,
      totalPages: Math.ceil(media.length / limit),
    }
  },

  get: async (id: string) => {
    await mockLatency()
    const media = db.media.find(m => m.id === id)
    if (!media) throw new Error('Media not found')
    return media
  },

  search: async (query: string) => {
    await mockLatency()
    const lowercaseQuery = query.toLowerCase()

    const results = db.media.filter(m =>
      m.name.toLowerCase().includes(lowercaseQuery) ||
      m.location.address.toLowerCase().includes(lowercaseQuery) ||
      m.location.district?.toLowerCase().includes(lowercaseQuery) ||
      m.tags?.some(tag => tag.toLowerCase().includes(lowercaseQuery))
    )

    return results
  },

  getByIds: async (ids: string[]) => {
    await mockLatency()
    return db.media.filter(m => ids.includes(m.id))
  },

  getNearby: async (lat: number, lng: number, radiusKm: number = 5) => {
    await mockLatency()

    // 간단한 거리 계산 (Haversine formula 간소화)
    const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
      const R = 6371 // 지구 반경 (km)
      const dLat = (lat2 - lat1) * Math.PI / 180
      const dLon = (lon2 - lon1) * Math.PI / 180
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2)
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
      return R * c
    }

    return db.media.filter(m => {
      const distance = getDistance(lat, lng, m.location.lat, m.location.lng)
      return distance <= radiusKm
    })
  },
}