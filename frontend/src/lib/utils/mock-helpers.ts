/**
 * Mock data helper utilities for filtering, searching, and querying
 * These functions replace server-side repository logic with client-side operations
 */

import type { Media, MediaCategory } from '@/types/entities/media'
import type { Campaign } from '@/types/entities/campaign'

// ============================================================================
// Media Helpers
// ============================================================================

export interface MediaFilters {
  category?: MediaCategory
  city?: string
  district?: string
  dong?: string
  searchQuery?: string
  tags?: string[]
  minPrice?: number
  maxPrice?: number
}

/**
 * Filter media list based on multiple criteria
 */
export function filterMedia(
  mediaList: Media[],
  filters: MediaFilters
): Media[] {
  let result = [...mediaList]

  // Category filter
  if (filters.category && filters.category !== 'all') {
    result = result.filter(m => m.category === filters.category)
  }

  // Location filters
  if (filters.city) {
    result = result.filter(m => m.location.city === filters.city)
  }

  if (filters.district) {
    result = result.filter(m => m.location.district === filters.district)
  }

  if (filters.dong) {
    const dong = filters.dong
    result = result.filter(m =>
      m.location.dong === dong ||
      (m.location.address && m.location.address.includes(dong))
    )
  }

  // Search query filter
  if (filters.searchQuery) {
    const query = filters.searchQuery.toLowerCase()
    result = result.filter(m =>
      m.name.toLowerCase().includes(query) ||
      m.location.address.toLowerCase().includes(query) ||
      m.tags?.some(tag => tag.toLowerCase().includes(query))
    )
  }

  // Tags filter
  if (filters.tags && filters.tags.length > 0) {
    result = result.filter(m =>
      filters.tags!.some(tag => m.tags?.includes(tag))
    )
  }

  // Price range filters
  if (filters.minPrice !== undefined) {
    result = result.filter(m => m.price >= filters.minPrice!)
  }

  if (filters.maxPrice !== undefined) {
    result = result.filter(m => m.price <= filters.maxPrice!)
  }

  return result
}

/**
 * Search media by query string
 */
export function searchMedia(
  mediaList: Media[],
  query: string
): Media[] {
  const lowercaseQuery = query.toLowerCase()

  return mediaList.filter(m =>
    m.name.toLowerCase().includes(lowercaseQuery) ||
    m.location.address.toLowerCase().includes(lowercaseQuery) ||
    m.location.district?.toLowerCase().includes(lowercaseQuery) ||
    m.tags?.some(tag => tag.toLowerCase().includes(lowercaseQuery))
  )
}

/**
 * Get media by ID
 */
export function getMediaById(
  mediaList: Media[],
  id: string
): Media | undefined {
  return mediaList.find(m => m.id === id)
}

/**
 * Get multiple media by IDs
 */
export function getMediaByIds(
  mediaList: Media[],
  ids: string[]
): Media[] {
  return mediaList.filter(m => ids.includes(m.id))
}

/**
 * Get nearby media based on coordinates
 * Uses Haversine formula for distance calculation
 */
export function getNearbyMedia(
  mediaList: Media[],
  lat: number,
  lng: number,
  radiusKm: number = 5
): Media[] {
  const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371 // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180
    const dLon = (lon2 - lon1) * Math.PI / 180
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c
  }

  return mediaList.filter(m => {
    const distance = getDistance(lat, lng, m.location.lat, m.location.lng)
    return distance <= radiusKm
  })
}

// ============================================================================
// Campaign Helpers
// ============================================================================

export interface CampaignFilters {
  status?: Campaign['status']
  advertiserType?: Campaign['advertiserType']
}

/**
 * Filter campaigns based on criteria
 */
export function filterCampaigns(
  campaigns: Campaign[],
  filters: CampaignFilters
): Campaign[] {
  let result = [...campaigns]

  if (filters.status) {
    result = result.filter(c => c.status === filters.status)
  }

  if (filters.advertiserType) {
    result = result.filter(c => c.advertiserType === filters.advertiserType)
  }

  return result
}

/**
 * Get campaign by ID
 */
export function getCampaignById(
  campaigns: Campaign[],
  id: string
): Campaign | undefined {
  return campaigns.find(c => c.id === id)
}

/**
 * Get campaign with associated media details
 */
export function getCampaignWithMedia(
  campaigns: Campaign[],
  mediaList: Media[],
  campaignId: string
) {
  const campaign = getCampaignById(campaigns, campaignId)
  if (!campaign) return null

  // Get media details for selected media IDs
  const medias = campaign.selectedMedia
    ?.map(selected => {
      const media = getMediaById(mediaList, selected.mediaId)
      if (!media) return null

      return {
        ...media,
        selectedOptions: selected.options,
        addedAt: selected.addedAt,
      }
    })
    .filter(Boolean) || []

  return {
    ...campaign,
    medias,
  }
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Generate a unique ID (client-side)
 */
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`
}

/**
 * Sort items by field
 */
export function sortBy<T>(
  items: T[],
  field: keyof T,
  order: 'asc' | 'desc' = 'asc'
): T[] {
  return [...items].sort((a, b) => {
    const aVal = a[field]
    const bVal = b[field]

    if (aVal < bVal) return order === 'asc' ? -1 : 1
    if (aVal > bVal) return order === 'asc' ? 1 : -1
    return 0
  })
}
