import MediaDetailClient from './media-detail-client'
import { notFound } from 'next/navigation'

export default async function MediaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  try {
    const { id } = await params

    // Vercel 배포 환경 대응
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL ||
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000')

    // API를 통한 데이터 페칭
    const [mediaResponse, locationsResponse] = await Promise.all([
      fetch(`${baseUrl}/api/media/${id}`, { cache: 'no-store' }),
      fetch(`${baseUrl}/api/locations`, { cache: 'no-store' })
    ])

    if (!mediaResponse.ok) {
      notFound()
    }

    const mediaData = await mediaResponse.json()
    const locationsData = await locationsResponse.json()

    return (
      <MediaDetailClient
        media={mediaData.data}
        locations={locationsData.data}
      />
    )
  } catch (error) {
    notFound()
  }
}