import MediaDetailClient from './media-detail-client'
import type { MediaCategory } from '@/types/entities'
import type { Metadata } from 'next'
import { mediaBillboardAdApi } from '@/generated/swagger/MediaBillboardAd/MediaBillboardAd.query'
import { mediaElevatorAdApi } from '@/generated/swagger/MediaElevatorAd/MediaElevatorAd.query'
import { mediaElevatorPackageApi } from '@/generated/swagger/MediaElevatorPackage/MediaElevatorPackage.query'
import { mediaBusAdApi } from '@/generated/swagger/MediaBusAd/MediaBusAd.query'
import { mediaBusPackageApi } from '@/generated/swagger/MediaBusPackage/MediaBusPackage.query'
import { generateJsonLd } from './_source/utils/generate-json-ld'

// 매체 정보 가져오기 함수
async function fetchMediaData(
  mediaId: string,
  category: MediaCategory,
  productType: 'single' | 'package'
) {
  try {
    const id = Number(mediaId)

    if (category === 'billboard') {
      const data = await mediaBillboardAdApi.v1MediasBillboardRetrieve({ mediaId: id })
      // option 배열이 root level에 있으므로 billboardad에 포함시켜 반환
      return {
        ...data.billboardad,
        media_options: data.option || [],
      }
    } else if (category === 'apartment') {
      if (productType === 'package') {
        const data = await mediaElevatorPackageApi.v1MediasElevatorPackageRetrieve({ mediaId: id })
        return data
      } else {
        const data = await mediaElevatorAdApi.v1MediasElevatorSingleRetrieve({ mediaId: id })
        return data
      }
    } else if (category === 'busStop') {
      if (productType === 'package') {
        const data = await mediaBusPackageApi.v1MediasBusPackageRetrieve({ mediaId: id })
        return data
      } else {
        const data = await mediaBusAdApi.v1MediasBusSingleRetrieve({ mediaId: id })
        return data
      }
    }
    return null
  } catch (error) {
    console.error('Failed to fetch media data:', error)
    return null
  }
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ type?: string; productType?: string }>
}): Promise<Metadata> {
  const { id } = await params
  const { type, productType } = await searchParams

  const category: MediaCategory = (type as MediaCategory) || 'billboard'
  const effectiveProductType = (productType === 'package' ? 'package' : 'single') as 'single' | 'package'

  const mediaData = await fetchMediaData(id, category, effectiveProductType)

  // 기본 메타데이터
  const defaultTitle = 'Adrover - AI 기반 옥외광고 캠페인 플랫폼'
  const defaultDescription = 'AI 기술을 활용하여 광고주에게 최적화된 옥외광고 캠페인을 추천하고, 효과적인 광고 집행을 지원하는 플랫폼'

  if (!mediaData) {
    return {
      title: defaultTitle,
      description: defaultDescription,
    }
  }

  // API에서 제공하는 title 사용 또는 기본 제목 생성
  const title = mediaData.title || `${mediaData.name} - Adrover`
  const description = mediaData.description || `${mediaData.name} 광고 매체 정보를 확인하세요.`
  const imageUrl = mediaData.image_url?.[0] || '/image/og-image.png'

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [imageUrl],
      siteName: 'Adrover',
      locale: 'ko_KR',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [imageUrl],
    },
    alternates: {
      canonical: `/media-detail/${id}${type ? `?type=${type}` : ''}${productType === 'package' ? '&productType=package' : ''}`,
    },
    other: {
      'og:type': 'product',
    },
  }
}

export default async function MediaDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ type?: string; productType?: string }>
}) {
  const { id } = await params
  const { type, productType } = await searchParams

  // type 파라미터를 MediaCategory로 변환 (기본값: billboard)
  const category: MediaCategory = (type as MediaCategory) || 'billboard'

  // productType 파라미터 처리 (기본값: single)
  const effectiveProductType = (productType === 'package' ? 'package' : 'single') as
    | 'single'
    | 'package'

  // JSON-LD용 데이터 가져오기
  const mediaData = await fetchMediaData(id, category, effectiveProductType)
  const jsonLd = generateJsonLd(mediaData, id, category, effectiveProductType)

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd),
          }}
        />
      )}
      <MediaDetailClient mediaId={id} category={category} productType={effectiveProductType} />
    </>
  )
}
