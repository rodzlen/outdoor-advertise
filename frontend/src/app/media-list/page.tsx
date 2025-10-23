import { Suspense } from 'react'
import { cookies } from 'next/headers'
import { dehydrate, HydrationBoundary, QueryClient } from '@tanstack/react-query'
import { MediaCategory } from '@/types/entities'
import MediaListClient from './media-list-client'
import { mediaBillboardAdApi, QUERY_KEY_MEDIA_BILLBOARD_AD_API } from '@/generated/swagger/MediaBillboardAd/MediaBillboardAd.query'

interface PageProps {
  searchParams: Promise<{
    type?: MediaCategory
    page?: string
    city?: string
    district?: string
    dong?: string
    q?: string
  }>
}

export default async function MediaListPage({ searchParams }: PageProps) {
  const params = await searchParams
  const mediaType = params.type || 'billboard'
  const page = Number(params.page || '1')
  
  // React Query 클라이언트 생성
  const queryClient = new QueryClient()
  
  // 서버에서 쿠키 읽기
  const cookieStore = await cookies()
  const token = cookieStore.get('access_token')?.value

  // 서버에서 React Query로 prefetch
  await queryClient.prefetchQuery({
    queryKey: QUERY_KEY_MEDIA_BILLBOARD_AD_API.V_1_MEDIAS_BILLBOARD_LIST({
      query: { page }
    }),
    queryFn: async () => {
      const response = await mediaBillboardAdApi.v1MediasBillboardList({
        query: { page },
        params: {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      })
      
      console.log('📊 Server Prefetch Response:', {
        count: response.count,
        resultsLength: response.results?.length,
        hasToken: !!token,
        firstItem: response.results?.[0],
      })
      
      return response
    },
  })

  // TODO: locations 데이터도 fixture로 대체 필요
  const locationsData: any[] = []

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <Suspense fallback={<div>Loading...</div>}>
        <MediaListClient
          searchParams={params}
          locations={locationsData}
        />
      </Suspense>
    </HydrationBoundary>
  )
}
