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
 */
const extractImageUrl = (imageString: string | null): string | undefined => {
  if (!imageString) return undefined
  // URL 패턴 매칭 (http:// 또는 https://로 시작하는 URL)
  const urlMatch = imageString.match(/https?:\/\/[^\s)]+/)
  return urlMatch ? urlMatch[0] : undefined
}

/**
 * 전광판 데이터 정규화 함수
 * MediaListClient에서 사용하는 형식으로 변환
 */
export const normalizeBillboardData = (item: BillBoardListType) => ({
  id: String(item.media_id),
  name: item.name,
  category: 'billboard' as const,
  imageUrl: extractImageUrl(item.image),
  price: item.min_price,
  priceUnit: item.period_type === '월' ? ('month' as const) : ('week' as const),
  availability: 'available' as const,
  location: {
    address:
      `${item.location.city || ''} ${item.location.district || ''} ${item.location.town || ''}`.trim(),
    city: item.location.city || undefined,
    district: item.location.district || undefined,
    dong: item.location.town || undefined,
    lat: item.lat ? Number(item.lat) || 0 : 0, // 안전한 숫자 변환 (null/undefined/빈문자열 처리)
    lng: item.lon ? Number(item.lon) || 0 : 0, // 안전한 숫자 변환 (null/undefined/빈문자열 처리)
  },
  specifications: {},
  exposureInfo: `최소 ${item.period_value}${item.period_type}`,
  isBookmarked: item.is_bookmarked,
})

/**
 * 엘리베이터 데이터 정규화 함수
 */
export const normalizeElevatorData = (item: ElevatorListType) => ({
  id: String(item.media_id),
  name: item.name,
  category: 'apartment' as const,
  imageUrl: extractImageUrl(item.image),
  price: item.min_price,
  priceUnit: item.period_type === '월' ? ('month' as const) : ('week' as const),
  availability: 'available' as const,
  location: {
    address: item.location
      ? `${item.location.city || ''} ${item.location.district || ''} ${item.location.town || ''}`.trim()
      : '',
    city: item.location?.city || undefined,
    district: item.location?.district || undefined,
    dong: item.location?.town || undefined,
    lat: typeof item.lat === 'number' ? item.lat : Number(item.lat), // 안전한 숫자 변환
    lng: typeof item.lon === 'number' ? item.lon : Number(item.lon), // 안전한 숫자 변환
  },
  specifications: {},
  exposureInfo: `최소 ${item.period_value}${item.period_type}`,
  isBookmarked: item.is_bookmarked || false,
  isPackage: item.is_package, // 엘리베이터 전용 필드
})

/**
 * 지하철 데이터 정규화 함수 (TODO: 실제 타입으로 구현)
 */
export const normalizeSubwayData = (item: any) => {
  console.warn('지하철 데이터 정규화 미구현')
  // 임시로 전광판과 동일한 구조로 처리
  return normalizeBillboardData(item)
}

/**
 * 버스정류장 데이터 정규화 함수 (단일 상품 & 패키지 상품)
 */
export const normalizeBusStopData = (item: BusADListType | BusPKGListType) => {
  // 버스 정류장 위치 정보를 주소로 변환
  let firstLocation: BusStopLocationType | undefined = undefined
  let address = ''

  if (
    'bus_stop_locations' in item &&
    Array.isArray(item.bus_stop_locations) &&
    item.bus_stop_locations.length > 0
  ) {
    const location = item.bus_stop_locations[0]
    if (typeof location === 'object' && location !== null && 'city' in location) {
      firstLocation = location as BusStopLocationType
      address =
        `${firstLocation.city || ''} ${firstLocation.district || ''} ${firstLocation.town || ''}`.trim()
    }
  }

  // 좌표 추출 (단일 상품만 lat/lon 있음)
  const hasCoordinates = 'lat' in item && 'lon' in item
  const lat = hasCoordinates ? Number((item as BusADListType).lat) || 0 : 0
  const lng = hasCoordinates ? Number((item as BusADListType).lon) || 0 : 0

  return {
    id: String(item.media_id),
    name: item.name,
    category: 'busStop' as const,
    imageUrl: extractImageUrl(item.image),
    price: item.min_price,
    priceUnit: item.period_type === '월' ? ('month' as const) : ('week' as const),
    availability: 'available' as const,
    location: {
      address: address || '',
      city: firstLocation?.city,
      district: firstLocation?.district,
      dong: firstLocation?.town,
      lat,
      lng,
    },
    specifications: {},
    exposureInfo: `최소 ${item.period_value}${item.period_type}`,
    isBookmarked: item.is_bookmarked,
    isPackage: item.is_package || false,
  }
}

/**
 * 타입별 정규화 함수 맵
 */
export const normalizers: Record<MediaCategory, (data: any) => any> = {
  billboard: normalizeBillboardData,
  apartment: normalizeElevatorData,
  subway: normalizeSubwayData,
  busStop: normalizeBusStopData,
  all: normalizeBillboardData, // 기본값
}

/**
 * 미디어 리스트 맵 형식으로 변환
 */
export const normalizeToMapFormat = (media: ReturnType<typeof normalizeBillboardData>) => ({
  media_id: Number(media.id),
  name: media.name,
  latitude:
    typeof media.location.lat === 'number' ? media.location.lat : Number(media.location.lat) || 0,
  longitude:
    typeof media.location.lng === 'number' ? media.location.lng : Number(media.location.lng) || 0,
  media_types: [{ name: media.category }],
  daily_impressions: media.exposureInfo
    ? parseInt(media.exposureInfo.match(/\d+/)?.[0] || '0') * 100
    : undefined,
})
