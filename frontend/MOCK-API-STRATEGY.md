# Mock API 개발 전략 (백엔드 없이 프론트엔드 개발)

> ### ⚠️ **연관 문서 필수 참조**
> **AI는 이 문서를 읽을 때 다음 문서들도 반드시 함께 참조해야 합니다:**
> - 📖 [`@PLANNING.md`](./PLANNING.md) - 전체 프로젝트 아키텍처
> - 📖 [`@PRD.md`](./PRD.md) - 제품 요구사항 (Mock 데이터 구조 설계 시 필요)
>
> **Mock API 구현 시 반드시 이 문서의 모든 패턴을 따라야 합니다.**

## 📌 개요
백엔드 개발 없이 1차 스프린트를 진행하기 위한 Mock API 구현 전략입니다.
이 문서는 실제 백엔드가 준비될 때까지 프론트엔드 개발을 진행할 수 있도록 합니다.

## 🎯 핵심 전략
**Next.js Route Handler + 서버 메모리 Mock DB**를 사용하여 실제 API처럼 동작하는 Mock 시스템 구축

### 왜 이 방법인가?
- ✅ SSR/RSC 완벽 지원
- ✅ 실제 API와 동일한 인터페이스
- ✅ HMR에도 데이터 유지
- ✅ 백엔드 준비시 쉬운 마이그레이션
- ✅ 별도 서버나 도구 불필요

## 📁 파일 구조

```
src/
├── lib/
│   ├── server/
│   │   ├── mockDb.ts           # 서버 메모리 Mock DB
│   │   └── repositories/       # 데이터 접근 레이어
│   │       ├── campaign.ts
│   │       └── media.ts
│   └── api/
│       ├── client.ts           # API 클라이언트
│       └── services/           # API 서비스 레이어
│           ├── campaignService.ts
│           └── mediaService.ts
└── app/
    └── api/                    # Route Handlers
        ├── campaigns/
        │   ├── route.ts
        │   └── [id]/
        │       └── route.ts
        └── media/
            ├── route.ts
            └── [id]/
                └── route.ts
```

## 💾 1. 서버 메모리 Mock DB

### 기본 구조
```typescript
// src/lib/server/mockDb.ts
import 'server-only'  // 서버에서만 실행 보장

// 타입 정의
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
  location: {
    lat: number
    lng: number
    address: string
  }
  price: number
  availability: 'available' | 'booked' | 'maintenance'
  imageUrl?: string
  specifications: {
    width?: number
    height?: number
    resolution?: string
  }
}

// HMR 대응 글로벌 메모리 DB
const globalForDb = globalThis as unknown as {
  __db: {
    campaigns: Campaign[]
    media: Media[]
    users: any[]
    bookmarks: any[]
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
    createdAt: '2024-01-15T00:00:00Z',
    updatedAt: '2024-01-15T00:00:00Z',
  },
  {
    id: '2',
    name: '강남 지역 타겟 광고',
    status: 'draft',
    budget: 2000000,
    advertiserType: 'local',
    createdAt: '2024-01-14T00:00:00Z',
    updatedAt: '2024-01-14T00:00:00Z',
  },
]

const seedMedia = (): Media[] => [
  {
    id: '1',
    name: '강남역 대형 전광판',
    type: 'digital',
    location: {
      lat: 37.498,
      lng: 127.028,
      address: '서울특별시 강남구 강남대로 396'
    },
    price: 1000000,
    availability: 'available',
    imageUrl: '/images/media/gangnam-billboard.jpg',
    specifications: {
      width: 20,
      height: 10,
      resolution: '4K'
    }
  },
  {
    id: '2',
    name: '홍대입구역 디지털 사이니지',
    type: 'digital',
    location: {
      lat: 37.557,
      lng: 126.925,
      address: '서울특별시 마포구 양화로 160'
    },
    price: 800000,
    availability: 'available',
    specifications: {
      width: 5,
      height: 3,
      resolution: 'FHD'
    }
  },
  {
    id: '3',
    name: '2호선 전동차 내부 광고',
    type: 'transit',
    location: {
      lat: 37.566,
      lng: 126.978,
      address: '서울특별시 지하철 2호선'
    },
    price: 500000,
    availability: 'booked',
    specifications: {
      width: 1,
      height: 0.5
    }
  }
]

// DB 초기화
export const db = globalForDb.__db ??= {
  campaigns: seedCampaigns(),
  media: seedMedia(),
  users: [],
  bookmarks: [],
}

// 유틸리티 함수
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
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
  db.users = []
  db.bookmarks = []
}
```

### Repository 패턴
```typescript
// src/lib/server/repositories/campaign.ts
import { db, generateId, mockLatency, Campaign } from '../mockDb'

export const campaignRepository = {
  list: async (filters?: { status?: string; advertiserType?: string }) => {
    await mockLatency()
    let campaigns = [...db.campaigns]

    if (filters?.status) {
      campaigns = campaigns.filter(c => c.status === filters.status)
    }
    if (filters?.advertiserType) {
      campaigns = campaigns.filter(c => c.advertiserType === filters.advertiserType)
    }

    return campaigns
  },

  get: async (id: string) => {
    await mockLatency()
    const campaign = db.campaigns.find(c => c.id === id)
    if (!campaign) throw new Error('Campaign not found')
    return campaign
  },

  create: async (data: Omit<Campaign, 'id' | 'createdAt' | 'updatedAt'>) => {
    await mockLatency()
    const newCampaign: Campaign = {
      ...data,
      id: generateId(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    db.campaigns.push(newCampaign)
    return newCampaign
  },

  update: async (id: string, data: Partial<Campaign>) => {
    await mockLatency()
    const index = db.campaigns.findIndex(c => c.id === id)
    if (index === -1) throw new Error('Campaign not found')

    db.campaigns[index] = {
      ...db.campaigns[index],
      ...data,
      id, // ID는 변경 불가
      updatedAt: new Date().toISOString(),
    }
    return db.campaigns[index]
  },

  delete: async (id: string) => {
    await mockLatency()
    const index = db.campaigns.findIndex(c => c.id === id)
    if (index === -1) throw new Error('Campaign not found')

    const deleted = db.campaigns[index]
    db.campaigns.splice(index, 1)
    return deleted
  },
}
```

## 🛣️ 2. API Route Handlers

### Campaign Routes
```typescript
// src/app/api/campaigns/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { campaignRepository } from '@/lib/server/repositories/campaign'

// 캐싱 방지 (항상 최신 데이터)
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    // Query 파라미터 파싱
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') || undefined
    const advertiserType = searchParams.get('advertiserType') || undefined

    const campaigns = await campaignRepository.list({ status, advertiserType })

    return NextResponse.json({
      data: campaigns,
      total: campaigns.length,
    })
  } catch (error) {
    console.error('Failed to fetch campaigns:', error)
    return NextResponse.json(
      { error: 'Failed to fetch campaigns' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json()

    // 기본 검증
    if (!data.name || !data.budget) {
      return NextResponse.json(
        { error: 'Name and budget are required' },
        { status: 400 }
      )
    }

    const campaign = await campaignRepository.create(data)

    return NextResponse.json(campaign, { status: 201 })
  } catch (error) {
    console.error('Failed to create campaign:', error)
    return NextResponse.json(
      { error: 'Failed to create campaign' },
      { status: 500 }
    )
  }
}
```

```typescript
// src/app/api/campaigns/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { campaignRepository } from '@/lib/server/repositories/campaign'

export const dynamic = 'force-dynamic'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const campaign = await campaignRepository.get(params.id)
    return NextResponse.json(campaign)
  } catch (error: any) {
    if (error.message === 'Campaign not found') {
      return NextResponse.json(
        { error: 'Campaign not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: 'Failed to fetch campaign' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const data = await request.json()
    const campaign = await campaignRepository.update(params.id, data)
    return NextResponse.json(campaign)
  } catch (error: any) {
    if (error.message === 'Campaign not found') {
      return NextResponse.json(
        { error: 'Campaign not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: 'Failed to update campaign' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const deleted = await campaignRepository.delete(params.id)
    return NextResponse.json(deleted)
  } catch (error: any) {
    if (error.message === 'Campaign not found') {
      return NextResponse.json(
        { error: 'Campaign not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: 'Failed to delete campaign' },
      { status: 500 }
    )
  }
}
```

## 🔌 3. 클라이언트 API 서비스

### API Client
```typescript
// src/lib/api/client.ts
type RequestOptions = Omit<RequestInit, 'body'> & {
  body?: any
}

class ApiClient {
  private baseUrl = ''  // 상대 경로 사용 (같은 도메인)

  async request<T>(
    endpoint: string,
    options?: RequestOptions
  ): Promise<T> {
    const { body, ...restOptions } = options || {}

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...restOptions,
      headers: {
        'Content-Type': 'application/json',
        ...restOptions?.headers,
      },
      body: body ? JSON.stringify(body) : undefined,
      // SSR에서도 동작하도록 캐시 제어
      cache: 'no-store',
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      throw new Error(error.error || `API Error: ${response.statusText}`)
    }

    return response.json()
  }

  get<T>(endpoint: string, options?: RequestOptions) {
    return this.request<T>(endpoint, { ...options, method: 'GET' })
  }

  post<T>(endpoint: string, body: any, options?: RequestOptions) {
    return this.request<T>(endpoint, { ...options, method: 'POST', body })
  }

  put<T>(endpoint: string, body: any, options?: RequestOptions) {
    return this.request<T>(endpoint, { ...options, method: 'PUT', body })
  }

  delete<T>(endpoint: string, options?: RequestOptions) {
    return this.request<T>(endpoint, { ...options, method: 'DELETE' })
  }
}

export const apiClient = new ApiClient()
```

### Service Layer
```typescript
// src/lib/api/services/campaignService.ts
import { apiClient } from '../client'
import type { Campaign } from '@/lib/server/mockDb'

export interface CampaignListResponse {
  data: Campaign[]
  total: number
}

export interface CampaignFilters {
  status?: Campaign['status']
  advertiserType?: Campaign['advertiserType']
}

export const campaignService = {
  list: async (filters?: CampaignFilters) => {
    const params = new URLSearchParams()
    if (filters?.status) params.set('status', filters.status)
    if (filters?.advertiserType) params.set('advertiserType', filters.advertiserType)

    const query = params.toString() ? `?${params}` : ''
    return apiClient.get<CampaignListResponse>(`/api/campaigns${query}`)
  },

  get: (id: string) =>
    apiClient.get<Campaign>(`/api/campaigns/${id}`),

  create: (data: Omit<Campaign, 'id' | 'createdAt' | 'updatedAt'>) =>
    apiClient.post<Campaign>('/api/campaigns', data),

  update: (id: string, data: Partial<Campaign>) =>
    apiClient.put<Campaign>(`/api/campaigns/${id}`, data),

  delete: (id: string) =>
    apiClient.delete<Campaign>(`/api/campaigns/${id}`),
}
```

## 🎨 4. 사용 예시

### Server Component
```typescript
// src/app/campaigns/page.tsx
import { campaignService } from '@/lib/api/services/campaignService'
import { CampaignCard } from './_components/CampaignCard'

export default async function CampaignsPage({
  searchParams
}: {
  searchParams: { status?: string; type?: string }
}) {
  const { data: campaigns } = await campaignService.list({
    status: searchParams.status as any,
    advertiserType: searchParams.type as any,
  })

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">캠페인 목록</h1>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {campaigns.map(campaign => (
          <CampaignCard key={campaign.id} campaign={campaign} />
        ))}
      </div>

      {campaigns.length === 0 && (
        <p className="text-gray-500 text-center py-8">
          캠페인이 없습니다. 새로운 캠페인을 만들어보세요!
        </p>
      )}
    </div>
  )
}
```

### Client Component with Form
```typescript
// src/app/campaigns/create/_components/CampaignForm.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { campaignService } from '@/lib/api/services/campaignService'

export function CampaignForm() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const formData = new FormData(e.currentTarget)

    try {
      const data = {
        name: formData.get('name') as string,
        budget: Number(formData.get('budget')),
        advertiserType: formData.get('advertiserType') as 'enterprise' | 'local',
        status: 'draft' as const,
      }

      await campaignService.create(data)
      router.push('/campaigns')
      router.refresh()  // 서버 컴포넌트 데이터 갱신
    } catch (err: any) {
      setError(err.message || '캠페인 생성에 실패했습니다')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      <div>
        <label htmlFor="name" className="block text-sm font-medium mb-1">
          캠페인 이름
        </label>
        <input
          type="text"
          name="name"
          id="name"
          required
          className="w-full border rounded px-3 py-2"
        />
      </div>

      <div>
        <label htmlFor="budget" className="block text-sm font-medium mb-1">
          예산
        </label>
        <input
          type="number"
          name="budget"
          id="budget"
          required
          min="0"
          className="w-full border rounded px-3 py-2"
        />
      </div>

      <div>
        <label htmlFor="advertiserType" className="block text-sm font-medium mb-1">
          광고주 유형
        </label>
        <select
          name="advertiserType"
          id="advertiserType"
          required
          className="w-full border rounded px-3 py-2"
        >
          <option value="">선택하세요</option>
          <option value="enterprise">기업</option>
          <option value="local">로컬</option>
        </select>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-blue-500 text-white py-2 px-4 rounded hover:bg-blue-600 disabled:opacity-50"
      >
        {loading ? '생성 중...' : '캠페인 생성'}
      </button>
    </form>
  )
}
```

## 🔧 5. 데모 관리 기능

### 데이터 리셋 API
```typescript
// src/app/api/demo/reset/route.ts
import { resetMockData } from '@/lib/server/mockDb'
import { NextResponse } from 'next/server'

export async function POST() {
  // 개발 환경에서만 동작
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json(
      { error: 'Not available in production' },
      { status: 403 }
    )
  }

  resetMockData()

  return NextResponse.json({
    success: true,
    message: 'Mock data has been reset'
  })
}
```

### 데모 배너 컴포넌트
```typescript
// src/components/DemoBanner.tsx
'use client'

import { useState } from 'react'

export function DemoBanner() {
  const [resetting, setResetting] = useState(false)

  // 프로덕션에서는 표시하지 않음
  if (process.env.NODE_ENV === 'production') {
    return null
  }

  async function handleReset() {
    if (!confirm('모든 데모 데이터를 초기화하시겠습니까?')) {
      return
    }

    setResetting(true)
    try {
      const response = await fetch('/api/demo/reset', { method: 'POST' })
      const data = await response.json()

      if (data.success) {
        // 페이지 새로고침으로 데이터 반영
        window.location.reload()
      }
    } catch (error) {
      console.error('Failed to reset data:', error)
      alert('데이터 초기화에 실패했습니다')
    } finally {
      setResetting(false)
    }
  }

  return (
    <div className="bg-yellow-100 border-b border-yellow-300 px-4 py-2">
      <div className="container mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-yellow-800">⚠️</span>
          <span className="text-sm text-yellow-800">
            데모 모드 - 데이터는 서버 메모리에 임시 저장됩니다
          </span>
        </div>
        <button
          onClick={handleReset}
          disabled={resetting}
          className="text-sm text-yellow-800 underline hover:no-underline disabled:opacity-50"
        >
          {resetting ? '초기화 중...' : '데이터 초기화'}
        </button>
      </div>
    </div>
  )
}
```

## 🔄 6. 마이그레이션 전략

### 환경 변수 설정
```bash
# .env.local (개발)
NEXT_PUBLIC_API_MODE=mock

# .env.production (실제 배포)
NEXT_PUBLIC_API_MODE=real
NEXT_PUBLIC_API_URL=https://api.adrover.com
```

### 조건부 서비스 전환
```typescript
// src/lib/config/api.ts
export const apiConfig = {
  mode: process.env.NEXT_PUBLIC_API_MODE || 'mock',
  baseUrl: process.env.NEXT_PUBLIC_API_URL || '',
  isMockMode: () => apiConfig.mode === 'mock',
}

// src/lib/api/client.ts 수정
class ApiClient {
  private get baseUrl() {
    return apiConfig.isMockMode() ? '' : apiConfig.baseUrl
  }
  // ...
}
```

### 점진적 마이그레이션
```typescript
// Phase 1: Mock API (현재)
/api/campaigns → 서버 메모리 DB

// Phase 2: BFF 패턴 (중간 단계)
/api/campaigns → 외부 백엔드 API 프록시

// Phase 3: 직접 연결 (최종)
https://api.adrover.com/campaigns → 실제 백엔드
```

## 📊 7. 상태 관리 가이드라인

### Zustand는 UI 상태만
```typescript
// src/stores/uiStore.ts
import { create } from 'zustand'

interface UIState {
  // UI 상태만 관리
  sidebarOpen: boolean
  toggleSidebar: () => void

  // 폼 진행 상태
  wizardStep: number
  setWizardStep: (step: number) => void

  // 모달 상태
  modalOpen: boolean
  openModal: () => void
  closeModal: () => void
}

export const useUIStore = create<UIState>((set) => ({
  sidebarOpen: true,
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),

  wizardStep: 0,
  setWizardStep: (step) => set({ wizardStep: step }),

  modalOpen: false,
  openModal: () => set({ modalOpen: true }),
  closeModal: () => set({ modalOpen: false }),
}))
```

### 서버 데이터는 API가 권위
```typescript
// ❌ 잘못된 예: Zustand에 서버 데이터 저장
const useCampaignStore = create((set) => ({
  campaigns: [],  // 이렇게 하지 마세요
  fetchCampaigns: async () => {
    const data = await api.get('/campaigns')
    set({ campaigns: data })
  }
}))

// ✅ 올바른 예: 서버 컴포넌트에서 직접 페칭
export default async function CampaignsPage() {
  const campaigns = await campaignService.list()
  return <CampaignList campaigns={campaigns} />
}

// ✅ 또는 클라이언트에서 SWR/React Query 사용
import useSWR from 'swr'

function CampaignList() {
  const { data, error, isLoading } = useSWR(
    '/api/campaigns',
    fetcher
  )
  // ...
}
```

## ✅ 체크리스트

### 초기 설정
- [ ] `server-only` 패키지 설치
- [ ] Mock DB 구조 설정
- [ ] 시드 데이터 생성
- [ ] Route Handlers 구현

### API 구현
- [ ] Campaign CRUD API
- [ ] Media CRUD API
- [ ] User 인증 API (Mock)
- [ ] 북마크 API

### 클라이언트 설정
- [ ] API Client 클래스
- [ ] Service Layer 구현
- [ ] 에러 처리 로직
- [ ] 로딩 상태 관리

### 데모 기능
- [ ] 데이터 리셋 기능
- [ ] 데모 배너 컴포넌트
- [ ] 시드 데이터 다양화
- [ ] 에러 시뮬레이션 (선택적)

### 마이그레이션 준비
- [ ] 환경 변수 설정
- [ ] 조건부 API 전환 로직
- [ ] API 인터페이스 문서화
- [ ] 실제 백엔드 연동 계획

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

---

*이 문서는 백엔드 개발 전까지 사용되며, 실제 API 연동시 점진적으로 마이그레이션됩니다.*