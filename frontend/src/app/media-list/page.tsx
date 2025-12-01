import { Suspense } from 'react'
import { cookies } from 'next/headers'
import { dehydrate, HydrationBoundary, QueryClient } from '@tanstack/react-query'
import { MediaCategory } from '@/types/entities'
import type { Metadata } from 'next'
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

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const params = await searchParams
  const mediaType = params.type || 'billboard'
  const city = params.city
  const searchQuery = params.q
  
  // 매체 타입별 제목
  const mediaTypeNames: Record<string, string> = {
    billboard: '전광판',
    busStop: '버스정류장',
    apartment: '아파트 엘리베이터',
    all: '전체'
  }
  
  const mediaTypeName = mediaTypeNames[mediaType] || '전광판'
  
  // 동적 제목 생성
  let title = `${mediaTypeName} 광고 매체`
  if (city) {
    title = `${city} ${title}`
  }
  if (searchQuery) {
    title = `"${searchQuery}" 검색 결과 - ${title}`
  }
  title += ' | Adrover'
  
  // 동적 설명 생성
  let description = `전국 ${mediaTypeName} 광고 매체를 한눈에 확인하고 비교하세요.`
  if (city) {
    description = `${city} 지역의 ${mediaTypeName} 광고 매체를 찾아보세요.`
  }
  description += ' AI 기술로 최적의 광고 매체를 추천받고, 효과적인 캠페인을 시작하세요.'
  
  // 키워드 생성
  const keywords = [
    '옥외광고',
    `${mediaTypeName} 광고`,
    '디지털 사이니지',
    'OOH 광고',
    '광고 매체',
    '옥외광고 플랫폼'
  ]
  if (city) {
    keywords.push(`${city} 옥외광고`, `${city} ${mediaTypeName}`)
  }
  
  return {
    title,
    description,
    keywords: keywords.join(', '),
    openGraph: {
      title,
      description,
      type: 'website',
      siteName: 'Adrover',
      locale: 'ko_KR',
      images: [{
        url: '/image/og-media-list.png',
        width: 1200,
        height: 630,
        alt: `${mediaTypeName} 광고 매체 리스트`
      }]
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/image/og-media-list.png']
    },
    alternates: {
      canonical: `/media-list${mediaType !== 'billboard' ? `?type=${mediaType}` : ''}`
    },
    other: {
      'application-name': 'Adrover',
      'msapplication-tooltip': 'AI 기반 옥외광고 플랫폼',
      'format-detection': 'telephone=no'
    }
  }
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
