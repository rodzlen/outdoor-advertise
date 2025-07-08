## FEATURE:

API 통합 및 데이터 연동 - Mock API를 실제 Supabase API로 교체, 데이터 CRUD 작업 구현

## EXAMPLES:

### 1. 캠페인 API 서비스 예시
```typescript
// lib/api/campaign.ts
import { createClient } from '@/lib/supabase/client'
import { Campaign, CreateCampaignDTO } from '@/types'

export class CampaignAPI {
  static async getAll(userId: string) {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('campaigns')
      .select(`
        *,
        campaign_media (
          *,
          media (*)
        )
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
    
    if (error) throw error
    return data
  }
  
  static async getById(id: string) {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('campaigns')
      .select(`
        *,
        campaign_media (
          *,
          media (*)
        ),
        campaign_recommendations (*)
      `)
      .eq('id', id)
      .single()
    
    if (error) throw error
    return data
  }
  
  static async create(dto: CreateCampaignDTO) {
    const supabase = createClient()
    
    // 트랜잭션처럼 처리
    const { data: campaign, error: campaignError } = await supabase
      .from('campaigns')
      .insert({
        name: dto.name,
        type: dto.type,
        budget: dto.budget,
        start_date: dto.startDate,
        end_date: dto.endDate,
        target_regions: dto.targetRegions,
        status: 'DRAFT'
      })
      .select()
      .single()
    
    if (campaignError) throw campaignError
    
    // 선택된 매체 연결
    if (dto.selectedMedia?.length) {
      const { error: mediaError } = await supabase
        .from('campaign_media')
        .insert(
          dto.selectedMedia.map(mediaId => ({
            campaign_id: campaign.id,
            media_id: mediaId
          }))
        )
      
      if (mediaError) throw mediaError
    }
    
    return campaign
  }
  
  static async update(id: string, updates: Partial<Campaign>) {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('campaigns')
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    
    if (error) throw error
    return data
  }
  
  static async delete(id: string) {
    const supabase = createClient()
    
    const { error } = await supabase
      .from('campaigns')
      .delete()
      .eq('id', id)
    
    if (error) throw error
  }
}
```

### 2. 매체 검색 API 예시
```typescript
// lib/api/media.ts
export class MediaAPI {
  static async search(params: {
    category?: string
    location?: string
    priceRange?: [number, number]
    page?: number
    limit?: number
  }) {
    const supabase = createClient()
    const { category, location, priceRange, page = 1, limit = 20 } = params
    
    let query = supabase
      .from('media')
      .select('*', { count: 'exact' })
      .eq('is_active', true)
    
    if (category) {
      query = query.eq('category', category)
    }
    
    if (location) {
      query = query.ilike('location', `%${location}%`)
    }
    
    if (priceRange) {
      query = query
        .gte('base_price', priceRange[0])
        .lte('base_price', priceRange[1])
    }
    
    const { data, error, count } = await query
      .range((page - 1) * limit, page * limit - 1)
      .order('created_at', { ascending: false })
    
    if (error) throw error
    
    return {
      data,
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit)
      }
    }
  }
  
  static async getNearby(lat: number, lng: number, radiusKm: number = 5) {
    const supabase = createClient()
    
    // PostGIS를 활용한 거리 기반 검색
    const { data, error } = await supabase.rpc('get_nearby_media', {
      lat,
      lng,
      radius_km: radiusKm
    })
    
    if (error) throw error
    return data
  }
}
```

### 3. React Query 통합 예시
```typescript
// lib/hooks/use-campaigns.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { CampaignAPI } from '@/lib/api/campaign'
import { useAuth } from '@/components/auth-provider'

export function useCampaigns() {
  const { user } = useAuth()
  
  return useQuery({
    queryKey: ['campaigns', user?.id],
    queryFn: () => CampaignAPI.getAll(user!.id),
    enabled: !!user
  })
}

export function useCampaign(id: string) {
  return useQuery({
    queryKey: ['campaign', id],
    queryFn: () => CampaignAPI.getById(id),
    enabled: !!id
  })
}

export function useCreateCampaign() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  
  return useMutation({
    mutationFn: CampaignAPI.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaigns', user?.id] })
      toast.success('캠페인이 생성되었습니다')
    },
    onError: (error) => {
      toast.error('캠페인 생성 중 오류가 발생했습니다')
      console.error(error)
    }
  })
}

export function useUpdateCampaign() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Campaign> }) =>
      CampaignAPI.update(id, updates),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['campaign', data.id] })
      queryClient.invalidateQueries({ queryKey: ['campaigns'] })
    }
  })
}
```

### 4. 에러 처리 및 로딩 상태 예시
```tsx
// components/campaign/campaign-list.tsx
export function CampaignList() {
  const { data: campaigns, isLoading, error } = useCampaigns()
  
  if (isLoading) {
    return <CampaignListSkeleton />
  }
  
  if (error) {
    return (
      <ErrorState
        title="캠페인을 불러올 수 없습니다"
        description="잠시 후 다시 시도해주세요"
        action={
          <Button onClick={() => window.location.reload()}>
            새로고침
          </Button>
        }
      />
    )
  }
  
  if (!campaigns?.length) {
    return (
      <EmptyState
        title="아직 캠페인이 없습니다"
        description="첫 캠페인을 만들어보세요"
        action={
          <Button onClick={() => router.push('/campaign/create')}>
            캠페인 만들기
          </Button>
        }
      />
    )
  }
  
  return (
    <div className="grid gap-4">
      {campaigns.map((campaign) => (
        <CampaignCard key={campaign.id} campaign={campaign} />
      ))}
    </div>
  )
}
```

## DOCUMENTATION:

### 필수 참조 문서:
- **Supabase JavaScript Client**: https://supabase.com/docs/reference/javascript
- **React Query**: https://tanstack.com/query/latest
- **PostgreSQL Functions**: https://supabase.com/docs/guides/database/functions

### 프로젝트 문서:
- `types/index.ts`: API 타입 정의
- `lib/api/`: API 서비스 모듈

## OTHER CONSIDERATIONS:

### API 서비스 구조:
```
lib/api/
├── campaign.ts      # 캠페인 관련
├── media.ts         # 매체 관련
├── user.ts          # 사용자 관련
├── admin.ts         # 관리자 전용
└── utils.ts         # 공통 유틸리티
```

### 에러 처리 전략:
```typescript
// 공통 에러 처리
export async function apiRequest<T>(
  fn: () => Promise<T>
): Promise<{ data: T | null; error: Error | null }> {
  try {
    const data = await fn()
    return { data, error: null }
  } catch (error) {
    console.error('API Error:', error)
    return { 
      data: null, 
      error: error as Error 
    }
  }
}
```

### 낙관적 업데이트:
```typescript
// 즉시 UI 업데이트 후 서버 동기화
useMutation({
  mutationFn: updateFn,
  onMutate: async (newData) => {
    await queryClient.cancelQueries(['key'])
    const previousData = queryClient.getQueryData(['key'])
    queryClient.setQueryData(['key'], newData)
    return { previousData }
  },
  onError: (err, newData, context) => {
    queryClient.setQueryData(['key'], context.previousData)
  }
})
```

### 실시간 동기화:
```typescript
// Supabase Realtime 구독
useEffect(() => {
  const subscription = supabase
    .channel('campaigns')
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'campaigns'
    }, (payload) => {
      queryClient.invalidateQueries(['campaigns'])
    })
    .subscribe()
  
  return () => subscription.unsubscribe()
}, [])
```

### 페이지네이션 및 무한 스크롤:
```typescript
// 무한 쿼리
const {
  data,
  fetchNextPage,
  hasNextPage,
  isFetchingNextPage
} = useInfiniteQuery({
  queryKey: ['media', filters],
  queryFn: ({ pageParam = 1 }) => 
    MediaAPI.search({ ...filters, page: pageParam }),
  getNextPageParam: (lastPage) => 
    lastPage.pagination.page < lastPage.pagination.totalPages
      ? lastPage.pagination.page + 1
      : undefined
})
```