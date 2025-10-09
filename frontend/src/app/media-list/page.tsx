import { Suspense } from 'react'
import { MediaCategory } from '@/types/entities'
import { MOCK_MEDIA_LIST } from '@/fixtures'
import { filterMedia } from '@/lib/utils/mock-helpers'
import { paginate } from '@/lib/utils/pagination'
import MediaListClient from './media-list-client'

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

  // Use mock data with client-side filtering
  const filteredMedia = filterMedia(MOCK_MEDIA_LIST, {
    category: mediaType,
    city,
    district,
    dong,
    searchQuery,
  })

  const mediaData = paginate(filteredMedia, page, 20)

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
      />
    </Suspense>
  )
}