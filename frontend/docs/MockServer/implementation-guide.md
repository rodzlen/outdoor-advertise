# Mock Server 구현 가이드

## 📚 개요

이 문서는 Adrover 프로젝트에서 백엔드 개발 없이 프론트엔드 개발을 진행하기 위한 Mock Server 구현 가이드입니다. Next.js Route Handler와 서버 메모리 DB를 활용하여 실제 API와 동일한 인터페이스를 제공합니다.

## 🎯 핵심 목표

1. **백엔드 독립적 개발**: 백엔드 API가 준비되지 않아도 프론트엔드 개발 가능
2. **실제와 동일한 인터페이스**: 마이그레이션 시 코드 변경 최소화
3. **개발 편의성**: HMR 지원, 데이터 유지, 디버깅 도구 제공
4. **타입 안전성**: TypeScript로 전체 시스템 타입 보장

## 🏗️ 아키텍처 구성 요소

### 1. Mock DB (서버 메모리 데이터베이스)

#### 위치: `src/lib/server/mockDb.ts`

```typescript
// 핵심 구조
interface MockDatabase {
  campaigns: Campaign[]
  media: Media[]
  users: User[]
  bookmarks: Bookmark[]
}

// HMR 대응 글로벌 메모리 구조
const globalForDb = globalThis as unknown as {
  __db: MockDatabase
}

// DB 초기화
export const db = globalForDb.__db ??= {
  campaigns: seedCampaigns(),
  media: seedMedia(),
  users: [],
  bookmarks: [],
}
```

**주요 기능:**
- ✅ HMR에도 데이터 유지
- ✅ 시드 데이터 자동 생성
- ✅ 유틸리티 함수 제공 (ID 생성, 지연 시뮬레이션)
- ✅ 데이터 리셋 기능

### 2. Repository 패턴

#### 위치: `src/lib/server/repositories/`

Repository는 데이터 접근 로직을 캡슐화하고 비즈니스 로직과 분리합니다.

```typescript
// src/lib/server/repositories/campaign.ts
export const campaignRepository = {
  // 목록 조회 (필터링 지원)
  list: async (filters?: CampaignFilters) => {
    await mockLatency()
    let campaigns = [...db.campaigns]

    // 필터 적용
    if (filters?.status) {
      campaigns = campaigns.filter(c => c.status === filters.status)
    }

    return campaigns
  },

  // 단일 조회
  get: async (id: string) => {
    await mockLatency()
    const campaign = db.campaigns.find(c => c.id === id)
    if (!campaign) throw new Error('Campaign not found')
    return campaign
  },

  // 생성
  create: async (data: CreateCampaignInput) => {
    await mockLatency()
    const newCampaign = {
      ...data,
      id: generateId(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    db.campaigns.push(newCampaign)
    return newCampaign
  },

  // 수정 & 삭제 메서드...
}
```

### 3. Route Handlers (API 엔드포인트)

#### 위치: `src/app/api/`

Next.js App Router의 Route Handler를 사용하여 RESTful API 구현:

```typescript
// src/app/api/campaigns/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { campaignRepository } from '@/lib/server/repositories/campaign'

// 캐싱 방지
export const dynamic = 'force-dynamic'

// GET /api/campaigns
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const filters = parseFilters(searchParams)

    const campaigns = await campaignRepository.list(filters)

    return NextResponse.json({
      data: campaigns,
      total: campaigns.length,
    })
  } catch (error) {
    return handleError(error)
  }
}

// POST /api/campaigns
export async function POST(request: NextRequest) {
  try {
    const data = await request.json()

    // 검증
    validateCampaignInput(data)

    const campaign = await campaignRepository.create(data)

    return NextResponse.json(campaign, { status: 201 })
  } catch (error) {
    return handleError(error)
  }
}
```

### 4. API Client (클라이언트 레이어)

#### 위치: `src/lib/api/client.ts`

```typescript
class ApiClient {
  private baseUrl = '' // 상대 경로 사용

  async request<T>(endpoint: string, options?: RequestOptions): Promise<T> {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
      cache: 'no-store', // SSR 지원
    })

    if (!response.ok) {
      throw new ApiError(response)
    }

    return response.json()
  }

  // 편의 메서드
  get<T>(endpoint: string) { /* ... */ }
  post<T>(endpoint: string, body: any) { /* ... */ }
  put<T>(endpoint: string, body: any) { /* ... */ }
  delete<T>(endpoint: string) { /* ... */ }
}

export const apiClient = new ApiClient()
```

### 5. Service Layer (비즈니스 로직)

#### 위치: `src/lib/api/services/`

```typescript
// src/lib/api/services/campaignService.ts
export const campaignService = {
  // 캠페인 목록 조회
  list: async (filters?: CampaignFilters) => {
    const params = buildQueryParams(filters)
    return apiClient.get<CampaignListResponse>(`/api/campaigns${params}`)
  },

  // 캠페인 상세 조회
  get: (id: string) =>
    apiClient.get<Campaign>(`/api/campaigns/${id}`),

  // 캠페인 생성
  create: (data: CreateCampaignInput) =>
    apiClient.post<Campaign>('/api/campaigns', data),

  // 기타 메서드...
}
```

## 💡 구현 단계별 가이드

### Step 1: 프로젝트 초기 설정

```bash
# 필요한 패키지 설치
pnpm add server-only
pnpm add -D @types/node
```

### Step 2: 타입 정의

```typescript
// src/types/models.ts
export interface Campaign {
  id: string
  name: string
  status: 'draft' | 'active' | 'completed'
  budget: number
  advertiserType: 'enterprise' | 'local'
  createdAt: string
  updatedAt: string
}

export interface Media {
  id: string
  name: string
  type: 'digital' | 'outdoor' | 'transit'
  location: Location
  price: number
  availability: 'available' | 'booked' | 'maintenance'
}
```

### Step 3: Mock DB 구현

```typescript
// src/lib/server/mockDb.ts
import 'server-only'
import type { Campaign, Media } from '@/types/models'

// 시드 데이터 생성 함수
function seedCampaigns(): Campaign[] {
  return [
    {
      id: '1',
      name: '여름 프로모션 캠페인',
      status: 'active',
      budget: 5000000,
      advertiserType: 'enterprise',
      createdAt: '2024-01-15T00:00:00Z',
      updatedAt: '2024-01-15T00:00:00Z',
    },
    // 추가 시드 데이터...
  ]
}

// DB 초기화 및 내보내기
export const db = /* ... */

// 유틸리티 함수
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
}

export async function mockLatency(ms: number = 300): Promise<void> {
  if (process.env.NODE_ENV === 'development') {
    await new Promise(resolve => setTimeout(resolve, ms))
  }
}
```

### Step 4: Repository 구현

```typescript
// src/lib/server/repositories/base.ts
export abstract class BaseRepository<T extends { id: string }> {
  constructor(protected collection: T[]) {}

  async list(filters?: any): Promise<T[]> {
    await mockLatency()
    return this.applyFilters([...this.collection], filters)
  }

  async get(id: string): Promise<T> {
    await mockLatency()
    const item = this.collection.find(item => item.id === id)
    if (!item) throw new NotFoundError()
    return item
  }

  // 기타 CRUD 메서드...
}
```

### Step 5: Route Handler 구현

```typescript
// src/app/api/campaigns/route.ts
export async function GET(request: NextRequest) {
  try {
    // 1. 파라미터 파싱
    const filters = parseSearchParams(request.url)

    // 2. Repository 호출
    const data = await campaignRepository.list(filters)

    // 3. 응답 생성
    return NextResponse.json({
      data,
      total: data.length,
      page: 1,
      pageSize: 20,
    })
  } catch (error) {
    // 4. 에러 처리
    return handleApiError(error)
  }
}
```

### Step 6: 클라이언트 통합

```typescript
// 서버 컴포넌트에서 사용
export default async function CampaignsPage() {
  const { data: campaigns } = await campaignService.list()

  return (
    <div>
      {campaigns.map(campaign => (
        <CampaignCard key={campaign.id} campaign={campaign} />
      ))}
    </div>
  )
}

// 클라이언트 컴포넌트에서 사용
'use client'

export function CampaignForm() {
  const [loading, setLoading] = useState(false)

  async function handleSubmit(formData: FormData) {
    setLoading(true)
    try {
      await campaignService.create({
        name: formData.get('name') as string,
        budget: Number(formData.get('budget')),
        // ...
      })
      router.push('/campaigns')
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {/* 폼 필드들 */}
    </form>
  )
}
```

## 🔧 개발 도구

### 1. 데이터 리셋 기능

```typescript
// src/app/api/demo/reset/route.ts
export async function POST() {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json(
      { error: 'Not available in production' },
      { status: 403 }
    )
  }

  resetMockData()

  return NextResponse.json({ success: true })
}
```

### 2. 데모 배너 컴포넌트

```typescript
// src/components/DemoBanner.tsx
'use client'

export function DemoBanner() {
  if (process.env.NODE_ENV === 'production') return null

  return (
    <div className="bg-yellow-100 border-b border-yellow-300 px-4 py-2">
      <div className="container mx-auto flex items-center justify-between">
        <span className="text-sm text-yellow-800">
          ⚠️ 데모 모드 - 데이터는 서버 메모리에 임시 저장됩니다
        </span>
        <button onClick={handleReset}>
          데이터 초기화
        </button>
      </div>
    </div>
  )
}
```

### 3. API 디버거

```typescript
// src/lib/api/debugger.ts
export function enableApiDebugger() {
  if (process.env.NODE_ENV === 'development') {
    // 요청/응답 로깅
    window.__API_DEBUG__ = true

    // 인터셉터 설정
    interceptApiCalls()
  }
}
```

## 🚀 실제 백엔드 마이그레이션

### 환경 변수 설정

```bash
# .env.local (개발)
NEXT_PUBLIC_API_MODE=mock

# .env.production (배포)
NEXT_PUBLIC_API_MODE=real
NEXT_PUBLIC_API_URL=https://api.adrover.com
```

### 조건부 API 클라이언트

```typescript
// src/lib/api/client.ts
class ApiClient {
  private get baseUrl() {
    const mode = process.env.NEXT_PUBLIC_API_MODE

    if (mode === 'real') {
      return process.env.NEXT_PUBLIC_API_URL
    }

    return '' // Mock 모드는 상대 경로
  }

  // ...
}
```

### 단계별 마이그레이션

1. **Phase 1**: Mock API 사용 (현재)
2. **Phase 2**: BFF 패턴으로 전환
   ```typescript
   // Route Handler에서 실제 백엔드 프록시
   export async function GET() {
     const response = await fetch('https://api.adrover.com/campaigns')
     const data = await response.json()
     return NextResponse.json(data)
   }
   ```
3. **Phase 3**: 직접 연결
   ```typescript
   // 클라이언트에서 직접 백엔드 호출
   const response = await fetch('https://api.adrover.com/campaigns')
   ```

## ✅ 체크리스트

### 초기 설정
- [ ] `server-only` 패키지 설치
- [ ] TypeScript 타입 정의
- [ ] Mock DB 구조 설정
- [ ] 시드 데이터 생성

### API 구현
- [ ] Campaign CRUD API
- [ ] Media CRUD API
- [ ] User 인증 API
- [ ] Bookmark API

### 클라이언트 설정
- [ ] API Client 클래스
- [ ] Service Layer 구현
- [ ] 에러 처리 로직
- [ ] 로딩 상태 관리

### 개발 도구
- [ ] 데이터 리셋 기능
- [ ] 데모 배너 컴포넌트
- [ ] API 디버거
- [ ] 에러 시뮬레이션

### 마이그레이션 준비
- [ ] 환경 변수 설정
- [ ] 조건부 API 전환
- [ ] API 문서화
- [ ] 테스트 작성

## 🚨 주의사항

1. **서버 컴포넌트에서 localStorage 사용 불가**
   - 서버 메모리 DB 사용
   - 클라이언트 전용 코드는 'use client' 명시

2. **HMR시 데이터 유지**
   - globalThis 활용
   - 개발 편의성 향상

3. **타입 안전성**
   - 모든 API 응답 타입 정의
   - TypeScript strict mode 사용

4. **에러 처리**
   - 일관된 에러 응답 형식
   - 사용자 친화적 에러 메시지

5. **성능 고려**
   - 적절한 지연 시뮬레이션
   - 캐시 제어 설정