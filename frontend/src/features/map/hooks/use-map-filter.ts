import { useState, useMemo, useCallback } from 'react'
import type { MapMarker, UseMapFilterOptions, UseMapFilterReturn } from '../types'

/**
 * 지도 마커 필터링 훅
 *
 * @param options - 필터링 옵션
 * @returns 필터링된 마커 및 제어 함수
 */
export function useMapFilter(options: UseMapFilterOptions): UseMapFilterReturn {
  const { markers, categories: customCategories, defaultCategory = 'all' } = options
  const [selectedCategory, setSelectedCategory] = useState(defaultCategory)

  // 마커에서 카테고리 추출
  const categories = useMemo(() => {
    if (customCategories) return customCategories

    const uniqueCategories = new Set<string>(['all'])
    markers.forEach(marker => {
      if (marker.category) {
        uniqueCategories.add(marker.category)
      }
    })
    return Array.from(uniqueCategories)
  }, [markers, customCategories])

  // 선택된 카테고리에 따라 마커 필터링
  const filteredMarkers = useMemo(() => {
    if (selectedCategory === 'all' || !selectedCategory) {
      return markers
    }
    return markers.filter(marker => marker.category === selectedCategory)
  }, [markers, selectedCategory])

  const setCategory = useCallback((category: string) => {
    setSelectedCategory(category)
  }, [])

  return {
    filteredMarkers,
    selectedCategory,
    setCategory,
    categories,
  }
}