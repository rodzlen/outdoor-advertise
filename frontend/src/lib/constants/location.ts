/**
 * 위치 관련 상수 정의
 * 프로젝트 전체에서 사용되는 기본 위치 좌표 및 설정
 */

export const DEFAULT_LOCATIONS = {
  // 주요 지역 좌표
  GANGNAM_STATION: {
    lat: 37.498,
    lng: 127.028,
    name: '강남역',
    address: '서울특별시 강남구 강남대로 396',
    zoom: 15
  },
  SEOUL_CITY_HALL: {
    lat: 37.5665,
    lng: 126.9780,
    name: '서울시청',
    address: '서울특별시 중구 세종대로 110',
    zoom: 15
  },
  HONGDAE: {
    lat: 37.557,
    lng: 126.925,
    name: '홍대입구역',
    address: '서울특별시 마포구 양화로 160',
    zoom: 15
  },
  COEX: {
    lat: 37.512,
    lng: 127.059,
    name: '코엑스',
    address: '서울특별시 강남구 영동대로 513',
    zoom: 15
  },
  MYEONGDONG: {
    lat: 37.563,
    lng: 126.985,
    name: '명동',
    address: '서울특별시 중구 명동길',
    zoom: 15
  },
  // 서울 중심점 (전체 지도 표시 시)
  SEOUL_CENTER: {
    lat: 37.5665,
    lng: 126.9780,
    name: '서울',
    address: '서울특별시',
    zoom: 11
  },
  // 대한민국 중심점
  KOREA_CENTER: {
    lat: 36.5,
    lng: 127.5,
    name: '대한민국',
    address: '대한민국',
    zoom: 7
  }
} as const

// 기본 지도 설정
export const MAP_DEFAULTS = {
  MIN_ZOOM: 7,
  MAX_ZOOM: 18,
  DEFAULT_ZOOM: 11,
  DETAIL_ZOOM: 15,
  LIST_ZOOM: 13,
} as const

// 컨텍스트별 기본 위치 타입
export type LocationContext = 'map' | 'detail' | 'list' | 'search' | 'campaign'

/**
 * 컨텍스트에 따른 기본 위치 반환
 * @param context - 사용 컨텍스트
 * @returns 기본 위치 객체
 */
export const getDefaultLocation = (context?: LocationContext) => {
  switch(context) {
    case 'map':
      return DEFAULT_LOCATIONS.SEOUL_CENTER
    case 'list':
      return DEFAULT_LOCATIONS.GANGNAM_STATION
    case 'search':
      return DEFAULT_LOCATIONS.SEOUL_CENTER
    case 'campaign':
      return DEFAULT_LOCATIONS.SEOUL_CENTER
    case 'detail':
      return DEFAULT_LOCATIONS.GANGNAM_STATION
    default:
      return DEFAULT_LOCATIONS.SEOUL_CENTER
  }
}

/**
 * 위치 데이터가 유효한지 검증
 * @param lat - 위도
 * @param lng - 경도
 * @returns 유효 여부
 */
export const isValidLocation = (lat: number, lng: number): boolean => {
  // 대한민국 위도/경도 범위
  const KOREA_BOUNDS = {
    MIN_LAT: 33.0,
    MAX_LAT: 39.0,
    MIN_LNG: 124.0,
    MAX_LNG: 132.0
  }

  return (
    lat >= KOREA_BOUNDS.MIN_LAT &&
    lat <= KOREA_BOUNDS.MAX_LAT &&
    lng >= KOREA_BOUNDS.MIN_LNG &&
    lng <= KOREA_BOUNDS.MAX_LNG
  )
}

/**
 * 여러 위치의 중심점 계산
 * @param locations - 위치 배열
 * @returns 중심점 좌표
 */
export const getCenterLocation = (locations: Array<{ lat: number; lng: number }>) => {
  if (locations.length === 0) {
    return getDefaultLocation('map')
  }

  const sumLat = locations.reduce((sum, loc) => sum + loc.lat, 0)
  const sumLng = locations.reduce((sum, loc) => sum + loc.lng, 0)

  return {
    lat: sumLat / locations.length,
    lng: sumLng / locations.length
  }
}