import type { MediaCategory } from '@/types/entities'
import type {
  BillBoardListType,
  ElevatorListType,
  BusADListType,
  BusPKGListType,
  BusStopLocationType,
} from '@/generated/swagger/@types/data-contracts'

/**
 * 이미지 URL 추출 유틸리티
 * 한글 문자가 포함된 URL 경로를 올바르게 인코딩합니다.
 */
const extractImageUrl = (imageString: string | null): string | undefined => {
  if (!imageString) return undefined
  
  // 이미 완전한 URL인 경우 (http:// 또는 https://로 시작)
  if (imageString.startsWith('http://') || imageString.startsWith('https://')) {
    try {
      // URL을 파싱하여 각 부분을 올바르게 인코딩
      const url = new URL(imageString)
      
      // 경로의 각 세그먼트를 개별적으로 인코딩 (빈 세그먼트 제외)
      const pathSegments = url.pathname.split('/').map(segment => {
        if (!segment) return segment // 빈 문자열은 그대로 유지
        
        // 이미 인코딩된 부분이 있는지 확인
        if (segment.includes('%')) {
          try {
            // 디코딩 후 재인코딩하여 중복 인코딩 방지
            const decoded = decodeURIComponent(segment)
            return encodeURIComponent(decoded)
          } catch {
            // 디코딩 실패시 그대로 인코딩
            return encodeURIComponent(segment)
          }
        } else {
          // 인코딩되지 않은 경우 바로 인코딩
          return encodeURIComponent(segment)
        }
      })
      
      url.pathname = pathSegments.join('/')
      return url.toString()
    } catch {
      // URL 파싱 실패시 원본 반환
      return imageString
    }
  }
  
  // URL이 아닌 경우 URL 패턴 매칭으로 추출
  const urlMatch = imageString.match(/https?:\/\/[^\s)]+/)
  return urlMatch ? urlMatch[0] : undefined
}

/**
 * 전광판 데이터 정규화 함수
 * MediaListClient에서 사용하는 형식으로 변환
 */
export const normalizeBillboardData = (item: any) => {
  // 새로운 coordinates 배열에서 첫 번째 좌표 추출
  const primaryCoordinate = item.coordinates?.[0] || { lat: 0, lon: 0, address: '' }
  
  return {
    id: String(item.media_id),
    name: item.name,
    category: 'billboard' as const,
    imageUrl: extractImageUrl(item.image),
    price: item.min_option?.price || item.min_price || 0,
    priceUnit: (item.period_type === '월' || item.period_type === '개월') ? ('month' as const) : ('week' as const),
    availability: 'available' as const,
    location: {
      address: primaryCoordinate.address || 
        `${item.location?.city || ''} ${item.location?.district || ''} ${item.location?.town || ''}`.trim(),
      city: item.location?.city || undefined,
      district: item.location?.district || undefined,
      dong: item.location?.town || undefined,
      lat: typeof primaryCoordinate.lat === 'number' ? primaryCoordinate.lat : Number(primaryCoordinate.lat) || 0,
      lng: typeof primaryCoordinate.lon === 'number' ? primaryCoordinate.lon : Number(primaryCoordinate.lon) || 0,
    },
    specifications: {},
    exposureInfo: `최소 ${item.period_value}${item.period_type}`,
    isBookmarked: item.is_bookmarked,
    // 새로운 필드: 복수 좌표 지원
    coordinates: item.coordinates || [],
    isMultiLocation: item.coordinates?.length > 1,
  }
}

/**
 * 엘리베이터 데이터 정규화 함수
 */
export const normalizeElevatorData = (item: any) => {
  // coordinates 배열이 있는지 확인 (새로운 구조)
  const primaryCoordinate = item.coordinates?.[0] || { 
    lat: item.lat || 0, 
    lon: item.lon || 0, 
    address: '' 
  }
  
  // location 배열에서 위치 정보 조합 (패키지 상품용)
  let locationText = ''
  if (item.location && Array.isArray(item.location) && item.location.length > 0) {
    // 패키지 상품: location 배열을 문자열로 조합
    const locations = item.location.map((loc: any) => {
      const parts = [loc.city, loc.district, loc.town].filter(Boolean)
      return parts.join(' ')
    }).filter(Boolean)
    
    if (locations.length > 0) {
      if (locations.length === 1) {
        locationText = locations[0]
      } else if (locations.length <= 3) {
        locationText = locations.join(', ')
      } else {
        locationText = `${locations.slice(0, 2).join(', ')} 외 ${locations.length - 2}곳`
      }
    }
  } else if (item.location && typeof item.location === 'object') {
    // 단일 상품: 기존 location 객체 처리
    locationText = `${item.location.city || ''} ${item.location.district || ''} ${item.location.town || ''}`.trim()
  }
  
  return {
    id: String(item.media_id),
    name: item.name,
    category: 'apartment' as const,
    imageUrl: extractImageUrl(item.image),
    price: item.min_option?.price || item.min_price || 0,
    priceUnit: (item.period_type === '월' || item.period_type === '개월') ? ('month' as const) : ('week' as const),
    availability: 'available' as const,
    location: {
      address: primaryCoordinate.address || locationText,
      city: Array.isArray(item.location) ? item.location[0]?.city : item.location?.city,
      district: Array.isArray(item.location) ? item.location[0]?.district : item.location?.district,
      dong: Array.isArray(item.location) ? item.location[0]?.town : item.location?.town,
      lat: typeof primaryCoordinate.lat === 'number' ? primaryCoordinate.lat : Number(primaryCoordinate.lat) || 0,
      lng: typeof primaryCoordinate.lon === 'number' ? primaryCoordinate.lon : Number(primaryCoordinate.lon) || 0,
    },
    specifications: {},
    exposureInfo: `최소 ${item.period_value}${item.period_type}`,
    isBookmarked: item.is_bookmarked || false,
    isPackage: item.is_package, // 엘리베이터 전용 필드
    // 새로운 필드: 복수 좌표 지원
    coordinates: item.coordinates || [],
    isMultiLocation: item.coordinates?.length > 1,
  }
}


/**
 * 버스정류장 데이터 정규화 함수 (단일 상품 & 패키지 상품)
 */
export const normalizeBusStopData = (item: any) => {
  // 버스 정류장 위치 정보를 주소로 변환
  let firstLocation: BusStopLocationType | undefined = undefined
  let address = ''

  if (
    'bus_stop_locations' in item &&
    Array.isArray(item.bus_stop_locations) &&
    item.bus_stop_locations.length > 0
  ) {
    // 모든 bus_stop_locations 처리 (패키지 상품용)
    const locations = item.bus_stop_locations.map((loc: any) => {
      if (typeof loc === 'object' && loc !== null && 'city' in loc) {
        const parts = [loc.city, loc.district, loc.town].filter(Boolean)
        return parts.join(' ')
      }
      return ''
    }).filter(Boolean)
    
    if (locations.length > 0) {
      if (locations.length === 1) {
        address = locations[0]
      } else if (locations.length <= 3) {
        address = locations.join(', ')
      } else {
        address = `${locations.slice(0, 2).join(', ')} 외 ${locations.length - 2}곳`
      }
      
      // 첫 번째 위치 정보 유지 (기존 호환성)
      const firstLoc = item.bus_stop_locations[0]
      if (typeof firstLoc === 'object' && firstLoc !== null && 'city' in firstLoc) {
        firstLocation = firstLoc as BusStopLocationType
      }
    }
  }

  // 좌표 추출 (새로운 coordinates 배열 우선, 기존 lat/lon 호환)
  let primaryCoordinate = { lat: 0, lon: 0, address: '' }
  let coordinates: Array<any> = []

  if (item.coordinates && Array.isArray(item.coordinates)) {
    // 새로운 구조: coordinates 배열
    coordinates = item.coordinates
    primaryCoordinate = item.coordinates[0] || primaryCoordinate
  } else if (item.bus_station_info && Array.isArray(item.bus_station_info)) {
    // 패키지 상품: bus_station_info 배열에서 좌표 추출
    coordinates = item.bus_station_info.map((station: any) => ({
      lat: typeof station.lat === 'number' ? station.lat : Number(station.lat) || 0,
      lon: typeof station.lon === 'number' ? station.lon : Number(station.lon) || 0,
      address: station.name || '',
    }))
    primaryCoordinate = coordinates[0] || primaryCoordinate
  } else if ('lat' in item && 'lon' in item) {
    // 기존 구조: 단일 lat/lon
    primaryCoordinate = {
      lat: typeof item.lat === 'number' ? item.lat : Number(item.lat) || 0,
      lon: typeof item.lon === 'number' ? item.lon : Number(item.lon) || 0,
      address: '',
    }
    coordinates = [primaryCoordinate]
  }

  return {
    id: String(item.media_id),
    name: item.name,
    category: 'busStop' as const,
    imageUrl: extractImageUrl(item.image),
    price: item.min_option?.price || item.min_price || 0,
    priceUnit: (item.period_type === '월' || item.period_type === '개월') ? ('month' as const) : ('week' as const),
    availability: 'available' as const,
    location: {
      address: primaryCoordinate.address || address || '',
      city: firstLocation?.city,
      district: firstLocation?.district,
      dong: firstLocation?.town,
      lat: primaryCoordinate.lat,
      lng: primaryCoordinate.lon,
    },
    specifications: {},
    exposureInfo: `최소 ${item.period_value}${item.period_type}`,
    isBookmarked: item.is_bookmarked,
    isPackage: item.is_package || false,
    // 새로운 필드: 복수 좌표 지원
    coordinates: coordinates,
    isMultiLocation: coordinates.length > 1,
  }
}

/**
 * 타입별 정규화 함수 맵
 */
export const normalizers: Record<MediaCategory, (data: any) => any> = {
  billboard: normalizeBillboardData,
  apartment: normalizeElevatorData,
  busStop: normalizeBusStopData,
  all: normalizeBillboardData, // 기본값
}

/**
 * 미디어 리스트 맵 형식으로 변환 (여러 좌표 지원)
 */
export const normalizeToMapFormat = (media: ReturnType<typeof normalizeBillboardData>) => {
  // coordinates 배열이 있으면 각 좌표마다 별도 마커 생성
  if (media.coordinates && media.coordinates.length > 0) {
    return media.coordinates.map((coord: any) => ({
      media_id: Number(media.id),
      name: media.name,
      latitude: typeof coord.lat === 'number' ? coord.lat : Number(coord.lat) || 0,
      longitude: typeof coord.lon === 'number' ? coord.lon : Number(coord.lon) || 0,
      media_types: [{ name: media.category }],
    }))
  }
  
  // 기존 방식: 단일 좌표 (호환성 유지)
  return [{
    media_id: Number(media.id),
    name: media.name,
    latitude:
      typeof media.location.lat === 'number' ? media.location.lat : Number(media.location.lat) || 0,
    longitude:
      typeof media.location.lng === 'number' ? media.location.lng : Number(media.location.lng) || 0,
    media_types: [{ name: media.category }],
  }]
}
