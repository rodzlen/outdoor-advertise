import MediaDetailClient from './media-detail-client'
import { MOCK_MEDIA_LIST } from '@/fixtures'
import { getMockMediaById } from '@/fixtures/media.fixture'
import { notFound } from 'next/navigation'

export default async function MediaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  // Use mock data
  const media = getMockMediaById(id)

  if (!media) {
    notFound()
  }

  // TODO: locations 데이터도 fixture로 대체 필요
  const locations: any[] = []

  return (
    <MediaDetailClient
      media={media}
      locations={locations}
    />
  )
}