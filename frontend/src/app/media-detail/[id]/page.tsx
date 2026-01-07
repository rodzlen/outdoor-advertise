import MediaDetailClient from './media-detail-client'
import type { MediaCategory } from '@/types/entities'
import type { Metadata } from 'next'
import { mediaBillboardAdApi } from '@/generated/swagger/MediaBillboardAd/MediaBillboardAd.query'
import { mediaElevatorAdApi } from '@/generated/swagger/MediaElevatorAd/MediaElevatorAd.query'
import { mediaElevatorPackageApi } from '@/generated/swagger/MediaElevatorPackage/MediaElevatorPackage.query'
import { mediaBusAdApi } from '@/generated/swagger/MediaBusAd/MediaBusAd.query'
import { mediaBusPackageApi } from '@/generated/swagger/MediaBusPackage/MediaBusPackage.query'

// 카테고리 한글명 매핑
const categoryNames: Record<string, string> = {
  billboard: '전광판',
  busStop: '버스정류장',
  apartment: '아파트 엘리베이터',
}

// JSON-LD 생성 함수
function generateJsonLd(
  mediaData: any,
  mediaId: string,
  category: MediaCategory,
  productType: 'single' | 'package'
) {
  if (!mediaData) return null

  const baseUrl = 'https://adrover.ai'
  const categoryName = categoryNames[category] || '옥외광고'

  // 위치 정보 추출
  const location = mediaData.location || {}
  const coordinates = mediaData.coordinates?.[0] || {}

  // 지역 서비스 영역 생성
  const areaServedStr = [location.city, location.district, location.town]
    .filter(Boolean)
    .join(' ')
  const areaServed = areaServedStr ? [areaServedStr] : []

  // 이미지 배열
  const images = Array.isArray(mediaData.image_url)
    ? mediaData.image_url
    : mediaData.image_url
      ? [mediaData.image_url]
      : []

  // 옵션/가격 정보
  const options = mediaData.media_options || []

  // 기본 JSON-LD 구조
  const jsonLd: any = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${baseUrl}/media-detail/${mediaId}?type=${category}${productType === 'package' ? '&productType=package' : ''}`,
    name: mediaData.name || '',
    sku: String(mediaData.media_id || mediaId),
    description: mediaData.description || `${mediaData.name} ${categoryName} 광고 매체`,
    category: categoryName,
    brand: {
      '@type': 'Brand',
      name: '애드로버AI',
      alternateName: 'AdroverAI',
    },
  }

  if (images.length > 0) {
    jsonLd.image = images
  }

  if (areaServed.length > 0) {
    jsonLd.areaServed = areaServed
  }

  // 위치 정보 추가
  if (coordinates.lat && coordinates.lon) {
    jsonLd.contentLocation = {
      '@type': 'Place',
      name: mediaData.name || '',
      address: {
        '@type': 'PostalAddress',
        streetAddress: coordinates.address || '',
        addressLocality: location.district || '',
        addressRegion: location.city || '',
        addressCountry: 'KR',
      },
      geo: {
        '@type': 'GeoCoordinates',
        latitude: coordinates.lat,
        longitude: coordinates.lon,
      },
    }
  }

  // 매체 스펙 추가 (전광판)
  if (category === 'billboard') {
    const additionalProperties = []

    if (mediaData.type) {
      additionalProperties.push({ '@type': 'PropertyValue', name: '형식', value: mediaData.type })
    }
    if (mediaData.orientation) {
      additionalProperties.push({ '@type': 'PropertyValue', name: '방향', value: mediaData.orientation })
    }
    if (mediaData.placement) {
      additionalProperties.push({ '@type': 'PropertyValue', name: '설치 위치', value: mediaData.placement })
    }
    if (mediaData.width && mediaData.height) {
      additionalProperties.push({
        '@type': 'PropertyValue',
        name: '사이즈',
        value: `${mediaData.width} x ${mediaData.height} m`,
        unitCode: 'MTR',
      })
    }
    if (mediaData.pixel_weight && mediaData.pixel_height) {
      additionalProperties.push({
        '@type': 'PropertyValue',
        name: '해상도',
        value: `${mediaData.pixel_weight} x ${mediaData.pixel_height} px`,
      })
    }
    if (mediaData.device_amount) {
      additionalProperties.push({ '@type': 'PropertyValue', name: '기기 수량', value: mediaData.device_amount })
    }
    if (mediaData.surface_amount) {
      additionalProperties.push({ '@type': 'PropertyValue', name: '면수', value: mediaData.surface_amount })
    }
    if (mediaData.start_at && mediaData.end_at) {
      additionalProperties.push({
        '@type': 'PropertyValue',
        name: '운영 시간',
        value: `${mediaData.start_at} - ${mediaData.end_at}`,
      })
    }

    if (additionalProperties.length > 0) {
      jsonLd.additionalProperty = additionalProperties
    }
  }

  // 가격/옵션 정보 추가
  if (options.length > 0) {
    jsonLd.offers = options.map((option: any) => ({
      '@type': 'Offer',
      price: option.price || 0,
      priceCurrency: 'KRW',
      description: `${option.transmission_second || 0}초 x ${option.transmission_per_day || 0}회/일`,
      availability: 'https://schema.org/InStock',
      url: `${baseUrl}/media-detail/${mediaId}?type=${category}${productType === 'package' ? '&productType=package' : ''}`,
      seller: {
        '@type': 'Organization',
        name: '애드로버AI',
        telephone: '+82-2-1670-0930',
        email: 'contact@helloooh.co.kr',
        url: baseUrl,
      },
    }))
  }

  return jsonLd
}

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
