import type { MapMarker } from '@/components/map/types'

export interface ClusterMarker {
  id: string
  lat: number
  lng: number
  count: number
  markers: MapMarker[]
  title: string
  isCluster: true
}

export interface ClusteringOptions {
  gridSize: number // 클러스터 그리드 크기 (픽셀)
  maxZoom: number   // 클러스터링을 중단할 최대 줌 레벨
  minimumClusterSize: number // 클러스터로 묶을 최소 마커 수
}

export const DEFAULT_CLUSTERING_OPTIONS: ClusteringOptions = {
  gridSize: 60,
  maxZoom: 15,
  minimumClusterSize: 2
}

/**
 * 지도 마커들을 클러스터링합니다
 * @param markers 원본 마커 배열
 * @param zoom 현재 줌 레벨
 * @param options 클러스터링 옵션
 * @returns 클러스터된 마커들과 단일 마커들
 */
export function clusterMarkers(
  markers: MapMarker[], 
  zoom: number, 
  options: ClusteringOptions = DEFAULT_CLUSTERING_OPTIONS
): (MapMarker | ClusterMarker)[] {
  // 고줌 레벨에서는 클러스터링 비활성화
  if (zoom >= options.maxZoom) {
    return markers
  }

  // 마커가 적으면 클러스터링하지 않음
  if (markers.length <= options.minimumClusterSize) {
    return markers
  }

  const clusters: Map<string, MapMarker[]> = new Map()
  const gridSize = options.gridSize

  // 각 마커를 그리드에 할당
  markers.forEach(marker => {
    // 위경도를 그리드 좌표로 변환
    const gridX = Math.floor(marker.lat * 1000 / gridSize)
    const gridY = Math.floor(marker.lng * 1000 / gridSize)
    const gridKey = `${gridX},${gridY}`

    if (!clusters.has(gridKey)) {
      clusters.set(gridKey, [])
    }
    clusters.get(gridKey)!.push(marker)
  })

  const result: (MapMarker | ClusterMarker)[] = []

  // 각 그리드 셀을 처리
  clusters.forEach((markersInGrid, gridKey) => {
    if (markersInGrid.length >= options.minimumClusterSize) {
      // 클러스터 생성
      const avgLat = markersInGrid.reduce((sum, m) => sum + m.lat, 0) / markersInGrid.length
      const avgLng = markersInGrid.reduce((sum, m) => sum + m.lng, 0) / markersInGrid.length

      const clusterMarker: ClusterMarker = {
        id: `cluster-${gridKey}`,
        lat: avgLat,
        lng: avgLng,
        count: markersInGrid.length,
        markers: markersInGrid,
        title: `${markersInGrid.length}개 매체`,
        isCluster: true
      }
      
      result.push(clusterMarker)
    } else {
      // 단일 마커들 추가
      result.push(...markersInGrid)
    }
  })

  console.log('🔄 클러스터링 결과:', {
    원본마커수: markers.length,
    결과마커수: result.length,
    줄어든비율: `${Math.round((1 - result.length / markers.length) * 100)}%`,
    줌레벨: zoom
  })

  return result
}

/**
 * 뷰포트 내의 마커만 필터링합니다 (여백 포함)
 * @param markers 마커 배열
 * @param bounds 지도 경계
 * @param marginPercent 여백 비율 (기본 20%)
 * @returns 뷰포트 내의 마커들
 */
export function filterMarkersInViewport(
  markers: MapMarker[],
  bounds: {
    north: number
    south: number
    east: number
    west: number
  },
  marginPercent: number = 0.2
): MapMarker[] {
  // 뷰포트에 여백 추가 (부드러운 전환을 위해)
  const latMargin = (bounds.north - bounds.south) * marginPercent
  const lngMargin = (bounds.east - bounds.west) * marginPercent

  const expandedBounds = {
    north: bounds.north + latMargin,
    south: bounds.south - latMargin,
    east: bounds.east + lngMargin,
    west: bounds.west - lngMargin
  }

  return markers.filter(marker => 
    marker.lat >= expandedBounds.south &&
    marker.lat <= expandedBounds.north &&
    marker.lng >= expandedBounds.west &&
    marker.lng <= expandedBounds.east
  )
}

/**
 * 줌 레벨에 따른 동적 그리드 크기 계산
 */
export function getGridSizeByZoom(zoom: number): number {
  // 줌이 높을수록 작은 그리드 (더 세밀한 클러스터링)
  if (zoom <= 10) return 120  // 멀리서: 큰 클러스터
  if (zoom <= 13) return 80   // 중간: 보통 클러스터  
  if (zoom <= 15) return 40   // 가까이: 작은 클러스터
  return 20                   // 매우 가까이: 최소 클러스터
}