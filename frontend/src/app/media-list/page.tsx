import { Suspense } from 'react'
import { cookies } from 'next/headers'
import { dehydrate, HydrationBoundary, QueryClient } from '@tanstack/react-query'
import { MediaCategory } from '@/types/entities'
import MediaListClient from './media-list-client'
import {
  mediaBillboardAdApi,
  QUERY_KEY_MEDIA_BILLBOARD_AD_API,
} from '@/generated/swagger/MediaBillboardAd/MediaBillboardAd.query'
import {
  mediaElevatorAdApi,
  QUERY_KEY_MEDIA_ELEVATOR_AD_API,
} from '@/generated/swagger/MediaElevatorAd/MediaElevatorAd.query'
import {
  mediaElevatorPackageApi,
  QUERY_KEY_MEDIA_ELEVATOR_PACKAGE_API,
} from '@/generated/swagger/MediaElevatorPackage/MediaElevatorPackage.query'
import {
  mediaBusAdApi,
  QUERY_KEY_MEDIA_BUS_AD_API,
} from '@/generated/swagger/MediaBusAd/MediaBusAd.query'
import {
  mediaBusPackageApi,
  QUERY_KEY_MEDIA_BUS_PACKAGE_API,
} from '@/generated/swagger/MediaBusPackage/MediaBusPackage.query'

interface PageProps {
  searchParams: Promise<{
    type?: MediaCategory
    page?: string
    city?: string
    district?: string
    dong?: string
    q?: string
    productType?: 'single' | 'package'
  }>
}

export default async function MediaListPage({ searchParams }: PageProps) {
  const params = await searchParams
  const mediaType = params.type || 'billboard'
  const page = Number(params.page || '1')
  const productType = params.productType || 'single'

  // React Query 클라이언트 생성
  const queryClient = new QueryClient()

  // 서버에서 쿠키 읽기
  const cookieStore = await cookies()
  const token = cookieStore.get('access_token')?.value

  // 서버에서 타입별 React Query로 prefetch
  if (mediaType === 'apartment') {
    // 엘리베이터 데이터 prefetch - 단일/패키지 구분
    if (productType === 'package') {
      await queryClient.prefetchQuery({
        queryKey: QUERY_KEY_MEDIA_ELEVATOR_PACKAGE_API.V_1_MEDIAS_ELEVATOR_PACKACGE_LIST({
          query: { page },
        }),
        queryFn: async () => {
          const response = await mediaElevatorPackageApi.v1MediasElevatorPackacgeList({
            query: { page },
            params: {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            },
          })

          console.log('🏢 Server Prefetch Elevator Package Response:', {
            count: response.count,
            resultsLength: response.results?.length,
            hasToken: !!token,
            firstItem: response.results?.[0],
          })

          return response
        },
      })
    } else {
      await queryClient.prefetchQuery({
        queryKey: QUERY_KEY_MEDIA_ELEVATOR_AD_API.V_1_MEDIAS_ELEVATOR_SINGLE_LIST({
          query: { page },
        }),
        queryFn: async () => {
          const response = await mediaElevatorAdApi.v1MediasElevatorSingleList({
            query: { page },
            params: {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            },
          })

          console.log('🏢 Server Prefetch Elevator Single Response:', {
            count: response.count,
            resultsLength: response.results?.length,
            hasToken: !!token,
            firstItem: response.results?.[0],
          })

          return response
        },
      })
    }
  } else if (mediaType === 'busStop') {
    // 버스 정류장 데이터 prefetch - 단일/패키지 구분
    if (productType === 'package') {
      await queryClient.prefetchQuery({
        queryKey: QUERY_KEY_MEDIA_BUS_PACKAGE_API.V_1_MEDIAS_BUS_PACKAGE_LIST({
          query: { page },
        }),
        queryFn: async () => {
          const response = await mediaBusPackageApi.v1MediasBusPackageList({
            query: { page },
            params: {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            },
          })

          console.log('🚌 Server Prefetch Bus Package Response:', {
            count: response.count,
            resultsLength: response.results?.length,
            hasToken: !!token,
            firstItem: response.results?.[0],
          })

          return response
        },
      })
    } else {
      await queryClient.prefetchQuery({
        queryKey: QUERY_KEY_MEDIA_BUS_AD_API.V_1_MEDIAS_BUS_SINGLE_LIST({
          query: { page },
        }),
        queryFn: async () => {
          const response = await mediaBusAdApi.v1MediasBusSingleList({
            query: { page },
            params: {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            },
          })

          console.log('🚌 Server Prefetch Bus Single Response:', {
            count: response.count,
            resultsLength: response.results?.length,
            hasToken: !!token,
            firstItem: response.results?.[0],
          })

          return response
        },
      })
    }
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

  // TODO: locations 데이터도 fixture로 대체 필요
  const locationsData: any[] = []

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <Suspense fallback={<div>Loading...</div>}>
        <MediaListClient searchParams={params} locations={locationsData} />
      </Suspense>
    </HydrationBoundary>
  )
}
