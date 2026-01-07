import type { MediaCategory } from '@/types/entities'

// 카테고리 한글명 매핑
const categoryNames: Record<string, string> = {
  billboard: '전광판',
  busStop: '버스정류장',
  apartment: '아파트 엘리베이터',
}

/**
 * 매체 상세 페이지용 JSON-LD 구조화 데이터 생성
 * @param mediaData - API에서 받아온 매체 데이터
 * @param mediaId - 매체 ID
 * @param category - 매체 카테고리 (billboard | busStop | apartment)
 * @param productType - 상품 타입 (single | package)
 * @returns JSON-LD 객체 또는 null
 */
export function generateJsonLd(
  mediaData: any,
  mediaId: string,
  category: MediaCategory,
  productType: 'single' | 'package'
) {
  if (!mediaData) return null

  const baseUrl = 'https://adrover.ai'
  const categoryName = categoryNames[category] || '옥외광고'

  // 위치 정보 추출 (버스 패키지는 location이 배열)
  const location = Array.isArray(mediaData.location)
    ? mediaData.location[0] || {}
    : mediaData.location || {}
  // 좌표 정보 추출 (엘리베이터 패키지는 linked_unit_ads에서 추출)
  const coordinates = mediaData.coordinates?.[0]
    || mediaData.linked_unit_ads?.[0]?.coordinates?.[0]
    || {}

  // 지역 서비스 영역 생성
  let areaServed: string[] = []
  if (Array.isArray(mediaData.location) && mediaData.location.length > 0) {
    // 버스 패키지: 모든 지역 수집
    areaServed = mediaData.location.map((loc: any) =>
      [loc.city, loc.district, loc.town].filter(Boolean).join(' ')
    ).filter(Boolean)
  } else {
    const areaServedStr = [location.city, location.district, location.town]
      .filter(Boolean)
      .join(' ')
    areaServed = areaServedStr ? [areaServedStr] : []
  }

  // 이미지 배열
  const images = Array.isArray(mediaData.image_url)
    ? mediaData.image_url
    : mediaData.image_url
      ? [mediaData.image_url]
      : []

  // 옵션/가격 정보 (전광판: media_options, 엘리베이터: option, 버스패키지: options)
  const options = mediaData.media_options || mediaData.option || mediaData.options || []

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
  if (category === 'busStop' && mediaData.bus_stop_items?.length > 0) {
    // 버스 단일 (type A): bus_stop_items에서 옵션 수집
    const allBusOptions = mediaData.bus_stop_items.flatMap((stop: any) =>
      (stop.options || []).map((opt: any) => ({
        ...opt,
        bus_stop_name: stop.bus_stop_name,
        lat: stop.lat,
        lon: stop.lon,
      }))
    )

    if (allBusOptions.length > 0) {
      jsonLd.offers = allBusOptions.map((option: any) => ({
        '@type': 'Offer',
        price: option.price || 0,
        priceCurrency: 'KRW',
        description: `${option.bus_stop_name} - ${option.transmission_second || 0}초 x ${option.transmission_per_day || 0}회/일`,
        availability: 'https://schema.org/InStock',
        areaServed: option.bus_stop_name || '',
        availableAtOrFrom: {
          '@type': 'Place',
          name: option.bus_stop_name || '',
          geo: {
            '@type': 'GeoCoordinates',
            latitude: parseFloat(option.lat),
            longitude: parseFloat(option.lon),
          },
        },
        url: `${baseUrl}/media-detail/${mediaId}?type=${category}`,
        seller: {
          '@type': 'Organization',
          name: '애드로버AI',
          telephone: '+82-2-1670-0930',
          email: 'contact@helloooh.co.kr',
          url: baseUrl,
        },
      }))
    } else if (mediaData.options?.length > 0) {
      // 버스 단일 (type B): options 필드 사용, 첫 번째 정류장 위치 사용
      const firstStop = mediaData.bus_stop_items?.[0]
      jsonLd.offers = mediaData.options.map((option: any) => ({
        '@type': 'Offer',
        price: option.price || 0,
        priceCurrency: 'KRW',
        description: `${option.transmission_second || 0}초 x ${option.transmission_per_day || 0}회/일`,
        availability: 'https://schema.org/InStock',
        areaServed: areaServed.length > 0 ? areaServed : undefined,
        availableAtOrFrom: firstStop ? {
          '@type': 'Place',
          name: firstStop.bus_stop_name || mediaData.name || '',
          geo: {
            '@type': 'GeoCoordinates',
            latitude: parseFloat(firstStop.lat),
            longitude: parseFloat(firstStop.lon),
          },
        } : undefined,
        url: `${baseUrl}/media-detail/${mediaId}?type=${category}`,
        seller: {
          '@type': 'Organization',
          name: '애드로버AI',
          telephone: '+82-2-1670-0930',
          email: 'contact@helloooh.co.kr',
          url: baseUrl,
        },
      }))
    }
  } else if (category === 'busStop' && mediaData.bus_station_info?.length > 0) {
    // 버스 패키지: bus_station_info와 options 사용
    const firstStation = mediaData.bus_station_info[0]
    jsonLd.offers = options.map((option: any) => ({
      '@type': 'Offer',
      price: option.price || 0,
      priceCurrency: 'KRW',
      description: `${option.transmission_second || 0}초 x ${option.transmission_per_day || 0}회/일`,
      availability: 'https://schema.org/InStock',
      areaServed: areaServed.length > 0 ? areaServed : undefined,
      availableAtOrFrom: {
        '@type': 'Place',
        name: firstStation.bus_stop_name || mediaData.name || '',
        geo: {
          '@type': 'GeoCoordinates',
          latitude: firstStation.lat,
          longitude: firstStation.lon,
        },
      },
      url: `${baseUrl}/media-detail/${mediaId}?type=${category}&productType=package`,
      seller: {
        '@type': 'Organization',
        name: '애드로버AI',
        telephone: '+82-2-1670-0930',
        email: 'contact@helloooh.co.kr',
        url: baseUrl,
      },
    }))
  } else if (options.length > 0) {
    // 전광판/아파트: media_options 사용
    jsonLd.offers = options.map((option: any) => ({
      '@type': 'Offer',
      price: option.price || 0,
      priceCurrency: 'KRW',
      description: `${option.transmission_second || 0}초 x ${option.transmission_per_day || 0}회/일`,
      availability: 'https://schema.org/InStock',
      areaServed: areaServed.length > 0 ? areaServed : undefined,
      availableAtOrFrom: coordinates.lat && coordinates.lon ? {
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
      } : undefined,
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
