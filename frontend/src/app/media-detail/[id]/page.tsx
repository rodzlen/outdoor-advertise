import MediaDetailClient from './media-detail-client'
import { mediaRepository } from '@/lib/server/repositories/media'
import { locationsRepository } from '@/lib/server/repositories/locations'
import { notFound } from 'next/navigation'

export default async function MediaDetailPage({
  params,
}: {
  params: { id: string }
}) {
  try {
    const media = await mediaRepository.get(params.id)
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