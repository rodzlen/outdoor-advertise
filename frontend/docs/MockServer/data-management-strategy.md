# Mock 데이터 관리 전략

## 📊 데이터 구조 설계

### 1. 핵심 데이터 모델

```typescript
// 캠페인 데이터 모델
interface Campaign {
  id: string
  name: string
  status: 'draft' | 'active' | 'completed' | 'paused'
  advertiserType: 'enterprise' | 'local'
  budget: number
  startDate: string
  endDate: string
  targetAudience: {
    ageRange: [number, number]
    gender: 'all' | 'male' | 'female'
    interests: string[]
    locations: string[]
  }
  media: string[] // Media IDs
  performance?: {
    impressions: number
    clicks: number
    conversions: number
  }
  createdAt: string
  updatedAt: string
}

// 매체 데이터 모델
interface Media {
  id: string
  name: string
  type: 'digital' | 'outdoor' | 'transit'
  category: 'billboard' | 'screen' | 'poster' | 'vehicle'
  location: {
    lat: number
    lng: number
    address: string
    district: string
    city: string
  }
  specifications: {
    width: number
    height: number
    resolution?: string
    format?: string[]
  }
  pricing: {
    basePrice: number
    currency: 'KRW'
    period: 'day' | 'week' | 'month'
    discounts?: {
      longTerm?: number // 장기 할인율
      bulk?: number // 대량 할인율
    }
  }
  availability: {
    status: 'available' | 'booked' | 'maintenance'
    calendar: BookingSlot[]
  }
  traffic: {
    daily: number
    peakHours: string[]
    demographics: object
  }
  images: string[]
  tags: string[]
}

// 사용자 데이터 모델
interface User {
  id: string
  email: string
  name: string
  company?: string
  role: 'advertiser' | 'admin' | 'viewer'
  type: 'enterprise' | 'local'
  profile: {
    phone?: string
    address?: string
    businessNumber?: string
  }
  preferences: {
    notifications: boolean
    language: 'ko' | 'en'
    currency: 'KRW' | 'USD'
  }
  createdAt: string
  lastLoginAt: string
}

// 북마크 데이터 모델
interface Bookmark {
  id: string
  userId: string
  mediaId: string
  tags?: string[]
  notes?: string
  createdAt: string
}
```

## 🌱 시드 데이터 전략

### 1. 리얼리스틱한 시드 데이터 생성

```typescript
// src/lib/server/seeds/campaignSeeds.ts
export function generateCampaignSeeds(count: number = 10): Campaign[] {
  const templates = [
    {
      namePattern: '{season} 프로모션 캠페인',
      advertiserType: 'enterprise' as const,
      budgetRange: [5000000, 50000000],
      duration: 30,
    },
    {
      namePattern: '{district} 지역 홍보',
      advertiserType: 'local' as const,
      budgetRange: [1000000, 5000000],
      duration: 14,
    },
    {
      namePattern: '{product} 신제품 런칭',
      advertiserType: 'enterprise' as const,
      budgetRange: [10000000, 100000000],
      duration: 60,
    },
  ]

  const seasons = ['봄', '여름', '가을', '겨울']
  const districts = ['강남', '홍대', '명동', '강북', '여의도']
  const products = ['스마트폰', '자동차', '화장품', '의류', '식품']

  return Array.from({ length: count }, (_, i) => {
    const template = templates[i % templates.length]
    const status = getRandomStatus(i)
    const dates = generateDateRange(template.duration)

    return {
      id: `campaign-${i + 1}`,
      name: generateName(template.namePattern, { seasons, districts, products }),
      status,
      advertiserType: template.advertiserType,
      budget: randomInRange(...template.budgetRange),
      startDate: dates.start,
      endDate: dates.end,
      targetAudience: generateTargetAudience(),
      media: selectRandomMedia(3, 8),
      performance: status === 'active' ? generatePerformance() : undefined,
      createdAt: dates.created,
      updatedAt: dates.updated,
    }
  })
}
```

### 2. 매체 시드 데이터

```typescript
// src/lib/server/seeds/mediaSeeds.ts
export function generateMediaSeeds(): Media[] {
  const locations = [
    { name: '강남역', lat: 37.498, lng: 127.028, traffic: 500000 },
    { name: '홍대입구역', lat: 37.557, lng: 126.925, traffic: 350000 },
    { name: '명동', lat: 37.563, lng: 126.986, traffic: 400000 },
    { name: '여의도', lat: 37.522, lng: 126.924, traffic: 200000 },
    { name: '광화문', lat: 37.571, lng: 126.976, traffic: 300000 },
  ]

  const mediaTypes = [
    {
      type: 'digital' as const,
      category: 'screen' as const,
      specs: { width: 20, height: 10, resolution: '4K' },
      priceRange: [500000, 2000000],
    },
    {
      type: 'outdoor' as const,
      category: 'billboard' as const,
      specs: { width: 10, height: 5 },
      priceRange: [300000, 1000000],
    },
    {
      type: 'transit' as const,
      category: 'vehicle' as const,
      specs: { width: 2, height: 1 },
      priceRange: [100000, 500000],
    },
  ]

  const media: Media[] = []

  locations.forEach((location, locIndex) => {
    mediaTypes.forEach((mediaType, typeIndex) => {
      for (let i = 0; i < 3; i++) {
        const id = `media-${locIndex}-${typeIndex}-${i}`
        media.push({
          id,
          name: `${location.name} ${getMediaTypeName(mediaType)} ${i + 1}`,
          type: mediaType.type,
          category: mediaType.category,
          location: {
            lat: location.lat + Math.random() * 0.01,
            lng: location.lng + Math.random() * 0.01,
            address: generateAddress(location.name),
            district: location.name,
            city: '서울특별시',
          },
          specifications: mediaType.specs,
          pricing: {
            basePrice: randomInRange(...mediaType.priceRange),
            currency: 'KRW',
            period: 'month',
            discounts: {
              longTerm: 10,
              bulk: 15,
            },
          },
          availability: {
            status: getRandomAvailability(),
            calendar: generateBookingCalendar(),
          },
          traffic: {
            daily: location.traffic,
            peakHours: ['08:00-09:00', '18:00-19:00'],
            demographics: generateDemographics(),
          },
          images: [`/images/media/${id}-1.jpg`, `/images/media/${id}-2.jpg`],
          tags: generateTags(location.name, mediaType.type),
        })
      }
    })
  })

  return media
}
```

## 🔄 데이터 생명주기 관리

### 1. 데이터 초기화 프로세스

```mermaid
flowchart TD
    START[서버 시작] --> CHECK{글로벌 DB 존재?}
    CHECK -->|No| CREATE[새 DB 생성]
    CHECK -->|Yes| VALIDATE[데이터 검증]

    CREATE --> SEED[시드 데이터 로드]
    SEED --> INIT[초기화 완료]

    VALIDATE --> CORRUPT{데이터 손상?}
    CORRUPT -->|Yes| RESET[데이터 리셋]
    CORRUPT -->|No| INIT

    RESET --> SEED

    INIT --> READY[Mock DB 준비]

    style START fill:#4caf50
    style READY fill:#2196f3
    style RESET fill:#ff9800
```

### 2. 데이터 유지 전략

```typescript
// src/lib/server/persistence.ts

// HMR 대응 - globalThis 활용
const globalForDb = globalThis as unknown as {
  __db: MockDatabase
  __dbVersion: number
  __dbInitTime: string
}

// 데이터 버전 관리
export function initializeDatabase(): MockDatabase {
  const currentVersion = 1

  // 버전 체크
  if (globalForDb.__dbVersion !== currentVersion) {
    console.log('DB version mismatch, reinitializing...')
    return createFreshDatabase()
  }

  // 기존 데이터 재사용
  if (globalForDb.__db) {
    console.log('Reusing existing database')
    return globalForDb.__db
  }

  // 새 데이터베이스 생성
  return createFreshDatabase()
}

function createFreshDatabase(): MockDatabase {
  const db = {
    campaigns: generateCampaignSeeds(20),
    media: generateMediaSeeds(),
    users: generateUserSeeds(10),
    bookmarks: [],
  }

  // 글로벌 저장
  globalForDb.__db = db
  globalForDb.__dbVersion = 1
  globalForDb.__dbInitTime = new Date().toISOString()

  return db
}
```

### 3. 데이터 일관성 보장

```typescript
// src/lib/server/validation.ts

export function validateDataIntegrity(db: MockDatabase): ValidationResult {
  const errors: string[] = []

  // 1. ID 중복 체크
  checkDuplicateIds(db.campaigns, 'campaigns', errors)
  checkDuplicateIds(db.media, 'media', errors)

  // 2. 참조 무결성 체크
  db.campaigns.forEach(campaign => {
    campaign.media.forEach(mediaId => {
      if (!db.media.find(m => m.id === mediaId)) {
        errors.push(`Campaign ${campaign.id} references non-existent media ${mediaId}`)
      }
    })
  })

  // 3. 날짜 일관성 체크
  db.campaigns.forEach(campaign => {
    if (new Date(campaign.startDate) > new Date(campaign.endDate)) {
      errors.push(`Campaign ${campaign.id} has invalid date range`)
    }
  })

  return {
    valid: errors.length === 0,
    errors,
  }
}
```

## 🎯 데이터 시나리오

### 1. 기업 광고주 시나리오

```typescript
const enterpriseScenarios = {
  // 대규모 캠페인
  largeCampaign: {
    budget: 50000000,
    duration: 90,
    mediaCount: 20,
    locations: ['강남', '홍대', '명동', '여의도'],
    performance: {
      impressions: 5000000,
      clicks: 50000,
      conversions: 5000,
    }
  },

  // 타겟팅 캠페인
  targetedCampaign: {
    budget: 20000000,
    duration: 30,
    mediaCount: 10,
    targetAudience: {
      ageRange: [20, 35],
      gender: 'female',
      interests: ['패션', '뷰티', '라이프스타일'],
    }
  },

  // 시즈널 캠페인
  seasonalCampaign: {
    budget: 30000000,
    duration: 14,
    mediaCount: 15,
    timing: 'holiday', // 명절, 연말 등
  }
}
```

### 2. 로컬 광고주 시나리오

```typescript
const localScenarios = {
  // 지역 상점
  localStore: {
    budget: 2000000,
    duration: 30,
    mediaCount: 3,
    radius: 2, // 2km 반경
    targetLocal: true,
  },

  // 이벤트 홍보
  eventPromotion: {
    budget: 5000000,
    duration: 7,
    mediaCount: 5,
    urgency: 'high',
  },

  // 신규 오픈
  grandOpening: {
    budget: 10000000,
    duration: 14,
    mediaCount: 8,
    specialOffer: true,
  }
}
```

## 🔧 데이터 조작 API

### 1. 데이터 리셋

```typescript
// src/lib/server/dataManagement.ts

export function resetData(options?: ResetOptions) {
  const {
    keepUsers = false,
    keepBookmarks = false,
    scenario = 'default'
  } = options || {}

  // 선택적 리셋
  db.campaigns = generateCampaignSeeds(20)
  db.media = generateMediaSeeds()

  if (!keepUsers) {
    db.users = generateUserSeeds(10)
  }

  if (!keepBookmarks) {
    db.bookmarks = []
  }

  // 시나리오별 데이터 생성
  if (scenario !== 'default') {
    applyScenario(scenario)
  }

  return { success: true, message: 'Data reset complete' }
}
```

### 2. 데이터 시뮬레이션

```typescript
// src/lib/server/simulation.ts

export class DataSimulator {
  // 시간 경과 시뮬레이션
  simulateTimeProgress(days: number) {
    db.campaigns.forEach(campaign => {
      if (campaign.status === 'active') {
        // 성과 데이터 업데이트
        campaign.performance = {
          impressions: Math.floor(Math.random() * 100000 * days),
          clicks: Math.floor(Math.random() * 1000 * days),
          conversions: Math.floor(Math.random() * 100 * days),
        }

        // 종료일 체크
        if (new Date(campaign.endDate) < new Date()) {
          campaign.status = 'completed'
        }
      }
    })
  }

  // 사용자 활동 시뮬레이션
  simulateUserActivity(userId: string) {
    // 북마크 추가
    const randomMedia = db.media[Math.floor(Math.random() * db.media.length)]
    db.bookmarks.push({
      id: generateId(),
      userId,
      mediaId: randomMedia.id,
      createdAt: new Date().toISOString(),
    })

    // 캠페인 생성
    const newCampaign = generateCampaignSeeds(1)[0]
    newCampaign.id = generateId()
    db.campaigns.push(newCampaign)
  }

  // 매체 가용성 변경
  updateMediaAvailability() {
    db.media.forEach(media => {
      // 랜덤하게 가용성 변경
      if (Math.random() > 0.9) {
        media.availability.status =
          media.availability.status === 'available' ? 'booked' : 'available'
      }
    })
  }
}
```

## 📈 성능 최적화

### 1. 인덱싱 전략

```typescript
// src/lib/server/indexing.ts

class IndexManager {
  private indexes = new Map<string, Map<any, any[]>>()

  // 인덱스 생성
  createIndex<T extends { id: string }>(
    collection: T[],
    field: keyof T
  ) {
    const index = new Map<any, T[]>()

    collection.forEach(item => {
      const key = item[field]
      if (!index.has(key)) {
        index.set(key, [])
      }
      index.get(key)!.push(item)
    })

    this.indexes.set(`${collection}-${String(field)}`, index)
  }

  // 인덱스 활용 검색
  findByIndex<T>(
    collectionName: string,
    field: string,
    value: any
  ): T[] {
    const indexKey = `${collectionName}-${field}`
    const index = this.indexes.get(indexKey)

    if (!index) {
      throw new Error(`Index ${indexKey} not found`)
    }

    return index.get(value) || []
  }
}

// 사용 예시
const indexManager = new IndexManager()
indexManager.createIndex(db.campaigns, 'status')
indexManager.createIndex(db.media, 'type')

// 빠른 조회
const activeCampaigns = indexManager.findByIndex('campaigns', 'status', 'active')
```

### 2. 캐싱 전략

```typescript
// src/lib/server/caching.ts

class CacheManager {
  private cache = new Map<string, CacheEntry>()
  private ttl = 5 * 60 * 1000 // 5분

  set(key: string, value: any, customTTL?: number) {
    this.cache.set(key, {
      value,
      expiry: Date.now() + (customTTL || this.ttl),
    })
  }

  get(key: string) {
    const entry = this.cache.get(key)

    if (!entry) return null

    if (Date.now() > entry.expiry) {
      this.cache.delete(key)
      return null
    }

    return entry.value
  }

  invalidate(pattern?: string) {
    if (!pattern) {
      this.cache.clear()
      return
    }

    // 패턴 매칭 무효화
    for (const key of this.cache.keys()) {
      if (key.includes(pattern)) {
        this.cache.delete(key)
      }
    }
  }
}
```

## 🛡️ 데이터 보안

### 1. 민감 정보 마스킹

```typescript
// src/lib/server/security.ts

export function maskSensitiveData<T>(data: T): T {
  const masked = JSON.parse(JSON.stringify(data))

  // 사용자 정보 마스킹
  if ('email' in masked) {
    masked.email = maskEmail(masked.email)
  }

  if ('phone' in masked) {
    masked.phone = maskPhone(masked.phone)
  }

  if ('businessNumber' in masked) {
    masked.businessNumber = '***-**-*****'
  }

  return masked
}

function maskEmail(email: string): string {
  const [local, domain] = email.split('@')
  const maskedLocal = local[0] + '*'.repeat(local.length - 2) + local[local.length - 1]
  return `${maskedLocal}@${domain}`
}

function maskPhone(phone: string): string {
  return phone.replace(/(\d{3})-(\d{4})-(\d{4})/, '$1-****-$3')
}
```

### 2. 접근 제어

```typescript
// src/lib/server/accessControl.ts

export function checkAccess(
  userId: string,
  resource: string,
  action: string
): boolean {
  const user = db.users.find(u => u.id === userId)

  if (!user) return false

  // 역할 기반 접근 제어
  const permissions = {
    admin: ['create', 'read', 'update', 'delete'],
    advertiser: ['create', 'read', 'update'],
    viewer: ['read'],
  }

  return permissions[user.role]?.includes(action) || false
}
```

## 📋 모니터링 및 디버깅

### 1. 데이터 통계

```typescript
// src/lib/server/statistics.ts

export function getDataStatistics() {
  return {
    totals: {
      campaigns: db.campaigns.length,
      media: db.media.length,
      users: db.users.length,
      bookmarks: db.bookmarks.length,
    },
    campaigns: {
      byStatus: groupBy(db.campaigns, 'status'),
      byType: groupBy(db.campaigns, 'advertiserType'),
      avgBudget: average(db.campaigns.map(c => c.budget)),
    },
    media: {
      byType: groupBy(db.media, 'type'),
      byAvailability: groupBy(db.media, 'availability.status'),
      avgPrice: average(db.media.map(m => m.pricing.basePrice)),
    },
    health: {
      dataIntegrity: validateDataIntegrity(db),
      lastReset: globalForDb.__dbInitTime,
      version: globalForDb.__dbVersion,
    }
  }
}
```

### 2. 디버그 도구

```typescript
// src/lib/server/debug.ts

export const debugTools = {
  // 데이터 덤프
  dumpData: () => {
    if (process.env.NODE_ENV !== 'development') return null
    return JSON.stringify(db, null, 2)
  },

  // 특정 데이터 검색
  findById: (collection: string, id: string) => {
    return db[collection]?.find(item => item.id === id)
  },

  // 데이터 수정 (개발용)
  updateData: (collection: string, id: string, updates: any) => {
    const item = db[collection]?.find(item => item.id === id)
    if (item) {
      Object.assign(item, updates)
      return item
    }
    return null
  },

  // 쿼리 실행
  query: (fn: (db: MockDatabase) => any) => {
    return fn(db)
  }
}
```

## ✅ 베스트 프랙티스

1. **타입 안전성 유지**
   - 모든 데이터 모델에 TypeScript 인터페이스 정의
   - strict mode 활성화

2. **일관된 ID 생성**
   - UUID 또는 타임스탬프 기반 ID 사용
   - 중복 방지 메커니즘

3. **리얼리스틱한 데이터**
   - 실제 비즈니스 시나리오 반영
   - 다양한 엣지 케이스 포함

4. **성능 고려**
   - 대량 데이터 테스트
   - 인덱싱 및 캐싱 활용

5. **개발 편의성**
   - 데이터 리셋 기능
   - 시나리오별 데이터 세트
   - 디버깅 도구 제공