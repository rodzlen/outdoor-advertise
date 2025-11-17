export type MediaCategory = 'all' | 'billboard' | 'subway' | 'busStop' | 'apartment'

export interface DeliveryOption {
  id: string
  name: string
  description: string
  price: number
  priceUnit: 'day' | 'week' | 'month'
}

export interface SubwayMediaOption {
  id: string
  name: string  // "B1", "B2", "B3" 등
  location: string  // "대합실", "승강장", "환승통로" 등
  price: number
  priceUnit: 'day' | 'week' | 'month'
}

export interface PackageMediaOption {
  id: string
  name: string  // "정류장", "건물" 등
  location: {
    address: string
    lat: number
    lng: number
  }
  price: number
  priceUnit: 'day' | 'week' | 'month'
}

export interface Media {
  id: string
  uri?: string
  name: string
  category: MediaCategory
  location: {
    lat: number
    lng: number
    address: string
    district?: string
    city?: string
    dong?: string
  }
  price: number
  priceUnit: 'day' | 'week' | 'month'
  availability: 'available' | 'booked' | 'maintenance'
  imageUrl?: string
  // 기간 정보 추가
  periodType?: '개월' | '주'
  periodValue?: number
  specifications: {
    width?: number
    height?: number
    resolution?: string
    format?: string
    device?: string      // 장치 개수 (버스/엘리베이터)
    surface?: string     // 면 수 (버스)
    totalCount?: string  // 전체 구조물 수
    spec?: string        // 상세 사양
  }
  exposureInfo?: string  // e.g., "20초 (1일 100회)"
  rating?: number
  tags?: string[]
  description?: string  // 매체 설명
  detailInfo?: string  // 상세 정보
  images?: string[]  // 이미지 갤러리
  deliveryOptions?: DeliveryOption[]  // 일반 매체용 송출 옵션
  mediaOptions?: SubwayMediaOption[] | PackageMediaOption[]  // 지하철/패키지용 매체 옵션
  createdAt?: string  // 생성일
  updatedAt?: string  // 수정일
  isBookmarked?: boolean  // 북마크 여부
  isPackage?: boolean     // 패키지 매체 여부
  options?: any[]         // 원본 API 옵션 데이터 (버스정류장용)
}

export interface MediaType {
  id: MediaCategory
  title: string
  description?: string
  imageUrl: string
  displayOrder: number
}
