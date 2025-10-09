# Mock API 제거 계획서

> **작성일**: 2025-10-09
> **목적**: Backend API 개발 완료 전까지 Mock API 레이어를 제거하고 Mock Data를 하드코딩하여 페이지 기능 유지

---

## 📋 목차

1. [현재 상황 분석](#현재-상황-분석)
2. [제거 전략](#제거-전략)
3. [Phase별 실행 계획](#phase별-실행-계획)
4. [구현 예시](#구현-예시)
5. [체크리스트](#체크리스트)
6. [리스크 관리](#리스크-관리)

---

## 현재 상황 분석

### 📊 Mock 시스템 아키텍처

```
mockDb.ts (데이터 저장소)
    ↓
repositories/*.ts (데이터 접근 계층)
    ↓
app/api/**/route.ts (Next.js API Routes)
    ↓
lib/api/services/*.ts (클라이언트 서비스)
    ↓
Components/Hooks/Stores (UI 레이어)
```

### 🎯 제거 대상

#### ❌ 완전 제거
- `lib/server/mockDb.ts` - Mock 데이터베이스 (37,768 tokens)
- `lib/server/repositories/*.ts` - 6개 Repository 파일
  - media.ts
  - campaign.ts
  - locations.ts
  - mediaTypes.ts
  - enterprise-campaign.ts
  - ai-campaign-report.ts
- `app/api/**/route.ts` - 대부분의 API Routes (인증 포함)
  - `/api/media/**`
  - `/api/campaigns/**`
  - `/api/admin/**`
  - `/api/auth/**` (인증도 mock으로)

#### ✅ 유지/보존
- `app/api/location/**` - 네이버 지도 API 연동 (실제 외부 API)
- Mock Data → `fixtures/` 디렉토리로 이동하여 보존
- Type 정의 → `types/` 디렉토리로 분리

### 📈 영향 범위
- **Mock 관련 파일**: 57개
- **mockDb import**: 49개 파일
- **mockLatency 사용**: 12개 파일
- **Repository 의존성**: 112회 참조

---

## 제거 전략

### 🎯 핵심 원칙

1. **Mock Data 보존**: 데이터는 `fixtures/`로 이동하여 재사용
2. **타입 분리**: TypeScript 타입은 `types/`로 독립
3. **점진적 제거**: Phase별로 단계적 진행 (빌드 에러 최소화)
4. **기능 유지**: 모든 페이지/UI는 정상 작동 보장

### 📐 새로운 아키텍처

```
fixtures/*.ts (Mock Data - 하드코딩)
    ↓
utils/mock-helpers.ts (필터링/검색 로직)
    ↓
Components/Hooks/Stores (직접 import)
```

---

## Phase별 실행 계획

### Phase 1: 타입 분리 및 Fixtures 생성

**예상 소요 시간**: 2-3시간

#### 작업 내용

1. **타입 정의 추출**
   ```bash
   # 생성할 디렉토리
   mkdir -p src/types/entities
   mkdir -p src/fixtures
   ```

2. **타입 파일 생성**
   ```typescript
   // src/types/entities/media.ts
   export type MediaCategory = 'all' | 'billboard' | 'subway' | 'busStop' | 'apartment'

   export interface Media {
     id: string
     name: string
     category: MediaCategory
     price: number
     location: {
       city: string
       district: string
       dong?: string
       address: string
       lat: number
       lng: number
     }
     imageUrl: string
     tags?: string[]
     exposureInfo?: string
   }

   // ... 기타 타입들
   ```

3. **Fixture 파일 생성**
   ```typescript
   // src/fixtures/media.fixture.ts
   import { Media } from '@/types/entities/media'

   export const MOCK_MEDIA_LIST: Media[] = [
     {
       id: 'media-1',
       name: '강남역 디지털 전광판',
       category: 'billboard',
       price: 5000000,
       // ... 데이터
     },
     // ... 더 많은 데이터
   ]
   ```

4. **생성할 Fixture 파일 목록**
   - `fixtures/media.fixture.ts`
   - `fixtures/campaigns.fixture.ts`
   - `fixtures/locations.fixture.ts`
   - `fixtures/media-types.fixture.ts`
   - `fixtures/inquiries.fixture.ts`
   - `fixtures/users.fixture.ts`

#### 검증 방법
```bash
# TypeScript 컴파일 확인
npm run type-check

# 빌드 테스트
npm run build
```

---

### Phase 2: 유틸 함수 구현

**예상 소요 시간**: 1-2시간

#### 작업 내용

1. **Mock Helper 유틸 생성**
   ```typescript
   // src/lib/utils/mock-helpers.ts
   import { Media, MediaCategory } from '@/types/entities/media'

   interface MediaFilters {
     category?: MediaCategory
     city?: string
     district?: string
     dong?: string
     searchQuery?: string
     tags?: string[]
     minPrice?: number
     maxPrice?: number
   }

   export const filterMedia = (
     mediaList: Media[],
     filters: MediaFilters
   ): Media[] => {
     let result = [...mediaList]

     if (filters.category && filters.category !== 'all') {
       result = result.filter(m => m.category === filters.category)
     }

     if (filters.city) {
       result = result.filter(m => m.location.city === filters.city)
     }

     if (filters.district) {
       result = result.filter(m => m.location.district === filters.district)
     }

     if (filters.dong) {
       result = result.filter(m =>
         m.location.dong === filters.dong ||
         m.location.address.includes(filters.dong)
       )
     }

     if (filters.searchQuery) {
       const query = filters.searchQuery.toLowerCase()
       result = result.filter(m =>
         m.name.toLowerCase().includes(query) ||
         m.location.address.toLowerCase().includes(query) ||
         m.tags?.some(tag => tag.toLowerCase().includes(query))
       )
     }

     if (filters.tags && filters.tags.length > 0) {
       result = result.filter(m =>
         filters.tags!.some(tag => m.tags?.includes(tag))
       )
     }

     if (filters.minPrice !== undefined) {
       result = result.filter(m => m.price >= filters.minPrice!)
     }

     if (filters.maxPrice !== undefined) {
       result = result.filter(m => m.price <= filters.maxPrice!)
     }

     return result
   }

   export const searchMedia = (
     mediaList: Media[],
     query: string
   ): Media[] => {
     const lowercaseQuery = query.toLowerCase()

     return mediaList.filter(m =>
       m.name.toLowerCase().includes(lowercaseQuery) ||
       m.location.address.toLowerCase().includes(lowercaseQuery) ||
       m.location.district?.toLowerCase().includes(lowercaseQuery) ||
       m.tags?.some(tag => tag.toLowerCase().includes(lowercaseQuery))
     )
   }

   export const getMediaById = (
     mediaList: Media[],
     id: string
   ): Media | undefined => {
     return mediaList.find(m => m.id === id)
   }

   export const getMediaByIds = (
     mediaList: Media[],
     ids: string[]
   ): Media[] => {
     return mediaList.filter(m => ids.includes(m.id))
   }
   ```

2. **페이지네이션 유틸**
   ```typescript
   // src/lib/utils/pagination.ts
   export interface PaginationResult<T> {
     data: T[]
     total: number
     page: number
     limit: number
     totalPages: number
   }

   export const paginate = <T>(
     items: T[],
     page: number = 1,
     limit: number = 10
   ): PaginationResult<T> => {
     const start = (page - 1) * limit
     const end = start + limit

     return {
       data: items.slice(start, end),
       total: items.length,
       page,
       limit,
       totalPages: Math.ceil(items.length / limit),
     }
   }
   ```

3. **Campaign 필터링 유틸**
   ```typescript
   // src/lib/utils/mock-helpers.ts (추가)
   import { Campaign } from '@/types/entities/campaign'

   interface CampaignFilters {
     status?: Campaign['status']
     advertiserType?: Campaign['advertiserType']
   }

   export const filterCampaigns = (
     campaigns: Campaign[],
     filters: CampaignFilters
   ): Campaign[] => {
     let result = [...campaigns]

     if (filters.status) {
       result = result.filter(c => c.status === filters.status)
     }

     if (filters.advertiserType) {
       result = result.filter(c => c.advertiserType === filters.advertiserType)
     }

     return result
   }
   ```

---

### Phase 3: Repository 및 API Routes 제거

**예상 소요 시간**: 1시간

#### 작업 내용

1. **제거할 파일 목록**
   ```bash
   # Repositories (6개)
   rm -rf src/lib/server/repositories/

   # Mock DB
   rm src/lib/server/mockDb.ts

   # API Routes (인증 포함, location 제외)
   rm -rf src/app/api/media/
   rm -rf src/app/api/campaigns/
   rm -rf src/app/api/admin/
   rm -rf src/app/api/auth/
   rm -rf src/app/api/ai-reports/
   rm -rf src/app/api/media-types/
   rm -rf src/app/api/locations/

   # 유지: src/app/api/location/** (네이버 지도 API)
   ```

2. **서비스 레이어 제거**
   ```bash
   # 기존 API 클라이언트 서비스 제거
   rm -rf src/lib/api/services/
   ```

#### 주의사항
- 제거 전 Git commit 필수
- 브랜치 생성: `git checkout -b feature/remove-mock-api`

---

### Phase 4: 컴포넌트/Hooks/Stores 업데이트

**예상 소요 시간**: 3-4시간

#### 작업 패턴

##### 패턴 1: 서버 컴포넌트 (page.tsx)

**변경 전**:
```typescript
// app/media-list/page.tsx
import { mediaRepository } from '@/lib/server/repositories/media'

export default async function MediaListPage() {
  const { data } = await mediaRepository.list({ page: 1, limit: 15 })

  return <MediaListClient initialData={data} />
}
```

**변경 후**:
```typescript
// app/media-list/page.tsx
import { MOCK_MEDIA_LIST } from '@/fixtures/media.fixture'
import { paginate } from '@/lib/utils/pagination'

export default function MediaListPage() {
  const { data } = paginate(MOCK_MEDIA_LIST, 1, 15)

  return <MediaListClient initialData={data} />
}
```

##### 패턴 2: 클라이언트 컴포넌트 (Hooks)

**변경 전**:
```typescript
// hooks/use-media-list.ts
import { mediaService } from '@/lib/api/services/mediaService'

export const useMediaList = (filters: MediaFilters) => {
  const [data, setData] = useState<Media[]>([])

  useEffect(() => {
    const fetchData = async () => {
      const result = await mediaService.list(filters)
      setData(result.data)
    }
    fetchData()
  }, [filters])

  return { data }
}
```

**변경 후**:
```typescript
// hooks/use-media-list.ts
import { MOCK_MEDIA_LIST } from '@/fixtures/media.fixture'
import { filterMedia } from '@/lib/utils/mock-helpers'
import { paginate } from '@/lib/utils/pagination'

export const useMediaList = (filters: MediaFilters) => {
  const [page, setPage] = useState(1)

  const filteredData = useMemo(() =>
    filterMedia(MOCK_MEDIA_LIST, filters),
    [filters]
  )

  const paginatedData = useMemo(() =>
    paginate(filteredData, page, 15),
    [filteredData, page]
  )

  return {
    ...paginatedData,
    setPage
  }
}
```

##### 패턴 3: Zustand Store

**변경 전**:
```typescript
// stores/media-store.ts
import { mediaService } from '@/lib/api/services/mediaService'

export const useMediaStore = create<MediaStore>((set) => ({
  media: [],
  fetchMedia: async () => {
    const { data } = await mediaService.list()
    set({ media: data })
  }
}))
```

**변경 후**:
```typescript
// stores/media-store.ts
import { MOCK_MEDIA_LIST } from '@/fixtures/media.fixture'
import { filterMedia } from '@/lib/utils/mock-helpers'

export const useMediaStore = create<MediaStore>((set, get) => ({
  media: MOCK_MEDIA_LIST,
  filters: {},

  setFilters: (filters) => {
    const filtered = filterMedia(MOCK_MEDIA_LIST, filters)
    set({ media: filtered, filters })
  },

  resetFilters: () => {
    set({ media: MOCK_MEDIA_LIST, filters: {} })
  }
}))
```

##### 패턴 4: 인증 Mock 처리

**변경 전**:
```typescript
// hooks/use-auth.ts
import { authService } from '@/lib/api/services/authService'

export const useAuth = () => {
  const login = async (email: string, password: string) => {
    const user = await authService.login(email, password)
    return user
  }

  return { login }
}
```

**변경 후**:
```typescript
// hooks/use-auth.ts
import { MOCK_USERS } from '@/fixtures/users.fixture'

export const useAuth = () => {
  const login = async (email: string, password: string) => {
    // Mock 인증: 항상 성공
    const user = MOCK_USERS.find(u => u.email === email) || MOCK_USERS[0]

    // 로컬 스토리지에 저장
    localStorage.setItem('user', JSON.stringify(user))

    return user
  }

  const logout = () => {
    localStorage.removeItem('user')
  }

  const getCurrentUser = () => {
    const stored = localStorage.getItem('user')
    return stored ? JSON.parse(stored) : null
  }

  return { login, logout, getCurrentUser }
}
```

#### 주요 변경 대상 파일

1. **Hooks** (약 10개 파일)
   - `hooks/use-media-list.ts`
   - `hooks/use-bookmarks.ts`
   - `hooks/campaign/use-campaign-data.ts`
   - `hooks/use-auth.ts`

2. **Stores** (약 5개 파일)
   - `stores/ai-campaign-report-store.ts`
   - `stores/media-store.ts` (필요시 생성)

3. **Page Components** (약 15개 파일)
   - `app/media-list/page.tsx`
   - `app/media-detail/[id]/page.tsx`
   - `app/campaigns/[id]/page.tsx`
   - `app/(admin)/admin/campaigns/list/page.tsx`
   - 기타 admin 페이지들

4. **Client Components** (약 20개 파일)
   - `app/media-list/media-list-client.tsx`
   - `app/campaign/ai-report/_source/components/*.tsx`
   - `domains/media/components/*.tsx`

---

### Phase 5: 빌드 검증 및 테스트

**예상 소요 시간**: 1-2시간

#### 검증 체크리스트

```bash
# 1. TypeScript 컴파일 에러 확인
npm run type-check

# 2. ESLint 검사
npm run lint

# 3. 개발 서버 실행 테스트
npm run dev

# 4. 프로덕션 빌드 테스트
npm run build

# 5. 빌드 결과 실행 테스트
npm run start
```

#### 기능 테스트 목록

- [ ] 메인 페이지 로드
- [ ] 매체 목록 페이지 (필터링, 검색, 페이지네이션)
- [ ] 매체 상세 페이지
- [ ] 캠페인 목록 페이지
- [ ] 캠페인 상세 페이지
- [ ] AI 리포트 페이지
- [ ] 북마크 기능
- [ ] 관리자 페이지 (로그인, 캠페인 관리, 문의 관리)
- [ ] 지도 검색 기능 (네이버 API - 유지됨)

---

## 구현 예시

### 예시 1: Media List 전체 플로우

#### 1. Fixture 정의
```typescript
// src/fixtures/media.fixture.ts
import { Media } from '@/types/entities/media'

export const MOCK_MEDIA_LIST: Media[] = [
  {
    id: 'media-1',
    name: '강남역 디지털 전광판',
    category: 'billboard',
    price: 5000000,
    location: {
      city: '서울',
      district: '강남구',
      dong: '역삼동',
      address: '서울시 강남구 역삼동 123-45',
      lat: 37.4979,
      lng: 127.0276
    },
    imageUrl: '/images/media/billboard-1.jpg',
    tags: ['강남역', '유동인구많음', '디지털'],
    exposureInfo: '평일 06:00-24:00, 주말 08:00-22:00'
  },
  // ... 더 많은 데이터
]
```

#### 2. 유틸 함수 사용
```typescript
// src/lib/utils/mock-helpers.ts
export const filterMedia = (mediaList: Media[], filters: MediaFilters) => {
  // ... (위 Phase 2 참조)
}
```

#### 3. Hook 구현
```typescript
// src/hooks/use-media-list.ts
import { useState, useMemo } from 'react'
import { MOCK_MEDIA_LIST } from '@/fixtures/media.fixture'
import { filterMedia } from '@/lib/utils/mock-helpers'
import { paginate } from '@/lib/utils/pagination'

export const useMediaList = (initialFilters: MediaFilters = {}) => {
  const [filters, setFilters] = useState(initialFilters)
  const [page, setPage] = useState(1)
  const limit = 15

  const filteredData = useMemo(() =>
    filterMedia(MOCK_MEDIA_LIST, filters),
    [filters]
  )

  const paginatedData = useMemo(() =>
    paginate(filteredData, page, limit),
    [filteredData, page]
  )

  return {
    ...paginatedData,
    filters,
    setFilters,
    page,
    setPage,
  }
}
```

#### 4. 컴포넌트 사용
```typescript
// src/app/media-list/media-list-client.tsx
'use client'

import { useMediaList } from '@/hooks/use-media-list'

export default function MediaListClient() {
  const {
    data,
    total,
    page,
    totalPages,
    setPage,
    setFilters
  } = useMediaList()

  return (
    <div>
      <FilterPanel onFilterChange={setFilters} />

      <MediaGrid media={data} />

      <Pagination
        current={page}
        total={totalPages}
        onChange={setPage}
      />
    </div>
  )
}
```

---

### 예시 2: Campaign Detail 페이지

#### 1. Fixture
```typescript
// src/fixtures/campaigns.fixture.ts
import { Campaign } from '@/types/entities/campaign'

export const MOCK_CAMPAIGNS: Campaign[] = [
  {
    id: 'campaign-1',
    title: '신제품 런칭 캠페인',
    status: 'active',
    advertiserType: 'enterprise',
    selectedMedia: ['media-1', 'media-2'],
    startDate: '2025-01-01',
    endDate: '2025-01-31',
    createdAt: '2024-12-01T00:00:00Z',
    updatedAt: '2024-12-01T00:00:00Z',
  },
  // ...
]
```

#### 2. Helper 함수
```typescript
// src/lib/utils/mock-helpers.ts
import { MOCK_CAMPAIGNS } from '@/fixtures/campaigns.fixture'
import { MOCK_MEDIA_LIST } from '@/fixtures/media.fixture'

export const getCampaignWithMedia = (campaignId: string) => {
  const campaign = MOCK_CAMPAIGNS.find(c => c.id === campaignId)
  if (!campaign) return null

  const medias = campaign.selectedMedia
    .map(mediaId => MOCK_MEDIA_LIST.find(m => m.id === mediaId))
    .filter(Boolean)

  return {
    ...campaign,
    medias
  }
}
```

#### 3. 서버 컴포넌트
```typescript
// src/app/campaigns/[id]/page.tsx
import { getCampaignWithMedia } from '@/lib/utils/mock-helpers'
import { notFound } from 'next/navigation'

export default function CampaignDetailPage({
  params
}: {
  params: { id: string }
}) {
  const campaign = getCampaignWithMedia(params.id)

  if (!campaign) {
    notFound()
  }

  return <CampaignDetailContent campaign={campaign} />
}
```

---

### 예시 3: 인증 처리

#### 1. User Fixture
```typescript
// src/fixtures/users.fixture.ts
export const MOCK_USERS = [
  {
    id: 'user-1',
    email: 'user@example.com',
    name: '홍길동',
    role: 'user',
  },
  {
    id: 'admin-1',
    email: 'admin@example.com',
    name: '관리자',
    role: 'admin',
  }
]
```

#### 2. Auth Hook
```typescript
// src/hooks/use-auth.ts
import { useState, useEffect } from 'react'
import { MOCK_USERS } from '@/fixtures/users.fixture'

export const useAuth = () => {
  const [user, setUser] = useState(null)

  useEffect(() => {
    const stored = localStorage.getItem('user')
    if (stored) {
      setUser(JSON.parse(stored))
    }
  }, [])

  const login = async (email: string, password: string) => {
    // Mock: 이메일만 확인
    const foundUser = MOCK_USERS.find(u => u.email === email)

    if (!foundUser) {
      throw new Error('User not found')
    }

    localStorage.setItem('user', JSON.stringify(foundUser))
    setUser(foundUser)
    return foundUser
  }

  const logout = () => {
    localStorage.removeItem('user')
    setUser(null)
  }

  return { user, login, logout, isAuthenticated: !!user }
}
```

#### 3. 로그인 컴포넌트
```typescript
// src/components/auth/login-form.tsx
'use client'

import { useAuth } from '@/hooks/use-auth'

export default function LoginForm() {
  const { login } = useAuth()
  const [email, setEmail] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()

    try {
      await login(email, 'any-password') // 비밀번호는 무시
      router.push('/dashboard')
    } catch (error) {
      alert('로그인 실패')
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="이메일 입력"
      />
      <button type="submit">로그인</button>
    </form>
  )
}
```

---

## 체크리스트

### Phase 1: 타입 분리 및 Fixtures 생성
- [ ] `src/types/entities/` 디렉토리 생성
- [ ] `src/fixtures/` 디렉토리 생성
- [ ] Media 타입 정의 (`types/entities/media.ts`)
- [ ] Campaign 타입 정의 (`types/entities/campaign.ts`)
- [ ] Location 타입 정의 (`types/entities/location.ts`)
- [ ] User 타입 정의 (`types/entities/user.ts`)
- [ ] Media fixture 생성 (`fixtures/media.fixture.ts`)
- [ ] Campaign fixture 생성 (`fixtures/campaigns.fixture.ts`)
- [ ] Location fixture 생성 (`fixtures/locations.fixture.ts`)
- [ ] User fixture 생성 (`fixtures/users.fixture.ts`)
- [ ] MediaType fixture 생성 (`fixtures/media-types.fixture.ts`)
- [ ] Inquiry fixture 생성 (`fixtures/inquiries.fixture.ts`)

### Phase 2: 유틸 함수 구현
- [ ] `lib/utils/mock-helpers.ts` 생성
- [ ] `lib/utils/pagination.ts` 생성
- [ ] Media 필터링 함수 구현
- [ ] Campaign 필터링 함수 구현
- [ ] 검색 함수 구현
- [ ] ID 조회 함수 구현
- [ ] 페이지네이션 함수 구현

### Phase 3: Repository 및 API Routes 제거
- [ ] Git 브랜치 생성 (`feature/remove-mock-api`)
- [ ] 현재 상태 커밋
- [ ] `lib/server/repositories/` 디렉토리 제거
- [ ] `lib/server/mockDb.ts` 제거
- [ ] `lib/api/services/` 디렉토리 제거
- [ ] `app/api/media/**` 제거
- [ ] `app/api/campaigns/**` 제거
- [ ] `app/api/admin/**` 제거
- [ ] `app/api/auth/**` 제거
- [ ] `app/api/ai-reports/**` 제거
- [ ] `app/api/media-types/**` 제거
- [ ] `app/api/locations/**` 제거 (단, location은 유지)

### Phase 4: 컴포넌트/Hooks/Stores 업데이트
- [ ] `hooks/use-media-list.ts` 업데이트
- [ ] `hooks/use-bookmarks.ts` 업데이트
- [ ] `hooks/campaign/use-campaign-data.ts` 업데이트
- [ ] `hooks/use-auth.ts` 업데이트
- [ ] `stores/ai-campaign-report-store.ts` 업데이트
- [ ] `app/media-list/page.tsx` 업데이트
- [ ] `app/media-detail/[id]/page.tsx` 업데이트
- [ ] `app/campaigns/[id]/page.tsx` 업데이트
- [ ] `app/(admin)/admin/**` 페이지들 업데이트
- [ ] `app/campaign/ai-report/**` 컴포넌트 업데이트

### Phase 5: 빌드 검증 및 테스트
- [ ] TypeScript 컴파일 에러 해결
- [ ] ESLint 경고 해결
- [ ] 개발 서버 정상 실행 확인
- [ ] 프로덕션 빌드 성공 확인
- [ ] 모든 페이지 기능 테스트
- [ ] 필터링/검색 기능 테스트
- [ ] 페이지네이션 테스트
- [ ] 인증 기능 테스트
- [ ] 관리자 기능 테스트

---

## 리스크 관리

### 🚨 주요 리스크

#### 리스크 1: 대량 파일 수정으로 인한 빌드 에러
**확률**: 높음
**영향도**: 높음
**완화 전략**:
- Phase별로 단계적 진행
- 각 Phase 후 즉시 빌드 검증
- Git commit을 자주 하여 롤백 포인트 확보

#### 리스크 2: 타입 불일치로 인한 런타임 에러
**확률**: 중간
**영향도**: 중간
**완화 전략**:
- TypeScript strict mode 활용
- 컴파일 에러 완전히 해결 후 다음 단계 진행
- 주요 페이지 수동 테스트 필수

#### 리스크 3: 성능 저하 (클라이언트 사이드 필터링)
**확률**: 낮음
**영향도**: 낮음
**완화 전략**:
- useMemo를 활용한 메모이제이션
- 대량 데이터는 가상 스크롤 적용
- 필요시 Web Worker 고려

#### 리스크 4: 인증 Mock의 보안 취약점
**확률**: 높음
**영향도**: 중간
**완화 전략**:
- 개발 환경에서만 사용 (production 빌드 시 경고)
- localStorage 사용 (httpOnly cookie 아님을 명시)
- Backend API 완성 시 즉시 교체 필요

### 🔧 롤백 계획

**문제 발생 시**:
```bash
# 1. 현재 작업 중인 Phase 확인
git status

# 2. 마지막 안정 커밋으로 롤백
git log --oneline
git reset --hard <commit-hash>

# 3. 또는 브랜치 전체 리셋
git checkout main
git branch -D feature/remove-mock-api
```

---

## 마이그레이션 후 TODO

### Backend API 연동 준비

1. **API Client 재구성**
   ```typescript
   // src/lib/api/client.ts
   export const apiClient = {
     get: async <T>(url: string): Promise<T> => {
       const response = await fetch(url)
       return response.json()
     },
     // ... post, put, delete
   }
   ```

2. **환경 변수 설정**
   ```env
   # .env.local
   NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
   NEXT_PUBLIC_USE_MOCK=false  # 실제 API 사용 시 false
   ```

3. **조건부 데이터 소스**
   ```typescript
   // src/lib/data-source.ts
   import { MOCK_MEDIA_LIST } from '@/fixtures/media.fixture'

   const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === 'true'

   export const getMediaList = USE_MOCK
     ? () => Promise.resolve(MOCK_MEDIA_LIST)
     : () => fetch('/api/media').then(r => r.json())
   ```

---

## 참고 자료

### 디렉토리 구조 (최종)

```
frontend/src/
├── app/
│   ├── api/
│   │   └── location/          # 유지 (네이버 지도 API)
│   │       ├── search/
│   │       └── geocode/
│   ├── media-list/
│   ├── campaigns/
│   └── (admin)/
├── components/
├── hooks/
│   ├── use-media-list.ts      # ✅ 업데이트됨
│   ├── use-auth.ts            # ✅ 업데이트됨
│   └── use-bookmarks.ts       # ✅ 업데이트됨
├── stores/
├── lib/
│   ├── utils/
│   │   ├── mock-helpers.ts    # ✅ 신규 생성
│   │   └── pagination.ts      # ✅ 신규 생성
│   └── api/
│       └── client.ts          # (미래: 실제 API용)
├── types/
│   └── entities/              # ✅ 신규 생성
│       ├── media.ts
│       ├── campaign.ts
│       ├── location.ts
│       └── user.ts
└── fixtures/                  # ✅ 신규 생성
    ├── media.fixture.ts
    ├── campaigns.fixture.ts
    ├── locations.fixture.ts
    ├── users.fixture.ts
    ├── media-types.fixture.ts
    └── inquiries.fixture.ts
```

### 관련 문서
- [Next.js Data Fetching](https://nextjs.org/docs/app/building-your-application/data-fetching)
- [React useMemo](https://react.dev/reference/react/useMemo)
- [TypeScript Type Definitions](https://www.typescriptlang.org/docs/handbook/2/type-declarations.html)

---

**작성자**: Development Team
**최종 업데이트**: 2025-10-09
**상태**: 준비 완료
