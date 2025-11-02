import { Media, MediaCategory } from '@/types/entities/media'

// Mock media data
// TODO: mockDb.ts에서 전체 데이터 마이그레이션 필요
export const MOCK_MEDIA_LIST: Media[] = [
  {
    id: '1',
    name: '강남역 대형 전광판',
    category: 'billboard' as MediaCategory,
    location: {
      lat: 37.498,
      lng: 127.028,
      address: '서울특별시 강남구 강남대로 396',
      district: '강남구',
      city: '서울특별시',
      dong: '역삼동',
    },
    price: 250000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2025-01-15T00:00:00Z',
    specifications: {
      width: 20,
      height: 10,
      resolution: '4K',
      format: 'LED',
    },
    exposureInfo: '20초 (1일 100회)',
    rating: 4.8,
    tags: ['프리미엄', '대형', '교통요지'],
    description: '강남역 사거리 교차로에 위치한 초대형 LED 전광판으로, 하루 평균 50만명의 유동인구가 지나가는 서울 최고의 프리미엄 광고 매체입니다.',
    detailInfo: '화면 크기: 20m × 10m\n해상도: 4K UHD (3840×2160)\n운영 시간: 06:00 - 24:00\n위치: 강남역 2번 출구 앞 교차로',
    deliveryOptions: [
      { id: 'd1-1', name: '60초', description: '1일 50회 송출', price: 250000000, priceUnit: 'month' },
      { id: 'd1-2', name: '30초', description: '1일 80회 송출', price: 180000000, priceUnit: 'month' },
      { id: 'd1-3', name: '15초', description: '1일 120회 송출', price: 120000000, priceUnit: 'month' },
    ],
  },
  {
    id: '2',
    name: '홍대입구역 디지털 사이니지',
    category: 'subway' as MediaCategory,
    location: {
      lat: 37.557,
      lng: 126.925,
      address: '서울특별시 마포구 양화로 160',
      district: '마포구',
      city: '서울특별시',
      dong: '서교동',
    },
    price: 45000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    images: [
      '/image/광고예제-1.png',
      '/image/광고예제-2.png',
      '/image/광고예제-3.png',
    ],
    specifications: {
      width: 5,
      height: 3,
      resolution: 'FHD',
      format: 'LCD',
    },
    exposureInfo: '15초 (1일 80회)',
    rating: 4.5,
    tags: ['젊은층', '유동인구 많음', '문화지역'],
    description: '홍대의 핵심 지하철역에 위치한 디지털 사이니지로, 2호선, 공항철도, 경의중앙선 환승역으로 하루 30만명 이상의 승객에게 노출됩니다.',
    detailInfo: '지하철 2호선, 공항철도, 경의중앙선 환승역\n위치별 다양한 매체 옵션 제공\n평일 30만명, 주말 35만명 승강객',
    mediaOptions: [
      { id: 's2-1', name: 'B1', location: '대합실 벽면', price: 45000000, priceUnit: 'month' },
      { id: 's2-2', name: 'B2', location: '승강장 스크린도어', price: 80000000, priceUnit: 'month' },
      { id: 's2-3', name: 'B3', location: '환승통로 전광판', price: 100000000, priceUnit: 'month' },
      { id: 's2-4', name: 'B4', location: '에스켈레이터 벽면', price: 55000000, priceUnit: 'month' },
      { id: 's2-5', name: 'B5', location: '출입구 디지털 사이니지', price: 120000000, priceUnit: 'month' },
    ],
  },
]

// Helper function to get media by ID
export const getMockMediaById = (id: string): Media | undefined => {
  return MOCK_MEDIA_LIST.find(m => m.id === id)
}

// Helper function to get media by IDs
export const getMockMediaByIds = (ids: string[]): Media[] => {
  return MOCK_MEDIA_LIST.filter(m => ids.includes(m.id))
}
