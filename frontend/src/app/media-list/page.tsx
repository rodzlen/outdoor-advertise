import { Suspense } from 'react'
import { cookies } from 'next/headers'
import { dehydrate, HydrationBoundary, QueryClient } from '@tanstack/react-query'
import { MediaCategory } from '@/types/entities'
import MediaListClient from './media-list-client'
import { KOREA_LOCATIONS } from '@/constants/locations-data'
import {
  mediaBillboardAdApi,
  QUERY_KEY_MEDIA_BILLBOARD_AD_API,
} from '@/generated/swagger/MediaBillboardAd/MediaBillboardAd.query'
import {
  mediaElevatorApi,
  QUERY_KEY_MEDIA_ELEVATOR_API,
} from '@/generated/swagger/MediaElevator/MediaElevator.query'
import {
  mediaBusApi,
  QUERY_KEY_MEDIA_BUS_API,
} from '@/generated/swagger/MediaBus/MediaBus.query'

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

  // 서버에서 타입별 React Query로 prefetch
  if (mediaType === 'apartment') {
    // 엘리베이터 통합 데이터 prefetch
    await queryClient.prefetchQuery({
      queryKey: QUERY_KEY_MEDIA_ELEVATOR_API.V_1_MEDIAS_ELEVATOR_LIST({
        query: { page },
      }),
      queryFn: async () => {
        const response = await mediaElevatorApi.v1MediasElevatorList({
          query: { page },
          params: {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        })

        console.log('🏢 Server Prefetch Elevator Response:', {
          count: response.count,
          resultsLength: response.results?.length,
          hasToken: !!token,
          firstItem: response.results?.[0],
        })

        return response
      },
    })
  } else if (mediaType === 'busStop') {
    // 버스 통합 데이터 prefetch
    await queryClient.prefetchQuery({
      queryKey: QUERY_KEY_MEDIA_BUS_API.V_1_MEDIAS_BUS_LIST({
        query: { page },
      }),
      queryFn: async () => {
        const response = await mediaBusApi.v1MediasBusList({
          query: { page },
          params: {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        })

        console.log('🚌 Server Prefetch Bus Response:', {
          count: response.count,
          resultsLength: response.results?.length,
          hasToken: !!token,
          firstItem: response.results?.[0],
        })

        return response
      },
    })
  } else {
    // 전광판 데이터 prefetch (기본값)
    await queryClient.prefetchQuery({
      queryKey: QUERY_KEY_MEDIA_BILLBOARD_AD_API.V_1_MEDIAS_BILLBOARD_LIST({
        query: { page },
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

        console.log('📊 Server Prefetch Billboard Response:', {
          count: response.count,
          resultsLength: response.results?.length,
          hasToken: !!token,
          firstItem: response.results?.[0],
        })

        return response
      },
    })
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <MediaListClient searchParams={params} locations={KOREA_LOCATIONS} />
    </HydrationBoundary>
  )
}
