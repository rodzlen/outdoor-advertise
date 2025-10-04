'use client'

import { useState, useCallback, useMemo } from 'react'
import type { MediaItem, MediaFilter } from '@/types/campaign'

export interface UseMediaManagementOptions {
  initialMedia?: MediaItem[]
  initialFilter?: MediaFilter
  minItems?: number
  maxItems?: number
  onUpdate?: (media: MediaItem[]) => void
}

export function useMediaManagement({
  initialMedia = [],
  initialFilter = {},
  minItems = 1,
  maxItems = Infinity,
  onUpdate,
}: UseMediaManagementOptions = {}) {
  const [media, setMedia] = useState<MediaItem[]>(initialMedia)
  const [filter, setFilter] = useState<MediaFilter>(initialFilter)
  const [deletedIds, setDeletedIds] = useState<Set<string>>(new Set())
  const [isEditMode, setIsEditMode] = useState(false)

  // 필터링된 미디어
  const filteredMedia = useMemo(() => {
    return media.filter((item) => {
      if (deletedIds.has(item.id)) return false

      if (filter.category && filter.category !== 'all' && item.category !== filter.category) {
        return false
      }

      if (filter.priceRange) {
        const { min, max } = filter.priceRange
        if (item.price < min || item.price > max) {
          return false
        }
      }

      if (filter.searchTerm) {
        const searchLower = filter.searchTerm.toLowerCase()
        const nameMatch = item.name.toLowerCase().includes(searchLower)
        const locationStr = typeof item.location === 'string'
          ? item.location
          : item.location.address
        const locationMatch = locationStr.toLowerCase().includes(searchLower)
        if (!nameMatch && !locationMatch) {
          return false
        }
      }

      return true
    })
  }, [media, filter, deletedIds])

  // 총액 계산
  const totalAmount = useMemo(() => {
    return filteredMedia.reduce((sum, item) => {
      return sum + item.price * (item.quantity || 1)
    }, 0)
  }, [filteredMedia])

  // 미디어 수량 업데이트
  const updateMediaQuantity = useCallback((mediaId: string, quantity: number) => {
    setMedia((prev) => {
      const updated = prev.map((item) =>
        item.id === mediaId ? { ...item, quantity: Math.max(1, quantity) } : item
      )
      onUpdate?.(updated)
      return updated
    })
  }, [onUpdate])

  // 미디어 삭제
  const deleteMedia = useCallback((mediaId: string) => {
    const activeCount = media.filter(m => !deletedIds.has(m.id)).length
    if (activeCount <= minItems) {
      console.warn(`Cannot delete: minimum ${minItems} items required`)
      return false
    }

    setDeletedIds((prev) => new Set([...prev, mediaId]))
    const updated = media.map(item =>
      item.id === mediaId ? { ...item, isDeleted: true } : item
    )
    onUpdate?.(updated)
    return true
  }, [media, deletedIds, minItems, onUpdate])

  // 미디어 복원
  const restoreMedia = useCallback((mediaId: string) => {
    setDeletedIds((prev) => {
      const next = new Set(prev)
      next.delete(mediaId)
      return next
    })
    const updated = media.map(item =>
      item.id === mediaId ? { ...item, isDeleted: false } : item
    )
    onUpdate?.(updated)
  }, [media, onUpdate])

  // 미디어 추가
  const addMedia = useCallback((newMedia: MediaItem) => {
    const activeCount = media.filter(m => !deletedIds.has(m.id)).length
    if (activeCount >= maxItems) {
      console.warn(`Cannot add: maximum ${maxItems} items reached`)
      return false
    }

    setMedia((prev) => {
      const updated = [...prev, newMedia]
      onUpdate?.(updated)
      return updated
    })
    return true
  }, [media, deletedIds, maxItems, onUpdate])

  // 필터 변경
  const updateFilter = useCallback((newFilter: MediaFilter) => {
    setFilter(newFilter)
  }, [])

  // 변경사항 저장
  const saveChanges = useCallback(() => {
    const finalMedia = media.filter((item) => !deletedIds.has(item.id))
    onUpdate?.(finalMedia)
    setIsEditMode(false)
    return finalMedia
  }, [media, deletedIds, onUpdate])

  // 변경사항 취소
  const cancelChanges = useCallback(() => {
    setMedia(initialMedia)
    setDeletedIds(new Set())
    setIsEditMode(false)
  }, [initialMedia])

  // 편집 모드 토글
  const toggleEditMode = useCallback(() => {
    setIsEditMode((prev) => !prev)
  }, [])

  return {
    // State
    media: filteredMedia,
    filter,
    totalAmount,
    isEditMode,
    deletedIds,

    // Actions
    updateMediaQuantity,
    deleteMedia,
    restoreMedia,
    addMedia,
    updateFilter,
    saveChanges,
    cancelChanges,
    toggleEditMode,

    // Computed
    canDelete: filteredMedia.length > minItems,
    canAdd: filteredMedia.length < maxItems,
    hasChanges: deletedIds.size > 0 || media !== initialMedia,
  }
}