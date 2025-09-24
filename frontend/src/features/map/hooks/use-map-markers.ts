import { useState, useCallback, useMemo } from 'react'
import type { MapMarker, UseMapMarkersOptions, UseMapMarkersReturn } from '../types'

/**
 * 지도 마커 관리 훅
 *
 * @param options - 마커 관리 옵션
 * @returns 마커 상태 및 제어 함수
 */
export function useMapMarkers<T = any>(
  options: UseMapMarkersOptions<T>
): UseMapMarkersReturn {
  const { data, transform } = options
  const [selectedMarker, setSelectedMarker] = useState<MapMarker>()

  // 데이터를 마커로 변환
  const markers = useMemo(() => {
    if (!data) return []

    if (transform) {
      return data.map(transform)
    }

    // 기본 변환 (data가 이미 MapMarker 형태라고 가정)
    return data as unknown as MapMarker[]
  }, [data, transform])

  const selectMarker = useCallback((marker: MapMarker) => {
    setSelectedMarker(marker)
  }, [])

  const clearSelection = useCallback(() => {
    setSelectedMarker(undefined)
  }, [])

  return {
    markers,
    selectedMarker,
    selectMarker,
    clearSelection,
  }
}