import MediaDetailClient from './media-detail-client'
import { mediaRepository } from '@/lib/server/repositories/media'
import { locationsRepository } from '@/lib/server/repositories/locations'
import { notFound } from 'next/navigation'

export default async function MediaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  try {
    const { id } = await params

    // Repository를 직접 사용 (API 호출 대신)
    const media = await mediaRepository.get(id)
    const locations = await locationsRepository.list()

    return (
      <MediaDetailClient
        media={media}
        locations={locations}
      />
    )
  } catch (error) {
    notFound()
  }
}