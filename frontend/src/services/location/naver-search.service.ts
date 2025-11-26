// 네이버 Local Search & Reverse Geocoding API Service

// 타입 정의
export interface LocalSearchResult {
  title: string
  address: string
  roadAddress: string
  mapx: string
  mapy: string
  category: string
  telephone?: string
}

export interface ReverseGeocodeResult {
  legalCode: string // 법정동코드
  adminCode: string // 행정동코드
  region: {
    sido: string // 시/도
    sigungu: string // 시/군/구
    dong: string // 동
  }
}

export interface LocationPreview {
  displayName: string
  displayAddress: string
  coordinates: { x: string; y: string }
  category?: string
}

export interface LocationDetail {
  // 화면 표시용
  displayAddress: string
  displayName: string

  // 백엔드 전송용
  legalCode: string
  adminCode: string
  region: ReverseGeocodeResult['region']

  // 추가 정보
  coordinates: { x: string; y: string }
  category?: string
}

/**
 * 좌표 변환: 네이버 지도 좌표(KATEC) → 경위도(WGS84)
 * mapx, mapy를 10^7로 나누면 경위도로 변환됨
 */
function convertToLatLng(mapx: string, mapy: string): string {
  const lng = Number(mapx) / 10000000
  const lat = Number(mapy) / 10000000
  return `${lng},${lat}`
}

/**
 * Step 1: 장소 검색 (미리보기)
 * Local Search API를 통해 장소 목록을 반환
 */
export async function searchLocationPreview(query: string): Promise<LocationPreview[]> {
  try {
    const response = await fetch(`/api/location/search?query=${encodeURIComponent(query)}`)

    if (!response.ok) {
      const errorData = await response.json()
      throw new Error(errorData.error || 'Local Search API 호출 실패')
    }

    const data = await response.json()
    const searchResults = data.items || []

    return searchResults.map((place: LocalSearchResult) => ({
      displayName: place.title.replace(/<\/?b>/g, ''), // HTML 태그 제거
      displayAddress: place.address,
      coordinates: { x: place.mapx, y: place.mapy },
      category: place.category,
    }))
  } catch (error) {
    console.error('Location preview search failed:', error)
    throw error
  }
}

/**
 * Step 2: 선택된 장소의 상세 정보 조회 (지연 로딩)
 * Reverse Geocoding API를 통해 법정동/행정동 코드 조회
 */
export async function getLocationDetail(preview: LocationPreview): Promise<LocationDetail> {
  try {
    // 좌표 변환
    const coords = convertToLatLng(preview.coordinates.x, preview.coordinates.y)

    // Reverse Geocoding API 호출
    const response = await fetch(`/api/location/geocode?coords=${encodeURIComponent(coords)}`)

    if (!response.ok) {
      const errorData = await response.json()
      throw new Error(errorData.error || 'Reverse Geocoding API 호출 실패')
    }

    const data = await response.json()
    const result = data.results?.[0]

    if (!result) {
      throw new Error('Reverse Geocoding 결과 없음')
    }

    return {
      displayAddress: preview.displayAddress,
      displayName: preview.displayName,
      legalCode: result.code.id,
      adminCode: result.code.mappingId,
      region: {
        sido: result.region.area1.name,
        sigungu: result.region.area2.name,
        dong: result.region.area3?.name || '',
      },
      coordinates: preview.coordinates,
      category: preview.category,
    }
  } catch (error) {
    console.error('Location detail loading failed:', error)
    throw error
  }
}

/**
 * 주소로부터 법정동코드를 직접 추출하는 간소화 함수
 * 매체 생성 시 locations 필드용
 */
export async function getLocationCodeFromAddress(address: string): Promise<string | null> {
  try {
    // 1. 먼저 주소를 검색하여 좌표 얻기
    const previews = await searchLocationPreview(address)
    if (previews.length === 0) {
      console.warn('주소 검색 결과 없음:', address)
      return null
    }

    // 2. 첫 번째 결과의 상세 정보 가져오기
    const detail = await getLocationDetail(previews[0])
    return detail.legalCode
  } catch (error) {
    console.error('주소에서 법정동코드 추출 실패:', error)
    return null
  }
}

/**
 * LocationDetail 객체에서 LocationCodeInputRequestType 형식으로 변환
 */
export function convertToLocationCodeInput(detail: LocationDetail): { location_code: string } {
  return {
    location_code: detail.legalCode
  }
}

/**
 * Geocoding API를 사용하여 상세 주소를 좌표와 법정동코드로 변환
 * @param address 상세 주소 (예: "서울시 강남구 테헤란로 152")
 * @returns 좌표, 법정동코드, 지역 정보
 */
export async function geocodeFullAddress(address: string): Promise<{
  address: string
  lat: string
  lon: string
  legalCode: string
  adminCode: string
  region: {
    sido: string
    sigungu: string
    dong: string
  }
} | null> {
  try {
    const response = await fetch(`/api/location/geocode-address?address=${encodeURIComponent(address)}`)

    if (!response.ok) {
      const errorData = await response.json()
      
      // 404는 주소를 찾을 수 없는 경우
      if (response.status === 404) {
        console.warn('주소를 찾을 수 없음:', address)
        return null
      }
      
      throw new Error(errorData.error || 'Geocoding API 호출 실패')
    }

    const data = await response.json()
    return data
  } catch (error) {
    console.error('주소 지오코딩 실패:', error)
    throw error
  }
}

/**
 * 여러 주소 검색 결과를 반환하는 함수
 * @param address 검색할 주소
 * @returns 주소 검색 결과 배열
 */
export async function searchMultipleAddresses(address: string): Promise<{
  address: string
  lat: string
  lon: string
  legalCode: string
  adminCode: string
  region: {
    sido: string
    sigungu: string
    dong: string
  }
}[]> {
  try {
    const response = await fetch(`/api/location/search-addresses?address=${encodeURIComponent(address)}`)

    if (!response.ok) {
      const errorData = await response.json()
      
      // 404는 주소를 찾을 수 없는 경우
      if (response.status === 404) {
        console.warn('검색 결과가 없음:', address)
        return []
      }
      
      throw new Error(errorData.error || '주소 검색 API 호출 실패')
    }

    const data = await response.json()
    return data.results || []
  } catch (error) {
    console.error('주소 검색 실패:', error)
    throw error
  }
}
