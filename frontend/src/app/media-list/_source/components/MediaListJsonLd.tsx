import Script from 'next/script'

interface MediaListJsonLdProps {
  mediaType: string
  totalCount?: number
  items?: Array<{
    id: string
    name: string
    price: number
    location?: string
    imageUrl?: string
  }>
}

export function MediaListJsonLd({ mediaType, totalCount = 0, items = [] }: MediaListJsonLdProps) {
  const mediaTypeNames: Record<string, string> = {
    billboard: '전광판',
    busStop: '버스정류장',
    apartment: '아파트 엘리베이터',
    all: '전체'
  }
  
  const mediaTypeName = mediaTypeNames[mediaType] || '전광판'
  
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `${mediaTypeName} 광고 매체 리스트`,
    description: `Adrover 플랫폼의 ${mediaTypeName} 광고 매체 목록`,
    numberOfItems: totalCount,
    itemListElement: items.slice(0, 10).map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'Product',
        name: item.name,
        description: `${item.location || ''} 위치의 ${mediaTypeName} 광고 매체`,
        offers: {
          '@type': 'Offer',
          price: item.price.toString(),
          priceCurrency: 'KRW',
          availability: 'https://schema.org/InStock'
        },
        ...(item.imageUrl && {
          image: item.imageUrl
        })
      }
    }))
  }
  
  return (
    <Script
      id="media-list-jsonld"
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(jsonLd)
      }}
    />
  )
}