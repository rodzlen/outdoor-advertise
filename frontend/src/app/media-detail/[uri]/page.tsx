import MediaDetailClient from './media-detail-client'
import type { MediaCategory } from '@/types/entities'

export default async function MediaDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ uri: string }>
  searchParams: Promise<{ type?: string; productType?: string }>
}) {
  const { uri } = await params
  const { type, productType } = await searchParams

  // type 파라미터를 MediaCategory로 변환 (기본값: billboard)
  const category: MediaCategory = (type as MediaCategory) || 'billboard'
  
  // productType 파라미터 처리 (기본값: single)
  const effectiveProductType = (productType === 'package' ? 'package' : 'single') as 'single' | 'package'

  return <MediaDetailClient mediaId={uri} category={category} productType={effectiveProductType} />
}
