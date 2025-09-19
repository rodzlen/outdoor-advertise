import { Suspense } from 'react'
import { MediaCategory } from '@/lib/server/mockDb'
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

  // Vercel 배포 환경 대응
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000')

  // 서버에서 데이터 페칭 - 직접 fetch 사용
  const searchParams2 = new URLSearchParams({
    category: mediaType,
    ...(city && { city }),
    ...(district && { district }),
    ...(dong && { dong }),
    ...(searchQuery && { q: searchQuery }),
    page: page.toString(),
    limit: '20',
  })

  const [mediaResponse, locationsResponse] = await Promise.all([
    fetch(`${baseUrl}/api/media?${searchParams2}`, { cache: 'no-store' }),
    fetch(`${baseUrl}/api/locations`, { cache: 'no-store' })
  ])

  const mediaData = await mediaResponse.json()
  const locationsData = await locationsResponse.json()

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