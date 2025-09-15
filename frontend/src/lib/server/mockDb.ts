import 'server-only'

// 타입 정의
export interface Campaign {
  id: string
  name: string
  status: 'draft' | 'active' | 'completed'
  budget: number
  advertiserType: 'enterprise' | 'local'
  startDate: string
  endDate: string
  description?: string
  objectives?: string[]
  targetAudience?: string
  createdAt: string
  updatedAt: string
}

export interface Media {
  id: string
  name: string
  type: 'digital' | 'outdoor' | 'transit' | 'indoor'
  category?: MediaCategory
  location: {
    lat: number
    lng: number
    address: string
    district?: string
    city?: string
  }
  price: number
  priceUnit: 'day' | 'week' | 'month'
  availability: 'available' | 'booked' | 'maintenance'
  imageUrl?: string
  specifications: {
    width?: number
    height?: number
    resolution?: string
    format?: string
  }
  impressions?: number
  exposureInfo?: string  // e.g., "20초 (1일 100회)"
  rating?: number
  tags?: string[]
}

export interface User {
  id: string
  email: string
  name: string
  company?: string
  type: 'enterprise' | 'local' | 'admin'
  createdAt: string
}

export interface Bookmark {
  id: string
  userId: string
  mediaId: string
  createdAt: string
}

// AI 캠페인 리포트 타입
export interface AICampaignReport {
  id: string
  campaignId?: string
  campaignName: string
  status: 'planning' | 'inquiring' | 'active' | 'completed'
  userPrompt: string
  conditions: {
    region: string[]
    period: {
      startDate: string
      endDate: string
    }
    budget: number
  }
  aiAnalysis: {
    summary: string
    targetAnalysis: string
    recommendationReason: string
    expectedEffect: string
    createdAt: string
  }
  recommendedMedia: {
    mediaId: string
    quantity: number  // months
    reason: string
  }[]
  totalAmount: number
  createdAt: string
  updatedAt: string
}

// 매체 카테고리 타입
export type MediaCategory = 'all' | 'billboard' | 'subway' | 'busStop' | 'apartment'

// Enterprise Campaign Draft for wizard submissions
export interface EnterpriseCampaignDraft {
  id: string
  adRange: {
    startDate: string
    endDate: string
    totalBudget: number
    dailyBudget?: number
  }
  duration: number // months (1-12)
  budget: number
  aiPrompt: string
  createdAt: string
  userId?: string
  // Additional wizard data
  companyName?: string
  businessType?: string
  contactInfo?: {
    email: string
    phone: string
    manager: string
  }
  locationSelection?: {
    selectedAreas: string[]
    coordinates?: {
      lat: number
      lng: number
      radius?: number
    }
    priority?: 'high' | 'medium' | 'low'
    specificMediaIds?: string[]
  }
  targetAudience?: {
    ageRange: {
      min: number
      max: number
    }
    gender: 'all' | 'male' | 'female'
    interests: string[]
    occupations?: string[]
    incomeLevel?: 'low' | 'middle' | 'high' | 'premium'
  }
  content?: {
    title: string
    description: string
    mainMessage: string
    subMessage?: string
    callToAction?: string
    mediaAssets: {
      type: 'image' | 'video'
      url: string
      alt?: string
    }[]
    brandLogo?: {
      url: string
      alt: string
    }
  }
  status: 'draft' | 'submitted' | 'processing' | 'completed'
  // AI Analysis results (populated after submission)
  aiAnalysis?: {
    recommendations: string[]
    suggestedMediaIds: string[]
    estimatedReach: number
    confidenceScore: number
    optimizationTips: string[]
    processedAt: string
  }
}

// HMR 대응 글로벌 메모리 DB
const globalForDb = globalThis as unknown as {
  __db: {
    campaigns: Campaign[]
    media: Media[]
    users: User[]
    bookmarks: Bookmark[]
    enterpriseCampaignDrafts: EnterpriseCampaignDraft[]
    aiCampaignReports: AICampaignReport[]
  }
}

// 시드 데이터
const seedCampaigns = (): Campaign[] => [
  {
    id: '1',
    name: '여름 프로모션 캠페인',
    status: 'active',
    budget: 5000000,
    advertiserType: 'enterprise',
    startDate: '2024-07-01',
    endDate: '2024-08-31',
    description: '여름 시즌 신제품 홍보를 위한 대규모 캠페인',
    objectives: ['브랜드 인지도 향상', '신제품 홍보', '매출 증대'],
    targetAudience: '20-40대 도시 거주자',
    createdAt: '2024-01-15T00:00:00Z',
    updatedAt: '2024-01-15T00:00:00Z',
  },
  {
    id: '2',
    name: '강남 지역 타겟 광고',
    status: 'draft',
    budget: 2000000,
    advertiserType: 'local',
    startDate: '2024-06-01',
    endDate: '2024-06-30',
    description: '강남 지역 신규 매장 오픈 홍보',
    objectives: ['지역 인지도 향상', '신규 고객 유치'],
    targetAudience: '강남 지역 직장인',
    createdAt: '2024-01-14T00:00:00Z',
    updatedAt: '2024-01-14T00:00:00Z',
  },
  {
    id: '3',
    name: '전국 브랜드 캠페인',
    status: 'completed',
    budget: 10000000,
    advertiserType: 'enterprise',
    startDate: '2024-01-01',
    endDate: '2024-03-31',
    description: '1분기 전국 단위 브랜드 인지도 캠페인',
    objectives: ['브랜드 인지도 향상', '시장 점유율 확대'],
    targetAudience: '전국 20-50대',
    createdAt: '2023-12-01T00:00:00Z',
    updatedAt: '2024-04-01T00:00:00Z',
  },
]

const seedMedia = (): Media[] => [
  {
    id: '1',
    name: '강남역 대형 전광판',
    type: 'digital',
    category: 'billboard',
    location: {
      lat: 37.498,
      lng: 127.028,
      address: '서울특별시 강남구 강남대로 396',
      district: '강남구',
      city: '서울특별시',
    },
    price: 3000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 20,
      height: 10,
      resolution: '4K',
      format: 'LED',
    },
    impressions: 500000,
    exposureInfo: '20초 (1일 100회)',
    rating: 4.8,
    tags: ['프리미엄', '대형', '교통요지'],
  },
  {
    id: '2',
    name: '홍대입구역 디지털 사이니지',
    type: 'digital',
    category: 'subway',
    location: {
      lat: 37.557,
      lng: 126.925,
      address: '서울특별시 마포구 양화로 160',
      district: '마포구',
      city: '서울특별시',
    },
    price: 2000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 5,
      height: 3,
      resolution: 'FHD',
      format: 'LCD',
    },
    impressions: 300000,
    exposureInfo: '15초 (1일 80회)',
    rating: 4.5,
    tags: ['젊은층', '유동인구 많음', '문화지역'],
  },
  {
    id: '3',
    name: '2호선 전동차 내부 광고',
    type: 'transit',
    category: 'subway',
    location: {
      lat: 37.566,
      lng: 126.978,
      address: '서울특별시 지하철 2호선',
      city: '서울특별시',
    },
    price: 1500000,
    priceUnit: 'month',
    availability: 'booked',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 1,
      height: 0.5,
      format: '포스터',
    },
    impressions: 1000000,
    exposureInfo: '상시 노출',
    rating: 4.2,
    tags: ['대중교통', '반복노출', '출퇴근시간'],
  },
  {
    id: '4',
    name: '코엑스 전광판',
    type: 'digital',
    category: 'billboard',
    location: {
      lat: 37.512,
      lng: 127.059,
      address: '서울특별시 강남구 영동대로 513',
      district: '강남구',
      city: '서울특별시',
    },
    price: 4000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 15,
      height: 8,
      resolution: '4K',
      format: 'LED',
    },
    impressions: 400000,
    exposureInfo: '30초 (1일 120회)',
    rating: 4.7,
    tags: ['비즈니스', '컨벤션', '프리미엄'],
  },
  {
    id: '5',
    name: '명동 거리 전광판',
    type: 'outdoor',
    category: 'billboard',
    location: {
      lat: 37.563,
      lng: 126.985,
      address: '서울특별시 중구 명동길 74',
      district: '중구',
      city: '서울특별시',
    },
    price: 2500000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 10,
      height: 6,
      format: '옥외광고',
    },
    impressions: 600000,
    exposureInfo: '20초 (1일 100회)',
    rating: 4.6,
    tags: ['관광지', '쇼핑', '외국인 많음'],
  },
  {
    id: '6',
    name: '강남구 버스정류장 광고',
    type: 'outdoor',
    category: 'busStop',
    location: {
      lat: 37.501,
      lng: 127.039,
      address: '서울특별시 강남구 테헤란로 152',
      district: '강남구',
      city: '서울특별시',
    },
    price: 1000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 2,
      height: 1.5,
      format: '디지털 사이니지',
    },
    impressions: 200000,
    exposureInfo: '15초 (1일 60회)',
    rating: 4.3,
    tags: ['버스정류장', '출퇴근', '비즈니스 지역'],
  },
  {
    id: '7',
    name: '래미안 아파트 엘리베이터 광고',
    type: 'indoor',
    category: 'apartment',
    location: {
      lat: 37.484,
      lng: 127.033,
      address: '서울특별시 강남구 도곡동 467',
      district: '강남구',
      city: '서울특별시',
    },
    price: 800000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 0.5,
      height: 0.8,
      format: '디지털 디스플레이',
    },
    impressions: 50000,
    exposureInfo: '상시 노출',
    rating: 4.1,
    tags: ['아파트', '주거지역', '고소득층'],
  },
]

const seedUsers = (): User[] => [
  {
    id: '1',
    email: 'admin@adrover.com',
    name: '관리자',
    type: 'admin',
    createdAt: '2024-01-01T00:00:00Z',
  },
  {
    id: '2',
    email: 'enterprise@samsung.com',
    name: '김대리',
    company: '삼성전자',
    type: 'enterprise',
    createdAt: '2024-01-10T00:00:00Z',
  },
  {
    id: '3',
    email: 'local@cafe.com',
    name: '이사장',
    company: '강남 카페',
    type: 'local',
    createdAt: '2024-01-12T00:00:00Z',
  },
]

// DB 초기화
export const db = globalForDb.__db ??= {
  campaigns: seedCampaigns(),
  media: seedMedia(),
  users: seedUsers(),
  bookmarks: [],
  enterpriseCampaignDrafts: [],
  aiCampaignReports: [],
}

// 유틸리티 함수
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`
}

export async function mockLatency(ms: number = 300): Promise<void> {
  if (process.env.NODE_ENV === 'development') {
    await new Promise(resolve => setTimeout(resolve, ms))
  }
}

// 랜덤 에러 시뮬레이션 (테스트용)
export async function maybeThrowError(probability: number = 0): Promise<void> {
  if (Math.random() < probability) {
    throw new Error('Simulated API error')
  }
}

// 데이터 리셋
export function resetMockData(): void {
  db.campaigns = seedCampaigns()
  db.media = seedMedia()
  db.users = seedUsers()
  db.bookmarks = []
  db.enterpriseCampaignDrafts = []
  db.aiCampaignReports = []
}