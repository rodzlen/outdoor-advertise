## FEATURE:

체계적인 더미 데이터 시스템 구축 - 실제 서비스와 유사한 더미 데이터 생성 및 관리 시스템

## EXAMPLES:

### 1. 더미 데이터 구조 정의
```typescript
// lib/mock-data/types.ts
export interface MockUser {
  id: string
  email: string
  name: string
  businessName?: string
  businessNumber?: string
  phone?: string
  role: 'user' | 'admin'
  createdAt: string
}

export interface MockCampaign {
  id: string
  userId: string
  name: string
  type: 'RANGE_BASED' | 'LOCATION_BASED'
  status: 'DRAFT' | 'INQUIRY' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED'
  budget: number
  startDate: string
  endDate: string
  targetRegions: string[]
  selectedMedia: string[]
  aiRecommendations?: {
    score: number
    reason: string
    suggestedMedia: string[]
  }
  createdAt: string
  updatedAt: string
}

export interface MockMedia {
  id: string
  name: string
  category: 'BILLBOARD' | 'SUBWAY' | 'BUS_STOP' | 'APARTMENT'
  subCategory?: string
  location: string
  address: string
  coordinates: { lat: number; lng: number }
  basePrice: number
  images: string[]
  specs: Record<string, any>
  rating: number
  reviewCount: number
  isActive: boolean
}
```

### 2. 더미 데이터 생성기 구현
```typescript
// lib/mock-data/generators.ts
import { faker } from '@faker-js/faker/locale/ko'

export class MockDataGenerator {
  static generateUsers(count: number = 20): MockUser[] {
    return Array.from({ length: count }, (_, i) => ({
      id: `user-${i + 1}`,
      email: faker.internet.email(),
      name: faker.person.fullName(),
      businessName: faker.company.name(),
      businessNumber: this.generateBusinessNumber(),
      phone: faker.phone.number('010-####-####'),
      role: i === 0 ? 'admin' : 'user',
      createdAt: faker.date.past().toISOString()
    }))
  }
  
  static generateCampaigns(userId: string, count: number = 10): MockCampaign[] {
    const statuses = ['DRAFT', 'INQUIRY', 'ACTIVE', 'COMPLETED', 'CANCELLED']
    const regions = ['강남구', '서초구', '종로구', '마포구', '영등포구', '송파구']
    
    return Array.from({ length: count }, (_, i) => {
      const startDate = faker.date.future()
      const endDate = new Date(startDate)
      endDate.setDate(endDate.getDate() + faker.number.int({ min: 7, max: 90 }))
      
      return {
        id: `campaign-${Date.now()}-${i}`,
        userId,
        name: `${faker.company.buzzPhrase()} 캠페인`,
        type: faker.helpers.arrayElement(['RANGE_BASED', 'LOCATION_BASED']),
        status: faker.helpers.arrayElement(statuses),
        budget: faker.number.int({ min: 1000000, max: 50000000 }),
        startDate: startDate.toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0],
        targetRegions: faker.helpers.arrayElements(regions, { min: 1, max: 3 }),
        selectedMedia: [],
        aiRecommendations: Math.random() > 0.5 ? {
          score: faker.number.float({ min: 0.7, max: 0.95, precision: 0.01 }),
          reason: '선택하신 지역의 유동인구가 많은 매체입니다',
          suggestedMedia: [`media-${faker.number.int({ min: 1, max: 20 })}`]
        } : undefined,
        createdAt: faker.date.past().toISOString(),
        updatedAt: faker.date.recent().toISOString()
      }
    })
  }
  
  static generateBusinessNumber(): string {
    const first = faker.number.int({ min: 100, max: 999 })
    const second = faker.number.int({ min: 10, max: 99 })
    const third = faker.number.int({ min: 10000, max: 99999 })
    return `${first}-${second}-${third}`
  }
}
```

### 3. 실제 데이터 기반 더미 매체 생성
```typescript
// lib/mock-data/media-data.ts
export const REAL_LOCATIONS = {
  BILLBOARD: [
    { name: '강남역 1번 출구', lat: 37.497942, lng: 127.027619, traffic: 500000 },
    { name: '신촌 로터리', lat: 37.555946, lng: 126.936857, traffic: 300000 },
    { name: '홍대입구', lat: 37.554474, lng: 126.923806, traffic: 400000 },
    { name: '명동 입구', lat: 37.563514, lng: 126.983362, traffic: 450000 },
    { name: '잠실역 광장', lat: 37.513131, lng: 127.100110, traffic: 350000 }
  ],
  SUBWAY: [
    { name: '강남역', line: '2호선', lat: 37.497175, lng: 127.027926 },
    { name: '신림역', line: '2호선', lat: 37.484147, lng: 126.929715 },
    { name: '홍대입구역', line: '2호선', lat: 37.557192, lng: 126.925381 },
    { name: '시청역', line: '1호선', lat: 37.565894, lng: 126.975284 }
  ]
}

export function generateRealMediaData(): MockMedia[] {
  const media: MockMedia[] = []
  
  // 전광판 생성
  REAL_LOCATIONS.BILLBOARD.forEach((loc, idx) => {
    media.push({
      id: `billboard-${idx + 1}`,
      name: `${loc.name} 대형 전광판`,
      category: 'BILLBOARD',
      subCategory: 'DIGITAL',
      location: '서울특별시',
      address: `서울특별시 ${loc.name}`,
      coordinates: { lat: loc.lat, lng: loc.lng },
      basePrice: 3000000 + (loc.traffic / 100000) * 500000,
      images: [
        `/samples/billboard-${idx + 1}-1.jpg`,
        `/samples/billboard-${idx + 1}-2.jpg`
      ],
      specs: {
        size: '15m x 10m',
        resolution: '1920x1080',
        type: 'LED',
        visibility: `일 평균 ${loc.traffic.toLocaleString()}명`
      },
      rating: 4.0 + Math.random() * 0.5,
      reviewCount: faker.number.int({ min: 10, max: 100 }),
      isActive: true
    })
  })
  
  return media
}
```

### 4. 로컬 스토리지 기반 Mock API
```typescript
// lib/mock-data/mock-api.ts
export class MockAPI {
  private static STORAGE_PREFIX = 'mock_'
  
  // 초기화
  static initialize() {
    if (!localStorage.getItem(`${this.STORAGE_PREFIX}initialized`)) {
      const users = MockDataGenerator.generateUsers(20)
      const media = generateRealMediaData()
      
      this.saveData('users', users)
      this.saveData('media', media)
      
      // 각 사용자별 캠페인 생성
      users.forEach(user => {
        const campaigns = MockDataGenerator.generateCampaigns(
          user.id, 
          faker.number.int({ min: 0, max: 5 })
        )
        this.saveData(`campaigns_${user.id}`, campaigns)
      })
      
      localStorage.setItem(`${this.STORAGE_PREFIX}initialized`, 'true')
    }
  }
  
  // 데이터 저장/로드
  private static saveData<T>(key: string, data: T) {
    localStorage.setItem(
      `${this.STORAGE_PREFIX}${key}`,
      JSON.stringify(data)
    )
  }
  
  private static loadData<T>(key: string): T | null {
    const data = localStorage.getItem(`${this.STORAGE_PREFIX}${key}`)
    return data ? JSON.parse(data) : null
  }
  
  // API 메서드들
  static async getMedia(filters?: {
    category?: string
    location?: string
    priceRange?: [number, number]
  }) {
    await this.delay() // 네트워크 지연 시뮬레이션
    
    let media = this.loadData<MockMedia[]>('media') || []
    
    if (filters) {
      if (filters.category) {
        media = media.filter(m => m.category === filters.category)
      }
      if (filters.location) {
        media = media.filter(m => m.location.includes(filters.location))
      }
      if (filters.priceRange) {
        media = media.filter(m => 
          m.basePrice >= filters.priceRange[0] && 
          m.basePrice <= filters.priceRange[1]
        )
      }
    }
    
    return { data: media, error: null }
  }
  
  static async getCampaigns(userId: string) {
    await this.delay()
    const campaigns = this.loadData<MockCampaign[]>(`campaigns_${userId}`) || []
    return { data: campaigns, error: null }
  }
  
  private static delay(ms: number = 300) {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}
```

## DOCUMENTATION:

### 필수 참조 문서:
- **Faker.js**: https://fakerjs.dev/guide/
- **LocalStorage API**: https://developer.mozilla.org/ko/docs/Web/API/Window/localStorage

### 필요한 패키지:
```bash
npm install @faker-js/faker
```

## OTHER CONSIDERATIONS:

### 구현 필요 사항:

1. **초기화 스크립트**
   ```typescript
   // app/layout.tsx 또는 별도 초기화 파일
   useEffect(() => {
     MockAPI.initialize()
   }, [])
   ```

2. **샘플 이미지 준비**
   - `/public/samples/billboard-*.jpg`
   - `/public/samples/subway-*.jpg`
   - 또는 placeholder 서비스 활용

3. **데이터 일관성**
   - ID 참조 무결성 유지
   - 날짜 논리성 (시작일 < 종료일)
   - 상태 전이 규칙 준수

4. **개발 도구**
   - 데이터 리셋 버튼
   - Mock 데이터 뷰어
   - 시나리오별 데이터 세트

### 데이터 관리 전략:
- JSON 파일 기반 시드 데이터
- 런타임 생성 및 수정
- 세션별 데이터 격리
- 개발/테스트 환경 구분