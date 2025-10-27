import MediaDetailClient from './media-detail-client'
import type { MediaCategory } from '@/types/entities'

export default async function MediaDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ type?: string }>
}) {
  const { id } = await params
  const { type } = await searchParams

  // type 파라미터를 MediaCategory로 변환 (기본값: billboard)
  const category: MediaCategory = (type as MediaCategory) || 'billboard'

  return <MediaDetailClient mediaId={id} category={category} />
}
