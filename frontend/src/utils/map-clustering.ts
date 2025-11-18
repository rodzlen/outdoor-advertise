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
  clusterRadius: number // 클러스터 반경 (픽셀)
  minimumClusterSize: number // 클러스터로 묶을 최소 마커 수
}

export const DEFAULT_CLUSTERING_OPTIONS: ClusteringOptions = {
  clusterRadius: 60,
  minimumClusterSize: 2
}

/**
 * 두 좌표 간의 거리를 계산합니다 (Haversine formula)
 * @param lat1 첫 번째 위도
 * @param lng1 첫 번째 경도
 * @param lat2 두 번째 위도
 * @param lng2 두 번째 경도
 * @returns 거리 (미터)
 */
function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371e3 // 지구 반지름 (미터)
  const φ1 = lat1 * Math.PI / 180
  const φ2 = lat2 * Math.PI / 180
  const Δφ = (lat2 - lat1) * Math.PI / 180
  const Δλ = (lng2 - lng1) * Math.PI / 180

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))

  return R * c // 미터 단위 거리
}

/**
 * 줌 레벨에 따라 픽셀을 실제 거리로 변환합니다
 * @param pixels 픽셀 수
 * @param zoom 줌 레벨
 * @returns 실제 거리 (미터)
 */
function pixelsToMeters(pixels: number, zoom: number): number {
  // 줌 레벨에 따른 미터/픽셀 비율 (대략적인 값)
  const metersPerPixel = 156543.03392 * Math.cos(37.5665 * Math.PI / 180) / Math.pow(2, zoom)
  return pixels * metersPerPixel
}

/**
 * 지도 마커들을 거리 기반으로 클러스터링합니다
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
  // 마커가 적으면 클러스터링하지 않음
  if (markers.length <= options.minimumClusterSize) {
    return markers
  }

  const clusterRadius = pixelsToMeters(options.clusterRadius, zoom)
  const processedMarkers = new Set<number>()
  const result: (MapMarker | ClusterMarker)[] = []

  for (let i = 0; i < markers.length; i++) {
    if (processedMarkers.has(i)) continue

    const currentMarker = markers[i]
    const nearbyMarkers: MapMarker[] = [currentMarker]
    processedMarkers.add(i)

    // 현재 마커 주변의 다른 마커들 찾기
    for (let j = i + 1; j < markers.length; j++) {
      if (processedMarkers.has(j)) continue

      const otherMarker = markers[j]
      const distance = calculateDistance(
        currentMarker.lat, currentMarker.lng,
        otherMarker.lat, otherMarker.lng
      )

      if (distance <= clusterRadius) {
        nearbyMarkers.push(otherMarker)
        processedMarkers.add(j)
      }
    }

    // 클러스터 생성 여부 결정
    if (nearbyMarkers.length >= options.minimumClusterSize) {
      // 클러스터 생성
      const avgLat = nearbyMarkers.reduce((sum, m) => sum + m.lat, 0) / nearbyMarkers.length
      const avgLng = nearbyMarkers.reduce((sum, m) => sum + m.lng, 0) / nearbyMarkers.length

      const clusterMarker: ClusterMarker = {
        id: `cluster-${i}-${nearbyMarkers.length}`,
        lat: avgLat,
        lng: avgLng,
        count: nearbyMarkers.length,
        markers: nearbyMarkers,
        title: `${nearbyMarkers.length}개 매체`,
        isCluster: true
      }
      
      result.push(clusterMarker)
    } else {
      // 단일 마커 추가
      result.push(...nearbyMarkers)
    }
  }

  console.log('🔄 거리기반 클러스터링 결과:', {
    원본마커수: markers.length,
    결과마커수: result.length,
    줄어든비율: `${Math.round((1 - result.length / markers.length) * 100)}%`,
    줌레벨: zoom,
    클러스터반경: `${Math.round(clusterRadius)}m`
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
 * 줌 레벨에 따른 동적 클러스터 반경 계산
 */
export function getClusterRadiusByZoom(zoom: number): number {
  // 줌이 높을수록 작은 반경 (더 세밀한 클러스터링)
  if (zoom <= 10) return 100  // 멀리서: 큰 클러스터 (100픽셀)
  if (zoom <= 13) return 80   // 중간: 보통 클러스터 (80픽셀) 
  if (zoom <= 15) return 60   // 가까이: 작은 클러스터 (60픽셀)
  return 40                   // 매우 가까이: 최소 클러스터 (40픽셀)
}