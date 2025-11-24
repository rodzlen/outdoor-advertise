/**
 * 미디어 관련 유틸리티 함수
 * API 데이터 변환 및 처리
 */

import type { Media } from '@/types/entities'

/**
 * MediaDetailMap 컴포넌트에서 사용하는 데이터 형식
 */
export interface MediaDetailData {
  media_id: number
  name: string
  address: string
  latitude: number
  longitude: number
  media_types: Array<{ name: string }>
  daily_impressions?: number
  price?: number
  period_type?: string
  period_value?: number
  images?: Array<{ image_url: string }>
}

/**
 * Media 타입을 MediaDetailData 타입으로 변환
 * @param media - 변환할 Media 객체
 * @returns MediaDetailData 형식의 객체
 * @example
 * const mediaDetailData = transformMediaToDetailData(media)
 * <MediaDetailMap media={mediaDetailData} />
 */
export function transformMediaToDetailData(media: Media): MediaDetailData {
  const result = {
    media_id: Number(media.id),
    name: media.name,
    address: media.location.address,
    latitude: media.location.lat,
    longitude: media.location.lng,
    media_types: [{ name: media.category }],
    daily_impressions: media.exposureInfo
      ? parseInt(media.exposureInfo.match(/\d+/)?.[0] || '0') * 100
      : undefined,
    price: media.price,
    period_type: media.periodType,
    period_value: media.periodValue,
    images: media.imageUrl ? [{ image_url: media.imageUrl }] : [],
  }
  
  console.log('[transformMediaToDetailData] 변환 결과:', {
    name: media.name,
    price: media.price,
    periodType: media.periodType,
    periodValue: media.periodValue,
    transformed: result
  })
  
  return result
}

/**
 * Media 객체에서 패키지 상품의 추가 위치 정보 추출
 * @param media - Media 객체
 * @returns 추가 위치 배열
 * @example
 * const additionalLocations = extractAdditionalLocations(media)
 * <MediaDetailMap media={mediaDetailData} additionalLocations={additionalLocations} />
 */
export function extractAdditionalLocations(media: Media): Array<{
  id: string
  name: string
  lat: number
  lng: number
}> {
  if (!media.mediaOptions) return []
  
  return media.mediaOptions
    .filter((option): option is import('@/types/entities').PackageMediaOption => 
      // PackageMediaOption인지 확인 (위치 정보가 있는 타입)
      typeof option.location === 'object' && 
      option.location !== null &&
      'lat' in option.location && 
      'lng' in option.location &&
      typeof option.location.lat === 'number' &&
      typeof option.location.lng === 'number' &&
      option.location.lat !== 0 && 
      option.location.lng !== 0
    )
    .map(option => ({
      id: option.id,
      name: option.name,
      lat: option.location.lat,
      lng: option.location.lng,
    }))
}

/**
 * exposureInfo 문자열에서 노출 횟수 추출
 * @param exposureInfo - 노출 정보 문자열 (예: "20초 (1일 100회)")
 * @returns 추출된 노출 횟수 또는 undefined
 * @example
 * extractDailyImpressions("20초 (1일 100회)") // 10000
 * extractDailyImpressions("1일 50회") // 5000
 * extractDailyImpressions(undefined) // undefined
 */
export function extractDailyImpressions(
  exposureInfo: string | undefined
): number | undefined {
  if (!exposureInfo) return undefined

  const match = exposureInfo.match(/\d+/)
  if (!match) return undefined

  const count = parseInt(match[0])
  return count * 100
}
