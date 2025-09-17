import { Suspense } from 'react'
import { MediaCategory } from '@/lib/server/mockDb'
import { mediaService } from '@/lib/api/services/mediaService'
import { locationsService } from '@/lib/api/services/locationsService'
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

  // 서버에서 데이터 페칭
  const [mediaData, locationsData] = await Promise.all([
    mediaService.list({
      category: mediaType,
      city,
      district,
      dong,
      searchQuery,
      page,
      limit: 20,
    }),
    locationsService.list()
  ])

  return (
    <Suspense fallback={<div>Loading...</div>}>
      <MediaListClient
        initialData={mediaData}
        locations={locationsData.data}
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