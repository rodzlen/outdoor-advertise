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
  }>
}

export default async function MediaListPage({ searchParams }: PageProps) {
  const params = await searchParams
  const mediaType = params.type || 'billboard' // 기본값을 billboard로 설정
  const page = Number(params.page || '1')
  const city = params.city
  const district = params.district

  // 서버에서 데이터 페칭
  const [mediaData, citiesData, districtsData] = await Promise.all([
    mediaService.list({
      category: mediaType,
      city,
      district,
      page,
      limit: 15,
    }),
    locationsService.getCities(),
    city ? locationsService.getDistricts(city) : Promise.resolve({ data: [], total: 0 })
  ])

  return (
    <Suspense fallback={<div>Loading...</div>}>
      <MediaListClient
        initialData={mediaData}
        cities={citiesData.data}
        districts={districtsData.data}
        mediaType={mediaType}
        currentPage={page}
        selectedCity={city}
        selectedDistrict={district}
      />
    </Suspense>
  )
}