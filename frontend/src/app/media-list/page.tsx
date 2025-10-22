import { Suspense } from 'react'
import { MediaCategory } from '@/types/entities'
import MediaListClient from './media-list-client'
import { mediaBillboardAdApi } from '@/generated/swagger/MediaBillboardAd/MediaBillboardAd.query'
import type { BillBoardListType } from '@/generated/swagger/@types/data-contracts'
import { cookies } from 'next/headers'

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
  const mediaType = params.type || 'billboard' // 기본값을 billboard로 설정
  const page = Number(params.page || '1')
  const city = params.city
  const district = params.district
  const dong = params.dong
  const searchQuery = params.q

  const cookieStore = await cookies()
  const token = cookieStore.get('access_token')?.value

  // 전광판 API 호출
  let billboardData: BillBoardListType[] = []
  let totalCount = 0
  let error: string | null = null

  try {
    const response = await mediaBillboardAdApi.v1MediasBillboardList({
      query: { page },
      params: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    })

    // 디버깅: API 응답 확인 (필요시 주석 해제)
    console.log('📊 Billboard API Response:', {
      count: response.count,
      resultsLength: response.results?.length,
      next: response.next,
      previous: response.previous,
      firstItem: response.results?.[0],
    })

    // HttpClient는 response.data를 자동으로 반환하므로 response.results로 접근
    billboardData = response.results || []
    totalCount = response.count || 0
  } catch (err) {
    console.error('❌ Failed to fetch billboard data:', err)
    error = 'Failed to load billboard data'
  }

  // 이미지 URL 추출 함수 (CSV 형식: "파일명 (URL)" -> "URL")
  const extractImageUrl = (imageString: string | null): string | undefined => {
    if (!imageString) return undefined

    // "파일명 (URL)" 형식에서 URL만 추출
    const urlMatch = imageString.match(/https?:\/\/[^\s)]+/)
    return urlMatch ? urlMatch[0] : undefined
  }

  // API 응답을 기존 UI 형식으로 변환
  const transformedData = billboardData.map((item) => ({
    id: String(item.media_id),
    name: item.name,
    category: 'billboard' as const,
    imageUrl: extractImageUrl(item.image),
    price: item.min_price,
    priceUnit: item.period_type === '월' ? ('month' as const) : ('week' as const),
    availability: 'available' as const,
    location: {
      address:
        `${item.location.city || ''} ${item.location.district || ''} ${item.location.town || ''}`.trim(),
      city: item.location.city || undefined,
      district: item.location.district || undefined,
      dong: item.location.town || undefined,
      lat: 0, // TODO: API에 lat/lng 추가 필요시 처리
      lng: 0,
    },
    specifications: {
      // TODO: API에서 사이즈 정보 제공 시 추가
    },
    exposureInfo: `최소 ${item.period_value}${item.period_type}`,
    isBookmarked: item.is_bookmarked,
  }))

  const mediaData = {
    data: transformedData,
    total: totalCount,
    page: page,
    totalPages: Math.ceil(totalCount / 20), // 페이지당 20개 가정
  }

  // TODO: locations 데이터도 fixture로 대체 필요
  const locationsData: any[] = []

  return (
    <Suspense fallback={<div>Loading...</div>}>
      <MediaListClient
        initialData={mediaData}
        locations={locationsData}
        mediaType={mediaType}
        currentPage={page}
        selectedCity={city}
        selectedDistrict={district}
        selectedDong={dong}
        searchQuery={searchQuery}
        error={error}
      />
    </Suspense>
  )
}
