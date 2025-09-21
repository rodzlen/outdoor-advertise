// Vercel 배포 환경 대응을 위해 server-only 제거
// import 'server-only'

// 타입 정의
export interface Campaign {
  id: string
  name: string
  advertiser?: string  // 광고주 이름
  status: 'planning' | 'inquiring' | 'active' | 'completed'  // 계획중 | 문의중 | 진행중 | 종료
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
    dong?: string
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

// 문의 타입
export interface Inquiry {
  id: string
  userId: string
  user?: User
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
  changes?: Record<string, unknown>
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
    inquiries: Inquiry[]
    activityLogs: ActivityLog[]
  }
}

// 시드 데이터
const seedCampaigns = (): Campaign[] => [
  {
    id: '1',
    name: '코엑스 브랜딩 홍보 캠페인',
    advertiser: '삼성전자',
    status: 'planning',
    budget: 480000000,
    budgetDisplay: '4억 8천만 원',
    advertiserType: 'enterprise',
    startDate: '2025-07-01',
    endDate: '2025-08-31',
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
    updatedAt: '2025-01-15T00:00:00Z',
  },
  {
    id: '2',
    name: '강남대로 브라운성형외과 전광판',
    advertiser: '브라운성형외과',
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
    advertiser: 'LG전자',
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
    advertiser: '강남 카페',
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
    advertiser: '현대자동차',
    status: 'planning',
    budget: 320000000,
    budgetDisplay: '3억 2천만 원',
    advertiserType: 'enterprise',
    startDate: '2024-09-01',
    endDate: '2024-11-30',
    description: '강남역 대형 LED 전광판을 통한 브랜드 광고',
    objectives: ['브랜드 인지도 향상', '고급 이미지 구축'],
    targetAudience: '강남 방문객 및 직장인',
    imageUrl: '/image/광고예제-2.png',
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
    updatedAt: '2025-01-15T00:00:00Z',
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
    category: 'subway',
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
      'https://picsum.photos/1200/700?random=21',
      'https://picsum.photos/1200/700?random=22',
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
    price: 15000000,
    priceUnit: 'month',
    availability: 'booked',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 1,
      height: 0.5,
      format: '포스터',
    },
    exposureInfo: '상시 노출',
    rating: 4.2,
    tags: ['대중교통', '반복노출', '출퇴근시간'],
    description: '서울 지하철 2호선 전동차 내부 광고판으로, 출퇴근 시간 반복 노출을 통한 높은 광고 효과를 제공합니다.',
    detailInfo: '광고 위치: 전동차 내부 상단\n노출 시간: 운행 시간 전체 (05:30 - 01:00)\n일일 승객: 약 200만명\n타겟: 직장인 및 학생층',
    deliveryOptions: [
      { id: 'd3-1', name: '전체 노선', description: '2호선 전체 차량', price: 15000000, priceUnit: 'month' },
      { id: 'd3-2', name: '강남권', description: '강남-삼성-선릉 구간', price: 10000000, priceUnit: 'month' },
      { id: 'd3-3', name: '강북권', description: '을지로-시청-신촌 구간', price: 8000000, priceUnit: 'month' },
    ],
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
      dong: '삼성동',
    },
    price: 200000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-2.png',
    specifications: {
      width: 15,
      height: 8,
      resolution: '4K',
      format: 'LED',
    },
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
      dong: '명동',
    },
    price: 90000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 10,
      height: 6,
      format: '옥외광고',
    },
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
      dong: '역삼동',
    },
    price: 30000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-2.png',
    specifications: {
      width: 2,
      height: 1.5,
      format: '디지털 사이니지',
    },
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
      dong: '도곡동',
    },
    price: 30000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-3.png',
    specifications: {
      width: 0.5,
      height: 0.8,
      format: '디지털 디스플레이',
    },
    exposureInfo: '상시 노출',
    rating: 4.1,
    tags: ['아파트', '주거지역', '고소득층'],
    description: '테헤란로 비즈니스 중심가에 위치한 버스정류장 디지털 광고로, 출퇴근 시간 높은 노출 효과를 보장합니다.',
    detailInfo: '화면 크기: 2m × 1.5m\n해상도: FHD (1920×1080)\n운영 시간: 05:00 - 01:00\n위치: 버스정류장 쉐터',
    deliveryOptions: [
      { id: 'd6-1', name: '20초', description: '1일 50회 송출', price: 30000000, priceUnit: 'month' },
      { id: 'd6-2', name: '15초', description: '1일 70회 송출', price: 25000000, priceUnit: 'month' },
      { id: 'd6-3', name: '10초', description: '1일 100회 송출', price: 18000000, priceUnit: 'month' },
    ],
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
      dong: '여의도동',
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
    exposureInfo: '25초 (1일 110회)',
    rating: 4.9,
    tags: ['금융중심', '비즈니스', '프리미엄'],
    description: '테헤란로 비즈니스 중심가에 위치한 버스정류장 디지털 광고로, 출퇴근 시간 높은 노출 효과를 보장합니다.',
    detailInfo: '화면 크기: 2m × 1.5m\n해상도: FHD (1920×1080)\n운영 시간: 05:00 - 01:00\n위치: 버스정류장 쉐터',
    deliveryOptions: [
      { id: 'd6-1', name: '20초', description: '1일 50회 송출', price: 30000000, priceUnit: 'month' },
      { id: 'd6-2', name: '15초', description: '1일 70회 송출', price: 25000000, priceUnit: 'month' },
      { id: 'd6-3', name: '10초', description: '1일 100회 송출', price: 18000000, priceUnit: 'month' },
    ],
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
      dong: '서초동',
    },
    price: 22000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-2.png',
    specifications: {
      width: 4,
      height: 2.5,
      resolution: 'FHD',
      format: 'LCD',
    },
    exposureInfo: '20초 (1일 90회)',
    rating: 4.4,
    tags: ['교통요지', '직장인', '강남접근성'],
    description: '서울역 메인 통로에 위치한 디지털 광고판으로, 지하철 1,4호선, KTX 환승객에게 노출됩니다.',
    detailInfo: '화면 크기: 8m × 4m\n위치: 서울역 대합실\n일일 승객: 약 50만명\n운영 시간: 05:30 - 24:00',
    deliveryOptions: [
      { id: 'd9-1', name: '30초', description: '1일 60회 송출', price: 22000000, priceUnit: 'month' },
      { id: 'd9-2', name: '20초', description: '1일 90회 송출', price: 18000000, priceUnit: 'month' },
      { id: 'd9-3', name: '10초', description: '1일 150회 송출', price: 14000000, priceUnit: 'month' },
    ],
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
      dong: '잠실동',
    },
    price: 50000000,
    priceUnit: 'month',
    availability: 'booked',
    imageUrl: '/image/광고예제-3.png',
    specifications: {
      width: 25,
      height: 15,
      resolution: '8K',
      format: 'LED',
    },
    exposureInfo: '30초 (1일 150회)',
    rating: 5.0,
    tags: ['랜드마크', '프리미엄', '관광명소'],
    description: '잠실 롯데타워 외벽에 설치된 초대형 LED 전광판으로, 서울의 랜드마크에서 최고의 가시성을 제공합니다.',
    detailInfo: '화면 크기: 25m × 15m\n해상도: 8K UHD\n위치: 롯데타워 외벽\n가시거리: 반경 2km',
    deliveryOptions: [
      { id: 'd10-1', name: '60초', description: '프리미엄 패키지', price: 50000000, priceUnit: 'month' },
      { id: 'd10-2', name: '30초', description: '스탠다드 패키지', price: 35000000, priceUnit: 'month' },
      { id: 'd10-3', name: '15초', description: '베이직 패키지', price: 25000000, priceUnit: 'month' },
    ],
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
      dong: '성수동',
    },
    price: 9000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 2,
      height: 1.5,
      format: '디지털 사이니지',
    },
    exposureInfo: '15초 (1일 70회)',
    rating: 4.2,
    tags: ['핫플레이스', 'MZ세대', '카페거리'],
    description: '성수동 핫플레이스 주요 버스정류장의 디지털 광고판으로, MZ세대와 카페 방문객에게 효과적인 노출이 가능합니다.',
    detailInfo: '화면 크기: 2m × 1.5m\n위치: 성수역 2번 출구 버스정류장\n타겟: 20-30대 트렌드세터\n운영 시간: 05:00 - 01:00',
    deliveryOptions: [
      { id: 'd11-1', name: '20초', description: '1일 60회 송출', price: 9000000, priceUnit: 'month' },
      { id: 'd11-2', name: '15초', description: '1일 80회 송출', price: 7500000, priceUnit: 'month' },
      { id: 'd11-3', name: '10초', description: '1일 120회 송출', price: 6000000, priceUnit: 'month' },
    ],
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
      dong: '신도림동',
    },
    price: 22000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-2.png',
    specifications: {
      width: 12,
      height: 8,
      resolution: '4K',
      format: 'LED',
    },
    exposureInfo: '20초 (1일 100회)',
    rating: 4.5,
    tags: ['쇼핑몰', '지역중심', '대형마트'],
    description: '디큐브시티 쇼핑몰 외벽 대형 LED 전광판으로, 구로·금천·광명 지역 거주민에게 높은 노출을 보장합니다.',
    detailInfo: '화면 크기: 12m × 8m\n해상도: 4K UHD\n위치: 디큐브시티 정면\n일일 방문객: 약 15만명',
    deliveryOptions: [
      { id: 'd12-1', name: '30초', description: '1일 70회 송출', price: 22000000, priceUnit: 'month' },
      { id: 'd12-2', name: '20초', description: '1일 100회 송출', price: 18000000, priceUnit: 'month' },
      { id: 'd12-3', name: '15초', description: '1일 130회 송출', price: 15000000, priceUnit: 'month' },
    ],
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
      dong: '을지로동',
    },
    price: 1600000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-3.png',
    specifications: {
      width: 3.5,
      height: 2,
      resolution: 'FHD',
      format: 'LCD',
    },
    exposureInfo: '15초 (1일 80회)',
    rating: 4.3,
    tags: ['도심', '비즈니스', '환승역'],
    description: '을지로 입구역 메인 통로에 위치한 디지털 광고로, 2호선 환승객과 도심 직장인에게 효과적인 노출을 제공합니다.',
    detailInfo: '화면 크기: 3.5m × 2m\n해상도: FHD (1920×1080)\n위치: 2호선 대합실\n일일 이용객: 약 15만명',
    deliveryOptions: [
      { id: 'd13-1', name: '20초', description: '1일 60회 송출', price: 16000000, priceUnit: 'month' },
      { id: 'd13-2', name: '15초', description: '1일 80회 송출', price: 13000000, priceUnit: 'month' },
      { id: 'd13-3', name: '10초', description: '1일 120회 송출', price: 10000000, priceUnit: 'month' },
    ],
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
      dong: '개포동',
    },
    price: 750000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-2.png',
    specifications: {
      width: 0.5,
      height: 0.8,
      format: '디지털 디스플레이',
    },
    exposureInfo: '상시 노출',
    rating: 4.0,
    tags: ['아파트', '고급주거', '패밀리'],
    description: '강남 자이 아파트 단지 내 엘리베이터 디지털 광고로, 고소득 거주민에게 반복적인 노출이 가능합니다.',
    detailInfo: '화면 크기: 50cm × 80cm\n위치: 30개동 엘리베이터 내부\n세대수: 총 1,200세대\n운영 시간: 24시간',
    deliveryOptions: [
      { id: 'd14-1', name: '프리미엄', description: '전체 동 노출', price: 750000, priceUnit: 'month' },
      { id: 'd14-2', name: '스탠다드', description: '20개동 노출', price: 550000, priceUnit: 'month' },
      { id: 'd14-3', name: '베이직', description: '10개동 노출', price: 350000, priceUnit: 'month' },
    ],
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
    price: 24000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-3.png',
    specifications: {
      width: 6,
      height: 3.5,
      resolution: '4K',
      format: 'LCD',
    },
    exposureInfo: '20초 (1일 100회)',
    rating: 4.6,
    tags: ['IT중심', '스타트업', '테크기업'],
    description: '판교역 디지털 사이니지로, IT 기업 직장인과 테크 관심층에게 효과적인 노출을 보장합니다.',
    detailInfo: '화면 크기: 5m × 3m\n해상도: FHD\n위치: 신분당선 대합실\n타겟: IT 직장인 20-40대',
    deliveryOptions: [
      { id: 'd15-1', name: '30초', description: '1일 60회 송출', price: 24000000, priceUnit: 'month' },
      { id: 'd15-2', name: '20초', description: '1일 90회 송출', price: 19000000, priceUnit: 'month' },
      { id: 'd15-3', name: '15초', description: '1일 120회 송출', price: 15000000, priceUnit: 'month' },
    ],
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
      dong: '화양동',
    },
    price: 19000000,
    priceUnit: 'month',
    availability: 'booked',
    imageUrl: '/image/광고예제-2.png',
    specifications: {
      width: 10,
      height: 6,
      format: '옥외광고',
    },
    exposureInfo: '20초 (1일 90회)',
    rating: 4.4,
    tags: ['대학가', '젊은층', '먹자골목'],
    description: '건대입구 로데오거리 주요 지점의 대형 전광판으로, 대학생과 젊은 층에게 높은 노출을 보장합니다.',
    detailInfo: '화면 크기: 10m × 6m\n위치: 건대 로데오거리 메인\n타겟: 20대 대학생 및 직장인\n운영 시간: 10:00 - 02:00',
    deliveryOptions: [
      { id: 'd16-1', name: '30초', description: '1일 60회 송출', price: 19000000, priceUnit: 'month' },
      { id: 'd16-2', name: '20초', description: '1일 90회 송출', price: 15000000, priceUnit: 'month' },
      { id: 'd16-3', name: '15초', description: '1일 120회 송출', price: 12000000, priceUnit: 'month' },
    ],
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
      dong: '상계동',
    },
    price: 700000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-3.png',
    specifications: {
      width: 2,
      height: 1.5,
      format: '디지털 사이니지',
    },
    exposureInfo: '15초 (1일 60회)',
    rating: 4.1,
    tags: ['주거밀집', '교육중심', '가족단위'],
    description: '노원역 주요 버스정류장 디지털 광고로, 노원·도봉 지역 주민과 학생들에게 효과적인 노출을 제공합니다.',
    detailInfo: '화면 크기: 2m × 1.5m\n위치: 노원역 4번 출구 버스정류장\n타겟: 가족 단위, 학생\n운영 시간: 05:00 - 01:00',
    deliveryOptions: [
      { id: 'd17-1', name: '20초', description: '1일 50회 송출', price: 7000000, priceUnit: 'month' },
      { id: 'd17-2', name: '15초', description: '1일 70회 송출', price: 5500000, priceUnit: 'month' },
      { id: 'd17-3', name: '10초', description: '1일 100회 송출', price: 4000000, priceUnit: 'month' },
    ],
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
      dong: '신사동',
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
    exposureInfo: '25초 (1일 100회)',
    rating: 4.7,
    tags: ['패션거리', '트렌드', '럭셔리'],
    description: '신사동 가로수길 메인 거리의 대형 LED 전광판으로, 패션과 트렌드에 관심 있는 고소득층에게 프리미엄 노출을 제공합니다.',
    detailInfo: '화면 크기: 14m × 8m\n해상도: 4K UHD\n위치: 가로수길 메인 교차로\n타겟: 20-40대 트렌드세터',
    deliveryOptions: [
      { id: 'd18-1', name: '30초', description: '1일 80회 송출', price: 28000000, priceUnit: 'month' },
      { id: 'd18-2', name: '25초', description: '1일 100회 송출', price: 24000000, priceUnit: 'month' },
      { id: 'd18-3', name: '15초', description: '1일 150회 송출', price: 18000000, priceUnit: 'month' },
    ],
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
      dong: '목동',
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
      dong: '공항동',
    },
    price: 3200000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-2.png',
    specifications: {
      width: 16,
      height: 9,
      resolution: '4K',
      format: 'LED',
    },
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
      dong: '청담동',
    },
    price: 38000000,
    priceUnit: 'month',
    availability: 'booked',
    imageUrl: '/image/광고예제-3.png',
    specifications: {
      width: 20,
      height: 12,
      resolution: '4K',
      format: 'LED',
    },
    exposureInfo: '30초 (1일 100회)',
    rating: 4.9,
    tags: ['명품', '럭셔리', 'VIP'],
    description: '청담동 명품거리 대형 LED 전광판으로, 럭셔리 브랜드와 VIP 고객들에게 최고의 노출을 제공합니다.',
    detailInfo: '화면 크기: 20m × 12m\n해상도: 4K UHD\n위치: 청담 명품거리\n타겟: VIP 고객층',
    deliveryOptions: [
      { id: 'd21-1', name: '60초', description: '럭셔리 패키지', price: 38000000, priceUnit: 'month' },
      { id: 'd21-2', name: '30초', description: '프리미엄 패키지', price: 28000000, priceUnit: 'month' },
      { id: 'd21-3', name: '20초', description: '스탠다드 패키지', price: 20000000, priceUnit: 'month' },
    ],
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
      dong: '행당동',
    },
    price: 21000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 5,
      height: 3,
      resolution: 'FHD',
      format: 'LCD',
    },
    exposureInfo: '20초 (1일 100회)',
    rating: 4.5,
    tags: ['환승역', '대형역사', '유동인구'],
    description: '왕십리역 환승센터 디지털 광고판으로, 2,5,분당선 환승 승객들에게 높은 노출을 보장합니다.',
    detailInfo: '화면 크기: 5m × 3m\n해상도: FHD\n위치: 환승통로 중앙\n일일 승객: 약 40만명',
    deliveryOptions: [
      { id: 'd22-1', name: '30초', description: '1일 70회 송출', price: 21000000, priceUnit: 'month' },
      { id: 'd22-2', name: '20초', description: '1일 100회 송출', price: 17000000, priceUnit: 'month' },
      { id: 'd22-3', name: '15초', description: '1일 130회 송출', price: 14000000, priceUnit: 'month' },
    ],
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
      dong: '대치동',
    },
    price: 26000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-2.png',
    specifications: {
      width: 15,
      height: 9,
      resolution: '4K',
      format: 'LED',
    },
    exposureInfo: '25초 (1일 110회)',
    rating: 4.6,
    tags: ['오피스', 'IT기업', '스타트업'],
    description: '선릉역 테헤란로 비즈니스 지구 대형 LED 전광판으로, IT기업 및 스타트업 직장인들에게 효과적인 노출을 보장합니다.',
    detailInfo: '화면 크기: 15m × 9m\n해상도: 4K UHD\n위치: 테헤란로 메인\n타겟: 20-40대 직장인',
    deliveryOptions: [
      { id: 'd23-1', name: '30초', description: '1일 80회 송출', price: 26000000, priceUnit: 'month' },
      { id: 'd23-2', name: '25초', description: '1일 95회 송출', price: 22000000, priceUnit: 'month' },
      { id: 'd23-3', name: '20초', description: '1일 120회 송출', price: 18000000, priceUnit: 'month' },
    ],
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
      dong: '구로동',
    },
    price: 12000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-3.png',
    specifications: {
      width: 8,
      height: 5,
      format: '옥외광고',
    },
    exposureInfo: '20초 (1일 80회)',
    rating: 4.0,
    tags: ['다문화', '지역상권', '먹거리'],
    description: '대림역 차이나타운 메인 거리 전광판으로, 다문화 지역의 특성을 활용한 타겟 마케팅이 가능합니다.',
    detailInfo: '화면 크기: 8m × 5m\n위치: 차이나타운 메인거리\n타겟: 다문화 가족\n운영 시간: 09:00 - 23:00',
    deliveryOptions: [
      { id: 'd24-1', name: '30초', description: '1일 60회 송출', price: 12000000, priceUnit: 'month' },
      { id: 'd24-2', name: '20초', description: '1일 90회 송출', price: 9500000, priceUnit: 'month' },
      { id: 'd24-3', name: '15초', description: '1일 120회 송출', price: 7500000, priceUnit: 'month' },
    ],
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
      dong: '삼성동',
    },
    price: 19000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 4,
      height: 2.5,
      resolution: 'FHD',
      format: 'LCD',
    },
    exposureInfo: '20초 (1일 90회)',
    rating: 4.4,
    tags: ['쇼핑몰연결', '비즈니스', '컨벤션'],
    description: '삼성중앙역-코엑스몰 연결통로 디지털 광고판으로, 비즈니스 방문객과 쇼핑객에게 효과적인 노출을 보장합니다.',
    detailInfo: '화면 크기: 4m × 2.5m\n해상도: FHD\n위치: 지하 연결통로\n일일 통행량: 약 20만명',
    deliveryOptions: [
      { id: 'd25-1', name: '25초', description: '1일 70회 송출', price: 19000000, priceUnit: 'month' },
      { id: 'd25-2', name: '20초', description: '1일 90회 송출', price: 15000000, priceUnit: 'month' },
      { id: 'd25-3', name: '15초', description: '1일 120회 송출', price: 12000000, priceUnit: 'month' },
    ],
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
      dong: '신촌동',
    },
    price: 23000000,
    priceUnit: 'month',
    availability: 'booked',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 12,
      height: 8,
      format: '옥외광고',
    },
    exposureInfo: '25초 (1일 100회)',
    rating: 4.5,
    tags: ['대학가', '백화점', '젊은층'],
    description: '신촌 현대백화점 외벽 대형 전광판으로, 대학생과 젊은 직장인들에게 높은 노출을 보장합니다.',
    detailInfo: '화면 크기: 12m × 8m\n위치: 현대백화점 외벽\n타겟: 20-30대 고객층\n운영 시간: 10:00 - 22:00',
    deliveryOptions: [
      { id: 'd26-1', name: '30초', description: '1일 70회 송출', price: 23000000, priceUnit: 'month' },
      { id: 'd26-2', name: '25초', description: '1일 85회 송출', price: 19000000, priceUnit: 'month' },
      { id: 'd26-3', name: '20초', description: '1일 105회 송출', price: 15000000, priceUnit: 'month' },
    ],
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
      dong: '압구정동',
    },
    price: 42000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 22,
      height: 14,
      resolution: '8K',
      format: 'LED',
    },
    exposureInfo: '30초 (1일 120회)',
    rating: 4.9,
    tags: ['백화점', '명품관', '부유층'],
    description: '압구정 갤러리아 백화점 초대형 LED 전광판으로, 최고급 럭셔리 브랜드 홍보에 최적화된 프리미엄 매체입니다.',
    detailInfo: '화면 크기: 22m × 14m\n해상도: 8K UHD\n위치: 갤러리아 정면\n타겟: VIP 고객층',
    deliveryOptions: [
      { id: 'd27-1', name: '60초', description: '럭셔리 패키지', price: 42000000, priceUnit: 'month' },
      { id: 'd27-2', name: '45초', description: '프리미엄 패키지', price: 35000000, priceUnit: 'month' },
      { id: 'd27-3', name: '30초', description: '스탠다드 패키지', price: 28000000, priceUnit: 'month' },
    ],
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
      dong: '서교동',
    },
    price: 28000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 15,
      height: 10,
      resolution: '4K',
      format: 'LED',
    },
    exposureInfo: '20초 (1일 150회)',
    rating: 4.6,
    tags: ['대학가', '젊은층', '유동인구'],
    description: '홍대입구역 메인 거리 대형 LED 전광판으로, 대학가의 활기찬 분위기와 젊은 층의 트렌드에 민감한 타겟에게 효과적입니다.',
    detailInfo: '화면 크기: 15m × 10m\n해상도: 4K UHD\n위치: 홍대입구역 9번 출구\n일일 유동인구: 약 35만명',
    deliveryOptions: [
      { id: 'd62-1', name: '30초', description: '1일 100회 송출', price: 28000000, priceUnit: 'month' },
      { id: 'd62-2', name: '20초', description: '1일 150회 송출', price: 22000000, priceUnit: 'month' },
      { id: 'd62-3', name: '15초', description: '1일 200회 송출', price: 18000000, priceUnit: 'month' },
    ],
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
      dong: '이태원동',
    },
    price: 22000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 12,
      height: 8,
      resolution: '4K',
      format: 'LED',
    },
    exposureInfo: '15초 (1일 120회)',
    rating: 4.4,
    tags: ['외국인', '관광지', '음식점'],
    description: '이태원 메인거리 LED 전광판으로, 다문화 지역의 특성을 살린 글로벌 타겟 마케팅이 가능합니다.',
    detailInfo: '화면 크기: 12m × 8m\n해상도: 4K UHD\n위치: 이태원 메인거리\n타겟: 외국인 및 다문화 가족',
    deliveryOptions: [
      { id: 'd63-1', name: '20초', description: '1일 80회 송출', price: 22000000, priceUnit: 'month' },
      { id: 'd63-2', name: '15초', description: '1일 120회 송출', price: 18000000, priceUnit: 'month' },
      { id: 'd63-3', name: '10초', description: '1일 180회 송출', price: 14000000, priceUnit: 'month' },
    ],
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
      dong: '성수동',
    },
    price: 26000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 14,
      height: 9,
      resolution: '4K',
      format: 'LED',
    },
    exposureInfo: '20초 (1일 130회)',
    rating: 4.7,
    tags: ['트렌디', '카페', 'MZ세대'],
    description: '성수동 핫플레이스 팔업스토어 거리 LED 전광판으로, MZ세대와 트렌드 세터들에게 강력한 어필을 제공합니다.',
    detailInfo: '화면 크기: 14m × 9m\n해상도: 4K UHD\n위치: 성수 핫플 거리\n타겟: 20-30대 MZ세대',
    deliveryOptions: [
      { id: 'd64-1', name: '25초', description: '1일 100회 송출', price: 26000000, priceUnit: 'month' },
      { id: 'd64-2', name: '20초', description: '1일 130회 송출', price: 21000000, priceUnit: 'month' },
      { id: 'd64-3', name: '15초', description: '1일 170회 송출', price: 17000000, priceUnit: 'month' },
    ],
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
      dong: '을지로동',
    },
    price: 32000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 18,
      height: 12,
      resolution: '4K',
      format: 'LED',
    },
    exposureInfo: '25초 (1일 110회)',
    rating: 4.5,
    tags: ['비즈니스', '오피스', '공공기관'],
    description: '을지로입구역 시청광장 근처 대형 LED 전광판으로, 비즈니스 중심가와 공공기관 방문객에게 효과적인 노출을 보장합니다.',
    detailInfo: '화면 크기: 18m × 12m\n해상도: 4K UHD\n위치: 시청광장 인근\n타겟: 비즈니스맨 및 공무원',
    deliveryOptions: [
      { id: 'd65-1', name: '30초', description: '1일 80회 송출', price: 32000000, priceUnit: 'month' },
      { id: 'd65-2', name: '25초', description: '1일 110회 송출', price: 26000000, priceUnit: 'month' },
      { id: 'd65-3', name: '20초', description: '1일 150회 송출', price: 22000000, priceUnit: 'month' },
    ],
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
      dong: '종로동',
    },
    price: 24000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 16,
      height: 10,
      resolution: '4K',
      format: 'LED',
    },
    exposureInfo: '20초 (1일 100회)',
    rating: 4.3,
    tags: ['전통시장', '관광지', '역사지구'],
    description: '종로3가역 종각 타워 LED 전광판으로, 전통과 현대가 어우러진 상권과 역사 문화 관광객에게 효과적입니다.',
    detailInfo: '화면 크기: 16m × 10m\n해상도: 4K UHD\n위치: 종각 타워 외벽\n타겟: 관광객 및 전통상권 방문객',
    deliveryOptions: [
      { id: 'd66-1', name: '25초', description: '1일 80회 송출', price: 24000000, priceUnit: 'month' },
      { id: 'd66-2', name: '20초', description: '1일 100회 송출', price: 19000000, priceUnit: 'month' },
      { id: 'd66-3', name: '15초', description: '1일 130회 송출', price: 15000000, priceUnit: 'month' },
    ],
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
      dong: '광희동',
    },
    price: 35000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 20,
      height: 15,
      resolution: '8K',
      format: 'LED',
    },
    exposureInfo: '30초 (1일 140회)',
    rating: 4.8,
    tags: ['패션', '디자인', '문화행사'],
    description: '동대문역 DDP 광장 초대형 LED 전광판으로, 디자인과 패션의 중심지에서 창의적 브랜드 청중에게 어필합니다.',
    detailInfo: '화면 크기: 20m × 15m\n해상도: 8K UHD\n위치: DDP 광장 주변\n타겟: 디자이너 및 패션 관심층',
    deliveryOptions: [
      { id: 'd67-1', name: '45초', description: '프리미엄 패키지', price: 35000000, priceUnit: 'month' },
      { id: 'd67-2', name: '30초', description: '스탠다드 패키지', price: 28000000, priceUnit: 'month' },
      { id: 'd67-3', name: '20초', description: '베이직 패키지', price: 22000000, priceUnit: 'month' },
    ],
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
      dong: '한강로동',
    },
    price: 38000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 24,
      height: 16,
      resolution: '8K',
      format: 'LED',
    },
    exposureInfo: '30초 (1일 150회)',
    rating: 4.9,
    tags: ['교통허브', '여행객', '비즈니스'],
    description: '서울역 KTX 광장 초대형 LED 전광판으로, 전국에서 모이는 여행객과 비즈니스 고객들에게 최고의 노출을 제공합니다.',
    detailInfo: '화면 크기: 24m × 16m\n해상도: 8K UHD\n위치: 서울역 KTX 광장\n일일 승객: 약 40만명',
    deliveryOptions: [
      { id: 'd68-1', name: '45초', description: '프리미엄 패키지', price: 38000000, priceUnit: 'month' },
      { id: 'd68-2', name: '30초', description: '스탠다드 패키지', price: 30000000, priceUnit: 'month' },
      { id: 'd68-3', name: '20초', description: '베이직 패키지', price: 24000000, priceUnit: 'month' },
    ],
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
      dong: '상계동',
    },
    price: 18000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 12,
      height: 8,
      resolution: '4K',
      format: 'LED',
    },
    exposureInfo: '15초 (1일 90회)',
    rating: 4.2,
    tags: ['주거지역', '백화점', '가족'],
    description: '노원역 롯데백화점 LED 전광판으로, 주거밀집지역 가족 단위 고객들에게 신뢰받는 브랜드 이미지를 구축할 수 있습니다.',
    detailInfo: '화면 크기: 12m × 8m\n해상도: 4K UHD\n위치: 롯데백화점 외벽\n타겟: 30-50대 가족층',
    deliveryOptions: [
      { id: 'd69-1', name: '20초', description: '1일 70회 송출', price: 18000000, priceUnit: 'month' },
      { id: 'd69-2', name: '15초', description: '1일 90회 송출', price: 14000000, priceUnit: 'month' },
      { id: 'd69-3', name: '10초', description: '1일 120회 송출', price: 11000000, priceUnit: 'month' },
    ],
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
      dong: '목동',
    },
    price: 20000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 14,
      height: 9,
      resolution: '4K',
      format: 'LED',
    },
    exposureInfo: '20초 (1일 100회)',
    rating: 4.3,
    tags: ['주거지역', '백화점', '학원가'],
    description: '목동역 현대백화점 LED 전광판으로, 교육특구의 특성을 살린 학부모와 주거민들에게 효과적인 노출을 보장합니다.',
    detailInfo: '화면 크기: 14m × 9m\n해상도: 4K UHD\n위치: 현대백화점 외벽\n타겟: 교육열정 학부모',
    deliveryOptions: [
      { id: 'd70-1', name: '25초', description: '1일 80회 송출', price: 20000000, priceUnit: 'month' },
      { id: 'd70-2', name: '20초', description: '1일 100회 송출', price: 16000000, priceUnit: 'month' },
      { id: 'd70-3', name: '15초', description: '1일 130회 송출', price: 13000000, priceUnit: 'month' },
    ],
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
      dong: '천호동',
    },
    price: 16000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 10,
      height: 7,
      resolution: '4K',
      format: 'LED',
    },
    exposureInfo: '15초 (1일 80회)',
    rating: 4.1,
    tags: ['쇼핑거리', '음식점', '유흥가'],
    description: '천호역 로데오거리 LED 전광판으로, 강동구 지역 상권과 연합한 지역 브랜드 홍보가 가능합니다.',
    detailInfo: '화면 크기: 10m × 7m\n해상도: 4K UHD\n위치: 천호 로데오거리\n타겟: 20-40대 지역주민',
    deliveryOptions: [
      { id: 'd71-1', name: '20초', description: '1일 60회 송출', price: 16000000, priceUnit: 'month' },
      { id: 'd71-2', name: '15초', description: '1일 80회 송출', price: 13000000, priceUnit: 'month' },
      { id: 'd71-3', name: '10초', description: '1일 110회 송출', price: 10000000, priceUnit: 'month' },
    ],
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
      dong: '상봉동',
    },
    price: 14000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 10,
      height: 6,
      resolution: '2K',
      format: 'LED',
    },
    exposureInfo: '15초 (1일 70회)',
    rating: 4.0,
    tags: ['버스터미널', '환승역', '유동인구'],
    description: '상봉역 터미널 LED 전광판으로, 버스터미널 이용객과 중랑구 지역주민들에게 효과적인 노출을 보장합니다.',
    detailInfo: '화면 크기: 10m × 6m\n해상도: 2K\n위치: 상봉역 버스터미널\n일일 이용객: 약 8만명',
    deliveryOptions: [
      { id: 'd72-1', name: '20초', description: '1일 50회 송출', price: 14000000, priceUnit: 'month' },
      { id: 'd72-2', name: '15초', description: '1일 70회 송출', price: 11000000, priceUnit: 'month' },
      { id: 'd72-3', name: '10초', description: '1일 100회 송출', price: 8500000, priceUnit: 'month' },
    ],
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
    price: 15000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 12,
      height: 8,
      resolution: '4K',
      format: 'LED',
    },
    exposureInfo: '20초 (1일 90회)',
    rating: 4.2,
    tags: ['백화점', 'KTX역', '상업지구'],
    description: '수원역 AK플라자 LED 전광판으로, KTX 이용객과 경기 남부 지역 주민들에게 광역 노출을 보장합니다.',
    detailInfo: '화면 크기: 12m × 8m\n해상도: 4K UHD\n위치: AK플라자 외벽\n일일 이용객: KTX 약 10만명',
    deliveryOptions: [
      { id: 'd73-1', name: '25초', description: '1일 70회 송출', price: 15000000, priceUnit: 'month' },
      { id: 'd73-2', name: '20초', description: '1일 90회 송출', price: 12000000, priceUnit: 'month' },
      { id: 'd73-3', name: '15초', description: '1일 120회 송출', price: 10000000, priceUnit: 'month' },
    ],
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
    price: 23000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 15,
      height: 10,
      resolution: '4K',
      format: 'LED',
    },
    exposureInfo: '20초 (1일 110회)',
    rating: 4.5,
    tags: ['백화점', '오피스', '주거지역'],
    description: '분당 서현역 AK플라자 LED 전광판으로, 분당 신도시의 고소등 주민과 오피스 근무자들에게 효과적인 노출을 보장합니다.',
    detailInfo: '화면 크기: 15m × 10m\n해상도: 4K UHD\n위치: AK플라자 외벽\n타겟: 고소등 분당 주민',
    deliveryOptions: [
      { id: 'd74-1', name: '25초', description: '1일 80회 송출', price: 23000000, priceUnit: 'month' },
      { id: 'd74-2', name: '20초', description: '1일 110회 송출', price: 18000000, priceUnit: 'month' },
      { id: 'd74-3', name: '15초', description: '1일 150회 송출', price: 15000000, priceUnit: 'month' },
    ],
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
    price: 28000000,
    priceUnit: 'month',
    availability: 'available',
    imageUrl: '/image/광고예제-1.png',
    specifications: {
      width: 18,
      height: 12,
      resolution: '4K',
      format: 'LED',
    },
    exposureInfo: '25초 (1일 120회)',
    rating: 4.6,
    tags: ['IT기업', '스타트업', '테크노밸리'],
    description: '판교역 테크노밸리 LED 전광판으로, 글로벌 IT기업과 스타트업 직장인들에게 B2B 브랜드링 기회를 제공합니다.',
    detailInfo: '화면 크기: 18m × 12m\n해상도: 4K UHD\n위치: 판교역 테크노밸리\n타겟: IT 전문가 20-40대',
    deliveryOptions: [
      { id: 'd75-1', name: '30초', description: '1일 90회 송출', price: 28000000, priceUnit: 'month' },
      { id: 'd75-2', name: '25초', description: '1일 120회 송출', price: 23000000, priceUnit: 'month' },
      { id: 'd75-3', name: '20초', description: '1일 160회 송출', price: 19000000, priceUnit: 'month' },
    ],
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


// 문의 시드 데이터
const seedInquiries = (): Inquiry[] => [
  {
    id: 'inq-1',
    userId: '2',
    category: 'media',
    relatedId: '1',
    relatedType: 'media',
    subject: '강남역 전광판 문의(기본 데이터)',
    message: '강남역 대형 전광판 광고 진행하고 싶습니다. 상담 요청드립니다.',
    status: 'pending',
    priority: 'high',
    createdAt: '2024-01-18T09:00:00Z',
  },
  {
    id: 'inq-2',
    userId: '3',
    category: 'campaign',
    subject: '캠페인 견적 문의 (기본 데이터)',
    message: '3개월 캠페인 진행 시 예상 비용이 궁금합니다.',
    status: 'processing',
    priority: 'medium',
    assignedTo: 'admin-2',
    createdAt: '2024-01-17T14:30:00Z',
  },
  {
    id: 'inq-3',
    userId: '4',
    category: 'other',
    subject: '광고 송출 형식 문의 (기본 데이터)',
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
  // 마포구 동
  {
    id: 'seogyo-dong',
    name: '서교동',
    type: 'dong',
    parentId: 'mapo',
    displayOrder: 1,
  },
  {
    id: 'hapjeong-dong',
    name: '합정동',
    type: 'dong',
    parentId: 'mapo',
    displayOrder: 2,
  },
  {
    id: 'sangsu-dong',
    name: '상수동',
    type: 'dong',
    parentId: 'mapo',
    displayOrder: 3,
  },
  {
    id: 'mangwon-dong',
    name: '망원동',
    type: 'dong',
    parentId: 'mapo',
    displayOrder: 4,
  },
  {
    id: 'yeonnam-dong',
    name: '연남동',
    type: 'dong',
    parentId: 'mapo',
    displayOrder: 5,
  },
  {
    id: 'dohwa-dong',
    name: '도화동',
    type: 'dong',
    parentId: 'mapo',
    displayOrder: 6,
  },
  {
    id: 'gongdeok-dong',
    name: '공덕동',
    type: 'dong',
    parentId: 'mapo',
    displayOrder: 7,
  },
  // 중구 동
  {
    id: 'myeong-dong',
    name: '명동',
    type: 'dong',
    parentId: 'jung',
    displayOrder: 1,
  },
  {
    id: 'euljiro-dong',
    name: '을지로동',
    type: 'dong',
    parentId: 'jung',
    displayOrder: 2,
  },
  {
    id: 'sogong-dong',
    name: '소공동',
    type: 'dong',
    parentId: 'jung',
    displayOrder: 3,
  },
  {
    id: 'hoehyeon-dong',
    name: '회현동',
    type: 'dong',
    parentId: 'jung',
    displayOrder: 4,
  },
  {
    id: 'jungnim-dong',
    name: '중림동',
    type: 'dong',
    parentId: 'jung',
    displayOrder: 5,
  },
  // 영등포구 동
  {
    id: 'yeouido-dong',
    name: '여의도동',
    type: 'dong',
    parentId: 'yeongdeungpo',
    displayOrder: 1,
  },
  {
    id: 'yeongdeungpo-dong',
    name: '영등포동',
    type: 'dong',
    parentId: 'yeongdeungpo',
    displayOrder: 2,
  },
  {
    id: 'singil-dong',
    name: '신길동',
    type: 'dong',
    parentId: 'yeongdeungpo',
    displayOrder: 3,
  },
  {
    id: 'daerim-dong-ydp',
    name: '대림동',
    type: 'dong',
    parentId: 'yeongdeungpo',
    displayOrder: 4,
  },
  {
    id: 'dangsan-dong',
    name: '당산동',
    type: 'dong',
    parentId: 'yeongdeungpo',
    displayOrder: 5,
  },
  // 광진구 동
  {
    id: 'gunja-dong',
    name: '군자동',
    type: 'dong',
    parentId: 'gwangjin',
    displayOrder: 1,
  },
  {
    id: 'neung-dong',
    name: '능동',
    type: 'dong',
    parentId: 'gwangjin',
    displayOrder: 2,
  },
  {
    id: 'gwangjang-dong',
    name: '광장동',
    type: 'dong',
    parentId: 'gwangjin',
    displayOrder: 3,
  },
  {
    id: 'jayang-dong',
    name: '자양동',
    type: 'dong',
    parentId: 'gwangjin',
    displayOrder: 4,
  },
  {
    id: 'hwayang-dong',
    name: '화양동',
    type: 'dong',
    parentId: 'gwangjin',
    displayOrder: 5,
  },
  // 성동구 동
  {
    id: 'seongsu-dong',
    name: '성수동',
    type: 'dong',
    parentId: 'seongdong',
    displayOrder: 1,
  },
  {
    id: 'geumho-dong',
    name: '금호동',
    type: 'dong',
    parentId: 'seongdong',
    displayOrder: 2,
  },
  {
    id: 'oksu-dong',
    name: '옥수동',
    type: 'dong',
    parentId: 'seongdong',
    displayOrder: 3,
  },
  {
    id: 'haengdang-dong',
    name: '행당동',
    type: 'dong',
    parentId: 'seongdong',
    displayOrder: 4,
  },
  {
    id: 'wangsimni-dong',
    name: '왕십리동',
    type: 'dong',
    parentId: 'seongdong',
    displayOrder: 5,
  },
  // 용산구 동
  {
    id: 'itaewon-dong',
    name: '이태원동',
    type: 'dong',
    parentId: 'yongsan',
    displayOrder: 1,
  },
  {
    id: 'hannam-dong',
    name: '한남동',
    type: 'dong',
    parentId: 'yongsan',
    displayOrder: 2,
  },
  {
    id: 'yongsan-dong',
    name: '용산동',
    type: 'dong',
    parentId: 'yongsan',
    displayOrder: 3,
  },
  {
    id: 'hangangro-dong',
    name: '한강로동',
    type: 'dong',
    parentId: 'yongsan',
    displayOrder: 4,
  },
  {
    id: 'bogwang-dong',
    name: '보광동',
    type: 'dong',
    parentId: 'yongsan',
    displayOrder: 5,
  },
  // 서대문구 동
  {
    id: 'sinchon-dong',
    name: '신촌동',
    type: 'dong',
    parentId: 'seodaemun',
    displayOrder: 1,
  },
  {
    id: 'yeonhui-dong',
    name: '연희동',
    type: 'dong',
    parentId: 'seodaemun',
    displayOrder: 2,
  },
  {
    id: 'hongje-dong',
    name: '홍제동',
    type: 'dong',
    parentId: 'seodaemun',
    displayOrder: 3,
  },
  {
    id: 'bukgajwa-dong',
    name: '북가좌동',
    type: 'dong',
    parentId: 'seodaemun',
    displayOrder: 4,
  },
  {
    id: 'chungjeongro-dong',
    name: '충정로동',
    type: 'dong',
    parentId: 'seodaemun',
    displayOrder: 5,
  },
  // 관악구 동
  {
    id: 'sillim-dong',
    name: '신림동',
    type: 'dong',
    parentId: 'gwanak',
    displayOrder: 1,
  },
  {
    id: 'bongcheon-dong',
    name: '봉천동',
    type: 'dong',
    parentId: 'gwanak',
    displayOrder: 2,
  },
  {
    id: 'nakseongdae-dong',
    name: '낙성대동',
    type: 'dong',
    parentId: 'gwanak',
    displayOrder: 3,
  },
  {
    id: 'inheon-dong',
    name: '인헌동',
    type: 'dong',
    parentId: 'gwanak',
    displayOrder: 4,
  },
  {
    id: 'namhyeon-dong',
    name: '남현동',
    type: 'dong',
    parentId: 'gwanak',
    displayOrder: 5,
  },
  // 구로구 동
  {
    id: 'guro-dong',
    name: '구로동',
    type: 'dong',
    parentId: 'guro',
    displayOrder: 1,
  },
  {
    id: 'sindorim-dong',
    name: '신도림동',
    type: 'dong',
    parentId: 'guro',
    displayOrder: 2,
  },
  {
    id: 'garibong-dong',
    name: '가리봉동',
    type: 'dong',
    parentId: 'guro',
    displayOrder: 3,
  },
  {
    id: 'oryu-dong',
    name: '오류동',
    type: 'dong',
    parentId: 'guro',
    displayOrder: 4,
  },
  {
    id: 'gaebong-dong',
    name: '개봉동',
    type: 'dong',
    parentId: 'guro',
    displayOrder: 5,
  },
  // 강서구 동
  {
    id: 'balsan-dong',
    name: '발산동',
    type: 'dong',
    parentId: 'gangseo',
    displayOrder: 1,
  },
  {
    id: 'ujangsan-dong',
    name: '우장산동',
    type: 'dong',
    parentId: 'gangseo',
    displayOrder: 2,
  },
  {
    id: 'hwagok-dong',
    name: '화곡동',
    type: 'dong',
    parentId: 'gangseo',
    displayOrder: 3,
  },
  {
    id: 'gayang-dong',
    name: '가양동',
    type: 'dong',
    parentId: 'gangseo',
    displayOrder: 4,
  },
  {
    id: 'gonghang-dong',
    name: '공항동',
    type: 'dong',
    parentId: 'gangseo',
    displayOrder: 5,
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
  db.inquiries = seedInquiries()
  db.activityLogs = seedActivityLogs()
}