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
import { mediaBusApi, QUERY_KEY_MEDIA_BUS_API } from '@/generated/swagger/MediaBus/MediaBus.query'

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
  const district = params.district
  const dong = params.dong

  // 지역명 생성
  const locationParts = [city, district, dong].filter(Boolean)
  const location = locationParts.length > 0 ? locationParts.join(' ') : '전국'

  // 카테고리별 타이틀/설명 설정
  const metaConfig: Record<string, { title: string; description: string }> = {
    billboard: {
      title: `${location} 전광판 광고 목록 | 애드로버AI`,
      description: `${location} 전광판 광고 매체의 위치와 가격을 편리하게 확인하고 비교하세요. AI 기술로 최적의 광고 매체를 추천받고, 효과적인 캠페인을 시작하세요.`,
    },
    busStop: {
      title: `${location} 버스정류장·버스쉘터 광고 목록 | 애드로버AI`,
      description: `${location} 버스정류장 광고 매체의 위치와 가격을 편리하게 확인하고 비교하세요. AI 기술로 최적의 광고 매체를 추천받고, 효과적인 캠페인을 시작하세요.`,
    },
    apartment: {
      title: `${location} 아파트 엘리베이터 광고 목록 – 포커스미디어·타운보드·미디어믿 | 애드로버AI`,
      description: `${location} 아파트 엘리베이터 광고 매체의 위치와 가격을 편리하게 확인하고 비교하세요. AI 기술로 최적의 광고 매체를 추천받고, 효과적인 캠페인을 시작하세요. 포커스미디어, 타운보드, 미디어믿 등 다양한 브랜드의 엘리베이터 광고를 하실 수 있습니다.`,
    },
  }

  const { title, description } = metaConfig[mediaType] || metaConfig.billboard

  // Canonical URL 생성 (page, q 제외)
  const canonicalParams = new URLSearchParams()
  canonicalParams.set('type', mediaType)
  if (city) canonicalParams.set('city', city)
  if (district) canonicalParams.set('district', district)
  if (dong) canonicalParams.set('dong', dong)
  const canonical = `/media-list?${canonicalParams.toString()}`

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
      siteName: 'Adrover',
      locale: 'ko_KR',
      images: ['/image/og-image.png'],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/image/og-image.png'],
    },
    alternates: {
      canonical,
    },
  }
}

export default async function MediaListPage({ searchParams }: PageProps) {
  const params = await searchParams
  const mediaType = params.type || 'billboard'

  // React Query 클라이언트 생성
  const queryClient = new QueryClient()

  // 서버에서 쿠키 읽기
  const cookieStore = await cookies()
  const token = cookieStore.get('access_token')?.value

  // 서버에서 타입별 React Query로 prefetch
  if (mediaType === 'apartment') {
    // 엘리베이터 통합 데이터 prefetch
    await queryClient.prefetchQuery({
      queryKey: QUERY_KEY_MEDIA_ELEVATOR_API.V_1_MEDIAS_ELEVATOR_LIST({}),
      queryFn: async () => {
        const response = await mediaElevatorApi.v1MediasElevatorList({
          params: {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        })

        console.log('🏢 Server Prefetch Elevator Response:', {
          count: response.length,
          hasToken: !!token,
          firstItem: response[0],
        })

        return response
      },
    })
  } else if (mediaType === 'busStop') {
    // 버스 통합 데이터 prefetch
    await queryClient.prefetchQuery({
      queryKey: QUERY_KEY_MEDIA_BUS_API.V_1_MEDIAS_BUS_LIST({}),
      queryFn: async () => {
        const response = await mediaBusApi.v1MediasBusList({
          params: {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        })

        console.log('🚌 Server Prefetch Bus Response:', {
          count: response.length,
          hasToken: !!token,
          firstItem: response[0],
        })

        return response
      },
    })
  } else {
    // 전광판 데이터 prefetch (기본값)
    await queryClient.prefetchQuery({
      queryKey: QUERY_KEY_MEDIA_BILLBOARD_AD_API.V_1_MEDIAS_BILLBOARD_LIST({}),
      queryFn: async () => {
        const response = await mediaBillboardAdApi.v1MediasBillboardList({
          params: {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        })

        console.log('📊 Server Prefetch Billboard Response:', {
          count: response.length,
          hasToken: !!token,
          firstItem: response[0],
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
