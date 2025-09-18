import 'server-only'

// 타입 정의
export interface Campaign {
  id: string
  name: string
  status: 'planning' | 'inquiring' | 'active' | 'completed'  // 계획 중 | 문의 중 | 진행 중 | 종료
  budget: number
  budgetDisplay: string  // 예: "4억 8천만 원"
  advertiserType: 'enterprise' | 'local'
  startDate: string
  endDate: string
  description?: string
  objectives?: string[]
  targetAudience?: string
  imageUrl?: string  // 대표 이미지
  selectedMedia?: {
    mediaId: string
    mediaName: string
    options: {
      optionId: string
      duration: number
      price: number
    }[]
    addedAt: string
  }[]
  createdAt: string
  updatedAt: string
}

// 송출 옵션 인터페이스
export interface DeliveryOption {
  id: string
  name: string
  description: string
  price: number
  priceUnit: 'day' | 'week' | 'month'
}

// 지하철 매체 옵션 인터페이스
export interface SubwayMediaOption {
  id: string
  name: string  // "B1", "B2", "B3" 등
  location: string  // "대합실", "승강장", "환승통로" 등
  price: number
  priceUnit: 'day' | 'week' | 'month'
}

export interface Media {
  id: string
  name: string
  category: MediaCategory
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
  description?: string  // 매체 설명
  detailInfo?: string  // 상세 정보
  images?: string[]  // 이미지 갤러리
  deliveryOptions?: DeliveryOption[]  // 일반 매체용 송출 옵션
  mediaOptions?: SubwayMediaOption[]  // 지하철용 매체 옵션
  createdAt?: string  // 생성일
  updatedAt?: string  // 수정일
}

export interface User {
  id: string
  email: string
  password: string  // 패스워드 필드 추가
  name: string
  company?: string
  phone?: string  // 휴대폰 번호 필드 추가
  type: 'enterprise' | 'local' | 'admin'
  createdAt: string
}

// 관리자 타입 정의
export interface Admin {
  id: string
  email: string
  password: string // 해시 처리 예정
  name: string
  role: 'super_admin' | 'admin' | 'manager'
  permissions?: Permission[]
  lastLoginAt?: string
  createdAt: string
  updatedAt: string
}

// 권한 타입
export interface Permission {
  resource: string
  actions: ('create' | 'read' | 'update' | 'delete')[]
}

// 매체 카테고리 타입 (관리자가 관리)
export interface AdminMediaCategory {
  id: string
  name: string           // 표시명 (예: "공항 광고")
  code: string           // 시스템 코드 (예: "airport")
  description?: string
  basePrice?: number     // 기본 가격
  priceMultiplier: number // 가격 배수 (기본 1.0)
  isActive: boolean
  sortOrder: number
  createdAt: string
  updatedAt: string
  createdBy: string      // 관리자 ID
}

// 문의 타입
export interface Inquiry {
  id: string
  userId: string
  user?: User
  type: 'reservation' | 'general' | 'price' | 'technical'
  category: 'media' | 'campaign' | 'account' | 'other'
  relatedId?: string     // 관련 매체/캠페인 ID
  relatedType?: 'media' | 'campaign'
  subject: string
  message: string
  attachments?: string[]
  status: 'pending' | 'processing' | 'completed' | 'cancelled'
  priority: 'low' | 'medium' | 'high' | 'urgent'
  assignedTo?: string    // 담당 관리자 ID
  adminResponse?: string
  internalNote?: string  // 내부 메모
  createdAt: string
  respondedAt?: string
  completedAt?: string
}

// 활동 로그 타입
export interface ActivityLog {
  id: string
  adminId: string
  action: 'create' | 'update' | 'delete' | 'approve' | 'reject' | 'login'
  entity: 'media' | 'campaign' | 'user' | 'inquiry' | 'system'
  entityId?: string
  changes?: Record<string, any>
  ipAddress?: string
  userAgent?: string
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

// 매체 유형 정보
export interface MediaType {
  id: MediaCategory
  title: string
  description?: string
  imageUrl: string
  displayOrder: number
}

// 지역 정보
export interface Location {
  id: string
  name: string
  type: 'country' | 'city' | 'district' | 'dong'
  parentId?: string
  displayOrder: number
}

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
    admins: Admin[]
    bookmarks: Bookmark[]
    enterpriseCampaignDrafts: EnterpriseCampaignDraft[]
    aiCampaignReports: AICampaignReport[]
    mediaTypes: MediaType[]
    locations: Location[]
    adminMediaCategories: AdminMediaCategory[]
    inquiries: Inquiry[]
    activityLogs: ActivityLog[]
  }
}

// 시드 데이터
const seedCampaigns = (): Campaign[] => [
  {
    id: '1',
    name: '코엑스 브랜딩 홍보 캠페인',
    status: 'planning',
    budget: 480000000,
    budgetDisplay: '4억 8천만 원',
    advertiserType: 'enterprise',
    startDate: '2024-07-01',
    endDate: '2024-08-31',
    description: '코엑스 지역 대형 전광판을 통한 브랜드 홍보',
    objectives: ['브랜드 인지도 향상', '신제품 홍보', '매출 증대'],
    targetAudience: '20-40대 도시 거주자',
    imageUrl: '/image/광고예제-1.png',
    selectedMedia: [
      {
        mediaId: '1',
        mediaName: '강남역 대형 전광판',
        options: [
          {
            optionId: 'opt-1',
            duration: 30,
            price: 3000000
          }
        ],
        addedAt: '2024-01-15T10:00:00Z'
      },
      {
        mediaId: '2',
        mediaName: '코엑스 전광판',
        options: [
          {
            optionId: 'opt-2',
            duration: 30,
            price: 5000000
          }
        ],
        addedAt: '2024-01-15T11:00:00Z'
      }
    ],
    createdAt: '2024-01-15T00:00:00Z',
    updatedAt: '2024-01-15T00:00:00Z',
  },
  {
    id: '2',
    name: '강남대로 브라운성형외과 전광판',
    status: 'active',
    budget: 480000000,
    budgetDisplay: '4억 8천만 원',
    advertiserType: 'local',
    startDate: '2024-06-01',
    endDate: '2024-06-30',
    description: '강남 지역 브라운성형외과 대형 전광판 광고',
    objectives: ['지역 인지도 향상', '신규 고객 유치'],
    targetAudience: '강남 지역 직장인',
    imageUrl: '/image/광고예제-1.png',
    createdAt: '2024-01-14T00:00:00Z',
    updatedAt: '2024-01-14T00:00:00Z',
  },
  {
    id: '3',
    name: '서울 지하철 광고 캠페인',
    status: 'inquiring',
    budget: 250000000,
    budgetDisplay: '2억 5천만 원',
    advertiserType: 'enterprise',
    startDate: '2024-01-01',
    endDate: '2024-03-31',
    description: '서울 지하철 전체 노선 광고 캠페인',
    objectives: ['브랜드 인지도 향상', '시장 점유율 확대'],
    targetAudience: '전국 20-50대',
    imageUrl: '/image/광고예제-1.png',
    createdAt: '2023-12-01T00:00:00Z',
    updatedAt: '2024-04-01T00:00:00Z',
  },
  {
    id: '4',
    name: '버스 정류장 디지털 사이니지',
    status: 'completed',
    budget: 180000000,
    budgetDisplay: '1억 8천만 원',
    advertiserType: 'local',
    startDate: '2023-10-01',
    endDate: '2023-12-31',
    description: '서울 주요 버스 정류장 디지털 사이니지 광고',
    objectives: ['지역 홍보', '고객 유치'],
    targetAudience: '대중교통 이용객',
    imageUrl: '/image/광고예제-1.png',
    createdAt: '2023-09-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  },
  {
    id: '5',
    name: '강남역 LED 전광판 광고',
    status: 'planning',
    budget: 320000000,
    budgetDisplay: '3억 2천만 원',
    advertiserType: 'enterprise',
    startDate: '2024-09-01',
    endDate: '2024-11-30',
    description: '강남역 대형 LED 전광판을 통한 브랜드 광고',
    objectives: ['브랜드 인지도 향상', '고급 이미지 구축'],
    targetAudience: '강남 방문객 및 직장인',
    imageUrl: '/image/광고예제-1.png',
    createdAt: '2024-01-20T00:00:00Z',
    updatedAt: '2024-01-20T00:00:00Z',
  },
  {
    id: '6',
    name: '명동 화장품 매장 옥외 광고',
    status: 'active',
    budget: 150000000,
    budgetDisplay: '1억 5천만 원',
    advertiserType: 'local',
    startDate: '2024-02-01',
    endDate: '2024-04-30',
    description: '명동 주요 거리 화장품 브랜드 옥외 광고',
    objectives: ['브랜드 인지도 상승', '외국인 관광객 유치'],
    targetAudience: '20-30대 여성 및 관광객',
    imageUrl: '/image/광고예제-1.png',
    createdAt: '2024-01-10T00:00:00Z',
    updatedAt: '2024-02-01T00:00:00Z',
  },
  {
    id: '7',
    name: '잠실 롯데타워 미디어파사드',
    status: 'planning',
    budget: 650000000,
    budgetDisplay: '6억 5천만 원',
    advertiserType: 'enterprise',
    startDate: '2024-12-01',
    endDate: '2025-02-28',
    description: '롯데타워 외벽 대형 미디어파사드 광고',
    objectives: ['프리미엄 브랜드 이미지', '화제성 창출'],
    targetAudience: '전 연령층',
    imageUrl: '/image/광고예제-1.png',
    createdAt: '2024-01-25T00:00:00Z',
    updatedAt: '2024-01-25T00:00:00Z',
  },
  {
    id: '8',
    name: '홍대 클럽거리 네온사인',
    status: 'inquiring',
    budget: 85000000,
    budgetDisplay: '8천 5백만 원',
    advertiserType: 'local',
    startDate: '2024-05-01',
    endDate: '2024-07-31',
    description: '홍대 주요 클럽거리 네온사인 광고',
    objectives: ['젊은층 타겟 마케팅', '브랜드 인지도'],
    targetAudience: '20대 대학생 및 직장인',
    imageUrl: '/image/광고예제-1.png',
    createdAt: '2024-01-18T00:00:00Z',
    updatedAt: '2024-01-22T00:00:00Z',
  },
  {
    id: '9',
    name: '김포공항 디지털 광고판',
    status: 'completed',
    budget: 220000000,
    budgetDisplay: '2억 2천만 원',
    advertiserType: 'enterprise',
    startDate: '2023-06-01',
    endDate: '2023-09-30',
    description: '김포공항 국내선 터미널 디지털 광고',
    objectives: ['비즈니스 고객 타겟', '브랜드 신뢰도 향상'],
    targetAudience: '30-50대 비즈니스맨',
    imageUrl: '/image/광고예제-1.png',
    createdAt: '2023-05-01T00:00:00Z',
    updatedAt: '2023-10-01T00:00:00Z',
  },
  {
    id: '10',
    name: '성수동 팝업스토어 외벽 광고',
    status: 'active',
    budget: 120000000,
    budgetDisplay: '1억 2천만 원',
    advertiserType: 'local',
    startDate: '2024-03-01',
    endDate: '2024-05-31',
    description: '성수동 핫플레이스 팝업스토어 연계 광고',
    objectives: ['MZ세대 공략', '바이럴 마케팅'],
    targetAudience: '20-30대 트렌드 세터',
    imageUrl: '/image/광고예제-1.png',
    createdAt: '2024-02-15T00:00:00Z',
    updatedAt: '2024-03-01T00:00:00Z',
  },
  {
    id: '11',
    name: '여의도 IFC몰 전광판',
    status: 'planning',
    budget: 380000000,
    budgetDisplay: '3억 8천만 원',
    advertiserType: 'enterprise',
    startDate: '2024-10-01',
    endDate: '2024-12-31',
    description: '여의도 IFC몰 대형 전광판 광고',
    objectives: ['금융권 고객 타겟', '프리미엄 이미지'],
    targetAudience: '30-50대 금융업 종사자',
    imageUrl: '/image/광고예제-1.png',
    createdAt: '2024-01-28T00:00:00Z',
    updatedAt: '2024-01-28T00:00:00Z',
  },
  {
    id: '12',
    name: '을지로 빈티지 거리 포스터',
    status: 'inquiring',
    budget: 45000000,
    budgetDisplay: '4천 5백만 원',
    advertiserType: 'local',
    startDate: '2024-04-01',
    endDate: '2024-06-30',
    description: '을지로 카페거리 빈티지 스타일 포스터 광고',
    objectives: ['레트로 감성 마케팅', '젊은층 유입'],
    targetAudience: '20-30대 문화 애호가',
    imageUrl: '/image/광고예제-1.png',
    createdAt: '2024-01-12T00:00:00Z',
    updatedAt: '2024-01-20T00:00:00Z',
  },
  {
    id: '13',
    name: '판교 테크노밸리 버스쉘터',
    status: 'active',
    budget: 95000000,
    budgetDisplay: '9천 5백만 원',
    advertiserType: 'enterprise',
    startDate: '2024-01-15',
    endDate: '2024-04-15',
    description: '판교 IT 기업 밀집 지역 버스쉘터 광고',
    objectives: ['IT 인재 채용', '기업 이미지 제고'],
    targetAudience: 'IT 개발자 및 스타트업 종사자',
    imageUrl: '/image/광고예제-1.png',
    createdAt: '2024-01-05T00:00:00Z',
    updatedAt: '2024-01-15T00:00:00Z',
  },
  {
    id: '14',
    name: '압구정 로데오거리 LED 보드',
    status: 'completed',
    budget: 280000000,
    budgetDisplay: '2억 8천만 원',
    advertiserType: 'local',
    startDate: '2023-08-01',
    endDate: '2023-11-30',
    description: '압구정 로데오거리 패션 브랜드 LED 광고',
    objectives: ['럭셔리 브랜드 포지셔닝', '상류층 고객 유치'],
    targetAudience: '30-40대 고소득층',
    imageUrl: '/image/광고예제-1.png',
    createdAt: '2023-07-01T00:00:00Z',
    updatedAt: '2023-12-01T00:00:00Z',
  },
  {
    id: '15',
    name: '건대 먹자골목 현수막',
    status: 'inquiring',
    budget: 35000000,
    budgetDisplay: '3천 5백만 원',
    advertiserType: 'local',
    startDate: '2024-03-15',
    endDate: '2024-05-15',
    description: '건대입구 먹자골목 음식점 연합 광고',
    objectives: ['지역 상권 활성화', '대학생 고객 유치'],
    targetAudience: '건국대 학생 및 인근 직장인',
    imageUrl: '/image/광고예제-1.png',
    createdAt: '2024-01-30T00:00:00Z',
    updatedAt: '2024-02-05T00:00:00Z',
  },
  {
    id: '16',
    name: '삼성동 코엑스 아티움',
    status: 'planning',
    budget: 520000000,
    budgetDisplay: '5억 2천만 원',
    advertiserType: 'enterprise',
    startDate: '2024-11-01',
    endDate: '2025-01-31',
    description: '코엑스 아티움 대형 디스플레이 광고',
    objectives: ['국제 행사 연계 마케팅', '글로벌 브랜드 인지도'],
    targetAudience: '국내외 비즈니스 관계자',
    imageUrl: '/image/광고예제-1.png',
    createdAt: '2024-02-01T00:00:00Z',
    updatedAt: '2024-02-01T00:00:00Z',
  },
  {
    id: '17',
    name: '신촌 연세로 가로등 배너',
    status: 'completed',
    budget: 68000000,
    budgetDisplay: '6천 8백만 원',
    advertiserType: 'local',
    startDate: '2023-09-01',
    endDate: '2023-12-31',
    description: '신촌 대학가 가로등 배너 광고',
    objectives: ['대학생 타겟 마케팅', '젊은층 브랜드 인지도'],
    targetAudience: '대학생 및 20대',
    imageUrl: '/image/광고예제-1.png',
    createdAt: '2023-08-15T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  },
  {
    id: '18',
    name: '인천공항 제2터미널 광고',
    status: 'active',
    budget: 750000000,
    budgetDisplay: '7억 5천만 원',
    advertiserType: 'enterprise',
    startDate: '2024-01-01',
    endDate: '2024-06-30',
    description: '인천공항 제2터미널 입국장 대형 광고',
    objectives: ['글로벌 마케팅', '외국인 관광객 타겟'],
    targetAudience: '해외 방문객 및 비즈니스 여행객',
    imageUrl: '/image/광고예제-1.png',
    createdAt: '2023-12-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  },
  {
    id: '19',
    name: '동대문 DDP LED 아트월',
    status: 'planning',
    budget: 420000000,
    budgetDisplay: '4억 2천만 원',
    advertiserType: 'enterprise',
    startDate: '2024-08-01',
    endDate: '2024-10-31',
    description: '동대문디자인플라자 LED 아트월 광고',
    objectives: ['디자인 브랜드 이미지', '패션 업계 주목'],
    targetAudience: '패션 디자이너 및 관련 업계 종사자',
    imageUrl: '/image/광고예제-1.png',
    createdAt: '2024-02-03T00:00:00Z',
    updatedAt: '2024-02-03T00:00:00Z',
  },
  {
    id: '20',
    name: '이태원 경리단길 벽화 광고',
    status: 'inquiring',
    budget: 55000000,
    budgetDisplay: '5천 5백만 원',
    advertiserType: 'local',
    startDate: '2024-04-15',
    endDate: '2024-07-15',
    description: '이태원 경리단길 아트 벽화 형식 광고',
    objectives: ['예술적 브랜드 이미지', '외국인 커뮤니티 타겟'],
    targetAudience: '외국인 거주자 및 관광객',
    imageUrl: '/image/광고예제-1.png',
    createdAt: '2024-02-02T00:00:00Z',
    updatedAt: '2024-02-04T00:00:00Z',
  },
]

const seedMedia = (): Media[] => [
  {
    id: '1',
    name: '강남역 대형 전광판',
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
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-15T00:00:00Z',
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
  {
    id: '3',
    name: '2호선 전동차 내부 광고',
    category: 'subway',
    location: {
      lat: 37.566,
      lng: 126.978,
      address: '지하철 2호선',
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
    description: '코엑스 메인 입구에 위치한 대형 전광판으로, 국내외 비즈니스 방문객과 관광객에게 높은 노출을 보장합니다.',
    detailInfo: '화면 크기: 15m × 8m\n해상도: 4K UHD\n운영 시간: 06:00 - 23:00\n위치: 코엑스 메인 게이트',
    deliveryOptions: [
      { id: 'd4-1', name: '45초', description: '1일 60회 송출', price: 200000000, priceUnit: 'month' },
      { id: 'd4-2', name: '30초', description: '1일 90회 송출', price: 150000000, priceUnit: 'month' },
      { id: 'd4-3', name: '20초', description: '1일 130회 송출', price: 100000000, priceUnit: 'month' },
    ],
  },
  {
    id: '5',
    name: '명동 거리 전광판',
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
    description: '서울 최대 관광지 명동의 메인 쇼핑거리에 위치하여 내국인 및 외국인 관광객에게 높은 노출 효과를 제공합니다.',
    detailInfo: '화면 크기: 10m × 6m\n위치: 명동 중앙거리\n평일 60만명, 주말 80만명 유동인구\n운영 시간: 07:00 - 23:00',
    deliveryOptions: [
      { id: 'd5-1', name: '30초', description: '1일 70회 송출', price: 90000000, priceUnit: 'month' },
      { id: 'd5-2', name: '20초', description: '1일 100회 송출', price: 70000000, priceUnit: 'month' },
      { id: 'd5-3', name: '15초', description: '1일 140회 송출', price: 50000000, priceUnit: 'month' },
    ],
  },
  {
    id: '6',
    name: '강남구 버스정류장 광고',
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
    description: '테헤란로 비즈니스 중심가에 위치한 버스정류장 디지털 광고로, 출퇴근 시간 높은 노출 효과를 보장합니다.',
    detailInfo: '화면 크기: 2m × 1.5m\n해상도: FHD (1920×1080)\n운영 시간: 05:00 - 01:00\n위치: 버스정류장 쉐터',
    deliveryOptions: [
      { id: 'd6-1', name: '20초', description: '1일 50회 송출', price: 30000000, priceUnit: 'month' },
      { id: 'd6-2', name: '15초', description: '1일 70회 송출', price: 25000000, priceUnit: 'month' },
      { id: 'd6-3', name: '10초', description: '1일 100회 송출', price: 18000000, priceUnit: 'month' },
    ],
  },
  {
    id: '7',
    name: '래미안 아파트 엘리베이터 광고',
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
  {
    id: '8',
    name: '여의도 IFC몰 대형 LED',
    category: 'billboard',
    location: {
      lat: 37.525,
      lng: 126.926,
      address: '서울특별시 영등포구 국제금융로 10',
      district: '영등포구',
      city: '서울특별시',
    },
    price: 3500000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 18,
      height: 10,
      resolution: '4K',
      format: 'LED',
    },
    impressions: 450000,
    exposureInfo: '25초 (1일 110회)',
    rating: 4.9,
    tags: ['금융중심', '비즈니스', '프리미엄'],
  },
  {
    id: '9',
    name: '신논현역 지하철 광고',
    category: 'subway',
    location: {
      lat: 37.504,
      lng: 127.025,
      address: '서울특별시 서초구 강남대로 지하 576',
      district: '서초구',
      city: '서울특별시',
    },
    price: 1800000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 4,
      height: 2.5,
      resolution: 'FHD',
      format: 'LCD',
    },
    impressions: 280000,
    exposureInfo: '20초 (1일 90회)',
    rating: 4.4,
    tags: ['교통요지', '직장인', '강남접근성'],
  },
  {
    id: '10',
    name: '잠실 롯데타워 전광판',
    category: 'billboard',
    location: {
      lat: 37.513,
      lng: 127.102,
      address: '서울특별시 송파구 올림픽로 300',
      district: '송파구',
      city: '서울특별시',
    },
    price: 5000000,
    priceUnit: 'month',
    availability: 'booked',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 25,
      height: 15,
      resolution: '8K',
      format: 'LED',
    },
    impressions: 700000,
    exposureInfo: '30초 (1일 150회)',
    rating: 5.0,
    tags: ['랜드마크', '프리미엄', '관광명소'],
  },
  {
    id: '11',
    name: '성수역 버스정류장',
    category: 'busStop',
    location: {
      lat: 37.544,
      lng: 127.056,
      address: '서울특별시 성동구 왕십리로 69',
      district: '성동구',
      city: '서울특별시',
    },
    price: 900000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 2,
      height: 1.5,
      format: '디지털 사이니지',
    },
    impressions: 180000,
    exposureInfo: '15초 (1일 70회)',
    rating: 4.2,
    tags: ['핫플레이스', 'MZ세대', '카페거리'],
  },
  {
    id: '12',
    name: '디큐브시티 외벽 LED',
    category: 'billboard',
    location: {
      lat: 37.508,
      lng: 126.890,
      address: '서울특별시 구로구 경인로 662',
      district: '구로구',
      city: '서울특별시',
    },
    price: 2200000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 12,
      height: 8,
      resolution: '4K',
      format: 'LED',
    },
    impressions: 350000,
    exposureInfo: '20초 (1일 100회)',
    rating: 4.5,
    tags: ['쇼핑몰', '지역중심', '대형마트'],
  },
  {
    id: '13',
    name: '을지로 입구역 디지털 광고',
    category: 'subway',
    location: {
      lat: 37.566,
      lng: 126.982,
      address: '서울특별시 중구 을지로 42',
      district: '중구',
      city: '서울특별시',
    },
    price: 1600000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 3.5,
      height: 2,
      resolution: 'FHD',
      format: 'LCD',
    },
    impressions: 250000,
    exposureInfo: '15초 (1일 80회)',
    rating: 4.3,
    tags: ['도심', '비즈니스', '환승역'],
  },
  {
    id: '14',
    name: '자이 아파트 엘리베이터',
    category: 'apartment',
    location: {
      lat: 37.497,
      lng: 127.063,
      address: '서울특별시 강남구 개포동 12',
      district: '강남구',
      city: '서울특별시',
    },
    price: 750000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 0.5,
      height: 0.8,
      format: '디지털 디스플레이',
    },
    impressions: 45000,
    exposureInfo: '상시 노출',
    rating: 4.0,
    tags: ['아파트', '고급주거', '패밀리'],
  },
  {
    id: '15',
    name: '판교역 디지털 사이니지',
    category: 'subway',
    location: {
      lat: 37.394,
      lng: 127.111,
      address: '경기도 성남시 분당구 판교역로 235',
      district: '분당구',
      city: '성남시',
    },
    price: 2400000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 6,
      height: 3.5,
      resolution: '4K',
      format: 'LCD',
    },
    impressions: 320000,
    exposureInfo: '20초 (1일 100회)',
    rating: 4.6,
    tags: ['IT중심', '스타트업', '테크기업'],
  },
  {
    id: '16',
    name: '건대입구 로데오거리 전광판',
    category: 'billboard',
    location: {
      lat: 37.540,
      lng: 127.070,
      address: '서울특별시 광진구 화양동 8',
      district: '광진구',
      city: '서울특별시',
    },
    price: 1900000,
    priceUnit: 'month',
    availability: 'booked',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 10,
      height: 6,
      format: '옥외광고',
    },
    impressions: 420000,
    exposureInfo: '20초 (1일 90회)',
    rating: 4.4,
    tags: ['대학가', '젊은층', '먹자골목'],
  },
  {
    id: '17',
    name: '노원역 버스정류장',
    category: 'busStop',
    location: {
      lat: 37.656,
      lng: 127.063,
      address: '서울특별시 노원구 상계로 61',
      district: '노원구',
      city: '서울특별시',
    },
    price: 700000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 2,
      height: 1.5,
      format: '디지털 사이니지',
    },
    impressions: 150000,
    exposureInfo: '15초 (1일 60회)',
    rating: 4.1,
    tags: ['주거밀집', '교육중심', '가족단위'],
  },
  {
    id: '18',
    name: '신사역 가로수길 LED',
    category: 'billboard',
    location: {
      lat: 37.516,
      lng: 127.020,
      address: '서울특별시 강남구 도산대로 145',
      district: '강남구',
      city: '서울특별시',
    },
    price: 2800000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 14,
      height: 8,
      resolution: '4K',
      format: 'LED',
    },
    impressions: 380000,
    exposureInfo: '25초 (1일 100회)',
    rating: 4.7,
    tags: ['패션거리', '트렌드', '럭셔리'],
  },
  {
    id: '19',
    name: '목동 하이페리온 아파트',
    category: 'apartment',
    location: {
      lat: 37.528,
      lng: 126.875,
      address: '서울특별시 양천구 목동동로 299',
      district: '양천구',
      city: '서울특별시',
    },
    price: 850000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 0.5,
      height: 0.8,
      format: '디지털 디스플레이',
    },
    impressions: 55000,
    exposureInfo: '상시 노출',
    rating: 4.2,
    tags: ['대단지', '교육특구', '프리미엄'],
  },
  {
    id: '20',
    name: '김포공항 국내선 터미널',
    category: 'billboard',
    location: {
      lat: 37.559,
      lng: 126.794,
      address: '서울특별시 강서구 하늘길 112',
      district: '강서구',
      city: '서울특별시',
    },
    price: 3200000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 16,
      height: 9,
      resolution: '4K',
      format: 'LED',
    },
    impressions: 520000,
    exposureInfo: '30초 (1일 120회)',
    rating: 4.8,
    tags: ['공항', '비즈니스', '고소득층'],
  },
  {
    id: '21',
    name: '청담역 명품거리 전광판',
    category: 'billboard',
    location: {
      lat: 37.519,
      lng: 127.053,
      address: '서울특별시 강남구 도산대로 442',
      district: '강남구',
      city: '서울특별시',
    },
    price: 3800000,
    priceUnit: 'month',
    availability: 'booked',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 20,
      height: 12,
      resolution: '4K',
      format: 'LED',
    },
    impressions: 420000,
    exposureInfo: '30초 (1일 100회)',
    rating: 4.9,
    tags: ['명품', '럭셔리', 'VIP'],
  },
  {
    id: '22',
    name: '왕십리역 환승센터',
    category: 'subway',
    location: {
      lat: 37.561,
      lng: 127.038,
      address: '서울특별시 성동구 왕십리로 300',
      district: '성동구',
      city: '서울특별시',
    },
    price: 2100000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 5,
      height: 3,
      resolution: 'FHD',
      format: 'LCD',
    },
    impressions: 340000,
    exposureInfo: '20초 (1일 100회)',
    rating: 4.5,
    tags: ['환승역', '대형역사', '유동인구'],
  },
  {
    id: '23',
    name: '선릉역 테헤란로 LED',
    category: 'billboard',
    location: {
      lat: 37.505,
      lng: 127.049,
      address: '서울특별시 강남구 테헤란로 334',
      district: '강남구',
      city: '서울특별시',
    },
    price: 2600000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 15,
      height: 9,
      resolution: '4K',
      format: 'LED',
    },
    impressions: 390000,
    exposureInfo: '25초 (1일 110회)',
    rating: 4.6,
    tags: ['오피스', 'IT기업', '스타트업'],
  },
  {
    id: '24',
    name: '대림역 차이나타운',
    category: 'billboard',
    location: {
      lat: 37.493,
      lng: 126.905,
      address: '서울특별시 구로구 디지털로27길 65',
      district: '구로구',
      city: '서울특별시',
    },
    price: 1200000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 8,
      height: 5,
      format: '옥외광고',
    },
    impressions: 220000,
    exposureInfo: '20초 (1일 80회)',
    rating: 4.0,
    tags: ['다문화', '지역상권', '먹거리'],
  },
  {
    id: '25',
    name: '삼성중앙역 코엑스몰 연결통로',
    category: 'subway',
    location: {
      lat: 37.513,
      lng: 127.057,
      address: '서울특별시 강남구 영동대로 지하 538',
      district: '강남구',
      city: '서울특별시',
    },
    price: 1900000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 4,
      height: 2.5,
      resolution: 'FHD',
      format: 'LCD',
    },
    impressions: 310000,
    exposureInfo: '20초 (1일 90회)',
    rating: 4.4,
    tags: ['쇼핑몰연결', '비즈니스', '컨벤션'],
  },
  {
    id: '26',
    name: '신촌역 현대백화점 외벽',
    category: 'billboard',
    location: {
      lat: 37.556,
      lng: 126.936,
      address: '서울특별시 서대문구 신촌로 83',
      district: '서대문구',
      city: '서울특별시',
    },
    price: 2300000,
    priceUnit: 'month',
    availability: 'booked',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 12,
      height: 8,
      format: '옥외광고',
    },
    impressions: 410000,
    exposureInfo: '25초 (1일 100회)',
    rating: 4.5,
    tags: ['대학가', '백화점', '젊은층'],
  },
  {
    id: '27',
    name: '압구정로데오역 갤러리아 LED',
    category: 'billboard',
    location: {
      lat: 37.527,
      lng: 127.040,
      address: '서울특별시 강남구 압구정로 343',
      district: '강남구',
      city: '서울특별시',
    },
    price: 4200000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 22,
      height: 14,
      resolution: '8K',
      format: 'LED',
    },
    impressions: 480000,
    exposureInfo: '30초 (1일 120회)',
    rating: 4.9,
    tags: ['백화점', '명품관', '부유층'],
  },
  // 추가 전광판 데이터 (페이지네이션 테스트용)
  {
    id: '62',
    name: '홍대입구역 전광판',
    category: 'billboard',
    location: {
      lat: 37.557,
      lng: 126.925,
      address: '서울특별시 마포구 양화로 160',
      district: '마포구',
      city: '서울특별시',
    },
    price: 2800000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 15,
      height: 10,
      resolution: '4K',
      format: 'LED',
    },
    impressions: 420000,
    exposureInfo: '20초 (1일 150회)',
    rating: 4.6,
    tags: ['대학가', '젊은층', '유동인구'],
  },
  {
    id: '63',
    name: '이태원역 메인거리 LED',
    category: 'billboard',
    location: {
      lat: 37.534,
      lng: 126.994,
      address: '서울특별시 용산구 이태원로 145',
      district: '용산구',
      city: '서울특별시',
    },
    price: 2200000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 12,
      height: 8,
      resolution: '4K',
      format: 'LED',
    },
    impressions: 350000,
    exposureInfo: '15초 (1일 120회)',
    rating: 4.4,
    tags: ['외국인', '관광지', '음식점'],
  },
  {
    id: '64',
    name: '성수역 팝업스토어 거리',
    category: 'billboard',
    location: {
      lat: 37.544,
      lng: 127.056,
      address: '서울특별시 성동구 왕십리로 125',
      district: '성동구',
      city: '서울특별시',
    },
    price: 2600000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 14,
      height: 9,
      resolution: '4K',
      format: 'LED',
    },
    impressions: 380000,
    exposureInfo: '20초 (1일 130회)',
    rating: 4.7,
    tags: ['트렌디', '카페', 'MZ세대'],
  },
  {
    id: '65',
    name: '을지로입구역 시청광장',
    category: 'billboard',
    location: {
      lat: 37.566,
      lng: 126.982,
      address: '서울특별시 중구 을지로 42',
      district: '중구',
      city: '서울특별시',
    },
    price: 3200000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 18,
      height: 12,
      resolution: '4K',
      format: 'LED',
    },
    impressions: 450000,
    exposureInfo: '25초 (1일 110회)',
    rating: 4.5,
    tags: ['비즈니스', '오피스', '공공기관'],
  },
  {
    id: '66',
    name: '종로3가역 종각 타워',
    category: 'billboard',
    location: {
      lat: 37.571,
      lng: 126.992,
      address: '서울특별시 종로구 종로 51',
      district: '종로구',
      city: '서울특별시',
    },
    price: 2400000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 16,
      height: 10,
      resolution: '4K',
      format: 'LED',
    },
    impressions: 400000,
    exposureInfo: '20초 (1일 100회)',
    rating: 4.3,
    tags: ['전통시장', '관광지', '역사지구'],
  },
  {
    id: '67',
    name: '동대문역 DDP 광장',
    category: 'billboard',
    location: {
      lat: 37.566,
      lng: 127.009,
      address: '서울특별시 중구 을지로 281',
      district: '중구',
      city: '서울특별시',
    },
    price: 3500000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 20,
      height: 15,
      resolution: '8K',
      format: 'LED',
    },
    impressions: 520000,
    exposureInfo: '30초 (1일 140회)',
    rating: 4.8,
    tags: ['패션', '디자인', '문화행사'],
  },
  {
    id: '68',
    name: '서울역 KTX 광장',
    category: 'billboard',
    location: {
      lat: 37.554,
      lng: 126.970,
      address: '서울특별시 용산구 한강대로 405',
      district: '용산구',
      city: '서울특별시',
    },
    price: 3800000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 24,
      height: 16,
      resolution: '8K',
      format: 'LED',
    },
    impressions: 550000,
    exposureInfo: '30초 (1일 150회)',
    rating: 4.9,
    tags: ['교통허브', '여행객', '비즈니스'],
  },
  {
    id: '69',
    name: '노원역 롯데백화점',
    category: 'billboard',
    location: {
      lat: 37.655,
      lng: 127.061,
      address: '서울특별시 노원구 동일로 1414',
      district: '노원구',
      city: '서울특별시',
    },
    price: 1800000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 12,
      height: 8,
      resolution: '4K',
      format: 'LED',
    },
    impressions: 320000,
    exposureInfo: '15초 (1일 90회)',
    rating: 4.2,
    tags: ['주거지역', '백화점', '가족'],
  },
  {
    id: '70',
    name: '목동역 현대백화점',
    category: 'billboard',
    location: {
      lat: 37.526,
      lng: 126.875,
      address: '서울특별시 양천구 목동동로 257',
      district: '양천구',
      city: '서울특별시',
    },
    price: 2000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 14,
      height: 9,
      resolution: '4K',
      format: 'LED',
    },
    impressions: 340000,
    exposureInfo: '20초 (1일 100회)',
    rating: 4.3,
    tags: ['주거지역', '백화점', '학원가'],
  },
  {
    id: '71',
    name: '천호역 로데오거리',
    category: 'billboard',
    location: {
      lat: 37.538,
      lng: 127.123,
      address: '서울특별시 강동구 천호대로 1005',
      district: '강동구',
      city: '서울특별시',
    },
    price: 1600000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 10,
      height: 7,
      resolution: '4K',
      format: 'LED',
    },
    impressions: 280000,
    exposureInfo: '15초 (1일 80회)',
    rating: 4.1,
    tags: ['쇼핑거리', '음식점', '유흥가'],
  },
  {
    id: '72',
    name: '상봉역 터미널',
    category: 'billboard',
    location: {
      lat: 37.596,
      lng: 127.085,
      address: '서울특별시 중랑구 망우로 353',
      district: '중랑구',
      city: '서울특별시',
    },
    price: 1400000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 10,
      height: 6,
      resolution: '2K',
      format: 'LED',
    },
    impressions: 250000,
    exposureInfo: '15초 (1일 70회)',
    rating: 4.0,
    tags: ['버스터미널', '환승역', '유동인구'],
  },
  {
    id: '73',
    name: '수원역 AK플라자',
    category: 'billboard',
    location: {
      lat: 37.265,
      lng: 127.000,
      address: '경기도 수원시 팔달구 덕영대로 924',
      district: '팔달구',
      city: '수원시',
    },
    price: 1500000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 12,
      height: 8,
      resolution: '4K',
      format: 'LED',
    },
    impressions: 300000,
    exposureInfo: '20초 (1일 90회)',
    rating: 4.2,
    tags: ['백화점', 'KTX역', '상업지구'],
  },
  {
    id: '74',
    name: '분당 서현역 AK플라자',
    category: 'billboard',
    location: {
      lat: 37.385,
      lng: 127.123,
      address: '경기도 성남시 분당구 서현로 210',
      district: '분당구',
      city: '성남시',
    },
    price: 2300000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 15,
      height: 10,
      resolution: '4K',
      format: 'LED',
    },
    impressions: 380000,
    exposureInfo: '20초 (1일 110회)',
    rating: 4.5,
    tags: ['백화점', '오피스', '주거지역'],
  },
  {
    id: '75',
    name: '판교역 테크노밸리',
    category: 'billboard',
    location: {
      lat: 37.394,
      lng: 127.111,
      address: '경기도 성남시 분당구 판교역로 235',
      district: '분당구',
      city: '성남시',
    },
    price: 2800000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 18,
      height: 12,
      resolution: '4K',
      format: 'LED',
    },
    impressions: 420000,
    exposureInfo: '25초 (1일 120회)',
    rating: 4.6,
    tags: ['IT기업', '스타트업', '테크노밸리'],
  },
  {
    id: '76',
    name: '일산 라페스타거리',
    category: 'billboard',
    location: {
      lat: 37.658,
      lng: 126.769,
      address: '경기도 고양시 일산서구 호수로 731',
      district: '일산서구',
      city: '고양시',
    },
    price: 1700000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 12,
      height: 8,
      resolution: '4K',
      format: 'LED',
    },
    impressions: 310000,
    exposureInfo: '15초 (1일 90회)',
    rating: 4.3,
    tags: ['쇼핑거리', '음식점', '젊은층'],
  },
  {
    id: '77',
    name: '인천 송도 센트럴파크',
    category: 'billboard',
    location: {
      lat: 37.392,
      lng: 126.639,
      address: '인천광역시 연수구 컨벤시아대로 160',
      district: '연수구',
      city: '인천광역시',
    },
    price: 2100000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 16,
      height: 10,
      resolution: '4K',
      format: 'LED',
    },
    impressions: 360000,
    exposureInfo: '20초 (1일 100회)',
    rating: 4.4,
    tags: ['국제도시', '공원', '주거지역'],
  },
  {
    id: '78',
    name: '부평역 지하상가',
    category: 'billboard',
    location: {
      lat: 37.489,
      lng: 126.724,
      address: '인천광역시 부평구 부평대로 69',
      district: '부평구',
      city: '인천광역시',
    },
    price: 1300000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 10,
      height: 6,
      resolution: '2K',
      format: 'LED',
    },
    impressions: 270000,
    exposureInfo: '15초 (1일 80회)',
    rating: 4.0,
    tags: ['지하상가', '쇼핑', '유동인구'],
  },
  {
    id: '79',
    name: '대전역 중앙로',
    category: 'billboard',
    location: {
      lat: 36.332,
      lng: 127.433,
      address: '대전광역시 동구 중앙로 215',
      district: '동구',
      city: '대전광역시',
    },
    price: 1200000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 12,
      height: 8,
      resolution: '4K',
      format: 'LED',
    },
    impressions: 250000,
    exposureInfo: '15초 (1일 70회)',
    rating: 4.1,
    tags: ['KTX역', '상업지구', '교통허브'],
  },
  {
    id: '80',
    name: '대구 동성로',
    category: 'billboard',
    location: {
      lat: 35.869,
      lng: 128.594,
      address: '대구광역시 중구 동성로 30',
      district: '중구',
      city: '대구광역시',
    },
    price: 1100000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 10,
      height: 7,
      resolution: '4K',
      format: 'LED',
    },
    impressions: 230000,
    exposureInfo: '15초 (1일 60회)',
    rating: 4.0,
    tags: ['쇼핑거리', '젊은층', '유흥가'],
  },
]

const seedUsers = (): User[] => [
  {
    id: '1',
    email: 'admin@adrover.com',
    password: 'admin123',  // admin123으로 통일
    name: '관리자',
    type: 'admin',
    createdAt: '2024-01-01T00:00:00Z',
  },
  {
    id: '2',
    email: 'enterprise@samsung.com',
    password: 'samsung123!',
    name: '김대리',
    company: '삼성전자',
    phone: '010-1234-5678',
    type: 'enterprise',
    createdAt: '2024-01-10T00:00:00Z',
  },
  {
    id: '3',
    email: 'local@cafe.com',
    password: 'cafe123!',
    name: '이사장',
    company: '강남 카페',
    phone: '010-2345-6789',
    type: 'local',
    createdAt: '2024-01-12T00:00:00Z',
  },
  {
    id: '4',
    email: 'test@test.com',
    password: 'test123!',
    name: '테스트',
    company: '테스트 회사',
    phone: '010-1111-2222',
    type: 'enterprise',
    createdAt: '2024-01-15T00:00:00Z',
  },
]

// 관리자 시드 데이터
const seedAdmins = (): Admin[] => [
  {
    id: 'admin-1',
    email: 'admin@adrover.com',
    password: 'admin123',  // 실제로는 해시처리 필요
    name: '슈퍼 관리자',
    role: 'super_admin',
    permissions: [
      { resource: 'media', actions: ['create', 'read', 'update', 'delete'] },
      { resource: 'campaign', actions: ['create', 'read', 'update', 'delete'] },
      { resource: 'user', actions: ['create', 'read', 'update', 'delete'] },
      { resource: 'inquiry', actions: ['create', 'read', 'update', 'delete'] },
      { resource: 'admin', actions: ['create', 'read', 'update', 'delete'] },
    ],
    lastLoginAt: '2024-01-18T10:00:00Z',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-18T10:00:00Z',
  },
  {
    id: 'admin-2',
    email: 'manager@adrover.com',
    password: 'manager123',
    name: '운영 매니저',
    role: 'manager',
    permissions: [
      { resource: 'media', actions: ['read'] },
      { resource: 'campaign', actions: ['read'] },
      { resource: 'inquiry', actions: ['read', 'update'] },
    ],
    createdAt: '2024-01-05T00:00:00Z',
    updatedAt: '2024-01-05T00:00:00Z',
  },
]

// 관리자 매체 카테고리 시드 데이터
const seedAdminMediaCategories = (): AdminMediaCategory[] => [
  {
    id: 'cat-1',
    name: '공항 광고',
    code: 'airport',
    description: '공항 내부 및 주변 광고 매체',
    basePrice: 5000000,
    priceMultiplier: 1.5,
    isActive: true,
    sortOrder: 1,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'admin-1',
  },
  {
    id: 'cat-2',
    name: '지하철 광고',
    code: 'subway',
    description: '지하철 역사 및 전동차 광고',
    basePrice: 2000000,
    priceMultiplier: 1.0,
    isActive: true,
    sortOrder: 2,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'admin-1',
  },
  {
    id: 'cat-3',
    name: '버스 정류장',
    code: 'busStop',
    description: '버스 정류장 쉘터 광고',
    basePrice: 1000000,
    priceMultiplier: 0.8,
    isActive: true,
    sortOrder: 3,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'admin-1',
  },
  {
    id: 'cat-4',
    name: '건물 전광판',
    code: 'billboard',
    description: '대형 건물 외벽 전광판',
    basePrice: 3000000,
    priceMultiplier: 1.2,
    isActive: true,
    sortOrder: 4,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'admin-1',
  },
  {
    id: 'cat-5',
    name: '아파트 엘리베이터',
    code: 'apartment',
    description: '아파트 엘리베이터 내 광고',
    basePrice: 800000,
    priceMultiplier: 0.6,
    isActive: true,
    sortOrder: 5,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'admin-1',
  },
]

// 문의 시드 데이터
const seedInquiries = (): Inquiry[] => [
  {
    id: 'inq-1',
    userId: '2',
    type: 'reservation',
    category: 'media',
    relatedId: '1',
    relatedType: 'media',
    subject: '강남역 전광판 문의',
    message: '강남역 대형 전광판 광고 진행하고 싶습니다. 상담 요청드립니다.',
    status: 'pending',
    priority: 'high',
    createdAt: '2024-01-18T09:00:00Z',
  },
  {
    id: 'inq-2',
    userId: '3',
    type: 'price',
    category: 'campaign',
    subject: '캠페인 견적 문의',
    message: '3개월 캠페인 진행 시 예상 비용이 궁금합니다.',
    status: 'processing',
    priority: 'medium',
    assignedTo: 'admin-2',
    createdAt: '2024-01-17T14:30:00Z',
  },
  {
    id: 'inq-3',
    userId: '4',
    type: 'technical',
    category: 'other',
    subject: '광고 송출 형식 문의',
    message: '동영상 광고 송출 시 어떤 형식을 지원하나요?',
    status: 'completed',
    priority: 'low',
    assignedTo: 'admin-2',
    adminResponse: 'MP4, MOV 형식을 지원하며, 4K 해상도까지 가능합니다.',
    createdAt: '2024-01-16T11:00:00Z',
    respondedAt: '2024-01-16T15:00:00Z',
    completedAt: '2024-01-16T15:00:00Z',
  },
]

// 활동 로그 시드 데이터
const seedActivityLogs = (): ActivityLog[] => [
  {
    id: 'log-1',
    adminId: 'admin-1',
    action: 'login',
    entity: 'system',
    createdAt: '2024-01-18T09:00:00Z',
    ipAddress: '192.168.1.1',
  },
  {
    id: 'log-2',
    adminId: 'admin-1',
    action: 'create',
    entity: 'media',
    entityId: '1',
    changes: { name: '강남역 대형 전광판', price: 3000000 },
    createdAt: '2024-01-18T09:30:00Z',
  },
  {
    id: 'log-3',
    adminId: 'admin-2',
    action: 'update',
    entity: 'inquiry',
    entityId: 'inq-2',
    changes: { status: 'processing', assignedTo: 'admin-2' },
    createdAt: '2024-01-18T10:00:00Z',
  },
]

const seedMediaTypes = (): MediaType[] => [
  {
    id: 'billboard',
    title: '전광판 광고',
    description: '도심 주요 지역의 대형 전광판을 통한 광고',
    imageUrl: '/image/광고예제-1.png',
    displayOrder: 1,
  },
  {
    id: 'subway',
    title: '지하철 광고',
    description: '지하철 역사 및 전동차 내부 광고',
    imageUrl: '/image/광고예제-1.png',
    displayOrder: 2,
  },
  {
    id: 'busStop',
    title: '버스 정류장 광고',
    description: '버스 정류장의 쉘터 및 디지털 사이니지 광고',
    imageUrl: '/image/광고예제-1.png',
    displayOrder: 3,
  },
  {
    id: 'apartment',
    title: '아파트 엘리베이터 광고',
    description: '아파트 단지 내 엘리베이터 디지털 광고',
    imageUrl: '/image/광고예제-1.png',
    displayOrder: 4,
  },
]

const seedLocations = (): Location[] => [
  // 국가
  {
    id: 'kr',
    name: '대한민국 전 지역',
    type: 'country',
    displayOrder: 1,
  },
  // 시/도
  {
    id: 'seoul',
    name: '서울특별시',
    type: 'city',
    parentId: 'kr',
    displayOrder: 1,
  },
  {
    id: 'gyeonggi',
    name: '경기도',
    type: 'city',
    parentId: 'kr',
    displayOrder: 2,
  },
  {
    id: 'busan',
    name: '부산광역시',
    type: 'city',
    parentId: 'kr',
    displayOrder: 3,
  },
  {
    id: 'incheon',
    name: '인천광역시',
    type: 'city',
    parentId: 'kr',
    displayOrder: 4,
  },
  {
    id: 'daegu',
    name: '대구광역시',
    type: 'city',
    parentId: 'kr',
    displayOrder: 5,
  },
  // 서울 구
  {
    id: 'gangnam',
    name: '강남구',
    type: 'district',
    parentId: 'seoul',
    displayOrder: 1,
  },
  {
    id: 'seocho',
    name: '서초구',
    type: 'district',
    parentId: 'seoul',
    displayOrder: 2,
  },
  {
    id: 'songpa',
    name: '송파구',
    type: 'district',
    parentId: 'seoul',
    displayOrder: 3,
  },
  {
    id: 'jongno',
    name: '종로구',
    type: 'district',
    parentId: 'seoul',
    displayOrder: 4,
  },
  {
    id: 'jung',
    name: '중구',
    type: 'district',
    parentId: 'seoul',
    displayOrder: 5,
  },
  {
    id: 'mapo',
    name: '마포구',
    type: 'district',
    parentId: 'seoul',
    displayOrder: 6,
  },
  {
    id: 'yeongdeungpo',
    name: '영등포구',
    type: 'district',
    parentId: 'seoul',
    displayOrder: 7,
  },
  {
    id: 'gwangjin',
    name: '광진구',
    type: 'district',
    parentId: 'seoul',
    displayOrder: 8,
  },
  {
    id: 'seongdong',
    name: '성동구',
    type: 'district',
    parentId: 'seoul',
    displayOrder: 9,
  },
  {
    id: 'yongsan',
    name: '용산구',
    type: 'district',
    parentId: 'seoul',
    displayOrder: 10,
  },
  {
    id: 'seodaemun',
    name: '서대문구',
    type: 'district',
    parentId: 'seoul',
    displayOrder: 11,
  },
  {
    id: 'gwanak',
    name: '관악구',
    type: 'district',
    parentId: 'seoul',
    displayOrder: 12,
  },
  // 강남구 동
  {
    id: 'gaepo-dong',
    name: '개포동',
    type: 'dong',
    parentId: 'gangnam',
    displayOrder: 1,
  },
  {
    id: 'nonhyeon-dong',
    name: '논현동',
    type: 'dong',
    parentId: 'gangnam',
    displayOrder: 2,
  },
  {
    id: 'daechi-dong',
    name: '대치동',
    type: 'dong',
    parentId: 'gangnam',
    displayOrder: 3,
  },
  {
    id: 'dogok-dong',
    name: '도곡동',
    type: 'dong',
    parentId: 'gangnam',
    displayOrder: 4,
  },
  {
    id: 'samseong-dong',
    name: '삼성동',
    type: 'dong',
    parentId: 'gangnam',
    displayOrder: 5,
  },
  {
    id: 'yeoksam-dong',
    name: '역삼동',
    type: 'dong',
    parentId: 'gangnam',
    displayOrder: 6,
  },
  {
    id: 'cheongdam-dong',
    name: '청담동',
    type: 'dong',
    parentId: 'gangnam',
    displayOrder: 7,
  },
  {
    id: 'apgujeong-dong',
    name: '압구정동',
    type: 'dong',
    parentId: 'gangnam',
    displayOrder: 8,
  },
  // 서초구 동
  {
    id: 'seocho-dong',
    name: '서초동',
    type: 'dong',
    parentId: 'seocho',
    displayOrder: 1,
  },
  {
    id: 'bangbae-dong',
    name: '방배동',
    type: 'dong',
    parentId: 'seocho',
    displayOrder: 2,
  },
  {
    id: 'yangjae-dong',
    name: '양재동',
    type: 'dong',
    parentId: 'seocho',
    displayOrder: 3,
  },
  {
    id: 'naegok-dong',
    name: '내곡동',
    type: 'dong',
    parentId: 'seocho',
    displayOrder: 4,
  },
  {
    id: 'banpo-dong',
    name: '반포동',
    type: 'dong',
    parentId: 'seocho',
    displayOrder: 5,
  },
  // 송파구 동
  {
    id: 'jamsil-dong',
    name: '잠실동',
    type: 'dong',
    parentId: 'songpa',
    displayOrder: 1,
  },
  {
    id: 'songpa-dong',
    name: '송파동',
    type: 'dong',
    parentId: 'songpa',
    displayOrder: 2,
  },
  {
    id: 'garak-dong',
    name: '가락동',
    type: 'dong',
    parentId: 'songpa',
    displayOrder: 3,
  },
  {
    id: 'munjeong-dong',
    name: '문정동',
    type: 'dong',
    parentId: 'songpa',
    displayOrder: 4,
  },
  {
    id: 'ogeum-dong',
    name: '오금동',
    type: 'dong',
    parentId: 'songpa',
    displayOrder: 5,
  },
  // 종로구 동
  {
    id: 'gwanghwamun-dong',
    name: '광화문동',
    type: 'dong',
    parentId: 'jongno',
    displayOrder: 1,
  },
  {
    id: 'samcheong-dong',
    name: '삼청동',
    type: 'dong',
    parentId: 'jongno',
    displayOrder: 2,
  },
  {
    id: 'bukchon-dong',
    name: '북촌동',
    type: 'dong',
    parentId: 'jongno',
    displayOrder: 3,
  },
  {
    id: 'insadong',
    name: '인사동',
    type: 'dong',
    parentId: 'jongno',
    displayOrder: 4,
  },
]

// DB 초기화
export const db = globalForDb.__db ??= {
  campaigns: seedCampaigns(),
  media: seedMedia(),
  users: seedUsers(),
  admins: seedAdmins(),
  bookmarks: [],
  enterpriseCampaignDrafts: [],
  aiCampaignReports: [],
  mediaTypes: seedMediaTypes(),
  locations: seedLocations(),
  adminMediaCategories: seedAdminMediaCategories(),
  inquiries: seedInquiries(),
  activityLogs: seedActivityLogs(),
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

// 문의 관련 함수
export async function getInquiries(): Promise<Inquiry[]> {
  await mockLatency(200)
  // User 정보를 포함하여 반환
  return db.inquiries.map(inquiry => ({
    ...inquiry,
    user: db.users.find(u => u.id === inquiry.userId)
  }))
}

export async function getInquiryById(id: string): Promise<Inquiry | null> {
  await mockLatency(150)
  const inquiry = db.inquiries.find(i => i.id === id)
  if (!inquiry) return null

  return {
    ...inquiry,
    user: db.users.find(u => u.id === inquiry.userId)
  }
}

export async function updateInquiry(id: string, updates: Partial<Inquiry>): Promise<Inquiry | null> {
  await mockLatency(200)
  const index = db.inquiries.findIndex(i => i.id === id)
  if (index === -1) return null

  db.inquiries[index] = {
    ...db.inquiries[index],
    ...updates,
    ...(updates.status === 'completed' && !db.inquiries[index].completedAt ? {
      completedAt: new Date().toISOString()
    } : {}),
    ...(updates.adminResponse && !db.inquiries[index].respondedAt ? {
      respondedAt: new Date().toISOString()
    } : {})
  }

  return getInquiryById(id)
}

export async function createInquiry(inquiry: Omit<Inquiry, 'id' | 'createdAt'>): Promise<Inquiry> {
  await mockLatency(200)
  const newInquiry: Inquiry = {
    ...inquiry,
    id: generateId(),
    createdAt: new Date().toISOString(),
  }

  db.inquiries.push(newInquiry)
  return newInquiry
}

// 데이터 리셋
export function resetMockData(): void {
  db.campaigns = seedCampaigns()
  db.media = seedMedia()
  db.users = seedUsers()
  db.admins = seedAdmins()
  db.bookmarks = []
  db.enterpriseCampaignDrafts = []
  db.aiCampaignReports = []
  db.mediaTypes = seedMediaTypes()
  db.locations = seedLocations()
  db.adminMediaCategories = seedAdminMediaCategories()
  db.inquiries = seedInquiries()
  db.activityLogs = seedActivityLogs()
}