'use client'

import { useV1MediasBillboardRetrieveQuery } from '@/generated/swagger/MediaBillboardAd/MediaBillboardAd.query'
import { useV1MediasElevatorSingleRetrieveQuery } from '@/generated/swagger/MediaElevatorAd/MediaElevatorAd.query'
import { useV1MediasElevatorPackacgeRetrieveQuery } from '@/generated/swagger/MediaElevatorPackage/MediaElevatorPackage.query'
import type { Media, MediaCategory } from '@/types/entities'

interface UseMediaDataResult {
  media: Media | null
  isLoading: boolean
  error: Error | null
}

/**
 * 매체 상세 데이터를 가져오고 Media 타입으로 변환하는 훅
 * 카테고리에 따라 적절한 API를 호출합니다.
 *
 * @param mediaId - 매체 ID
 * @param category - 매체 카테고리 (billboard, apartment 등)
 * @param isPackage - 엘리베이터/버스의 경우 패키지 여부 (optional)
 * @returns API 데이터를 Media 타입으로 변환한 결과, 로딩 상태, 에러
 */
export function useMediaData(
  mediaId: string,
  category: MediaCategory = 'billboard',
  isPackage?: boolean
): UseMediaDataResult {
  // 전광판 API 호출
  const {
    data: billboardData,
    isLoading: billboardLoading,
    error: billboardError,
  } = useV1MediasBillboardRetrieveQuery({
    variables: { mediaId: Number(mediaId) },
    options: {
      enabled: !!mediaId && category === 'billboard',
    },
  })

  // 엘리베이터 단일 상품 API 호출
  const {
    data: elevatorSingleData,
    isLoading: elevatorSingleLoading,
    error: elevatorSingleError,
  } = useV1MediasElevatorSingleRetrieveQuery({
    variables: { mediaId: Number(mediaId) },
    options: {
      enabled: !!mediaId && category === 'apartment' && !isPackage,
    },
  })

  // 엘리베이터 패키지 상품 API 호출
  const {
    data: elevatorPackageData,
    isLoading: elevatorPackageLoading,
    error: elevatorPackageError,
  } = useV1MediasElevatorPackacgeRetrieveQuery({
    variables: { mediaId: Number(mediaId) },
    options: {
      enabled: !!mediaId && category === 'apartment' && isPackage === true,
    },
  })

  // 엘리베이터 데이터 통합
  const elevatorData = isPackage ? elevatorPackageData : elevatorSingleData
  const elevatorLoading = isPackage ? elevatorPackageLoading : elevatorSingleLoading
  const elevatorError = isPackage ? elevatorPackageError : elevatorSingleError

  // 로딩 및 에러 상태 통합
  const isLoading = category === 'billboard' ? billboardLoading : elevatorLoading
  const error = category === 'billboard' ? billboardError : elevatorError

  // 전광판 데이터 변환
  if (category === 'billboard' && billboardData) {
    const billboard = billboardData.billboardad
    const options = Array.isArray(billboardData.option) ? billboardData.option : []

    const media: Media = {
      id: String(billboard.media_id),
      name: billboard.name,
      category: 'billboard' as const,
      location: {
        address: billboard.address ?? '',
        lat: billboard.lat ? Number(billboard.lat) : 0, // string을 number로 변환
        lng: billboard.lon ? Number(billboard.lon) : 0, // string을 number로 변환
      },
      price: typeof options[0]?.price === 'number' ? options[0].price : 0,
      priceUnit: 'month' as const,
      imageUrl: billboard.image_url?.[0] || undefined,
      exposureInfo: `1일 ${typeof options[0]?.transmission_per_day === 'number' ? options[0].transmission_per_day : 0}회`,
      availability: 'available' as const,
      specifications: {
        width: billboard.width,
        height: billboard.height,
      },
      images: billboard.image_url?.filter((url): url is string => url !== null && url !== '') || [],
      description: billboard.description,
      deliveryOptions: options.map((opt) => ({
        id: String(opt.option_id),
        name: `${opt.transmission_second}초`,
        description: `1일 ${opt.transmission_per_day}회`,
        price: opt.price,
        priceUnit: 'month' as const,
      })),
      mediaOptions: undefined,
      isBookmarked: billboardData.is_bookmarked,
    }

    return { media, isLoading, error: error as Error | null }
  }

  // 엘리베이터 데이터 변환
  if (category === 'apartment' && elevatorData) {
    // 실제 백엔드 응답 구조: elevatorData는 { media_id, name, title, location, detail_data, option, is_bookmarked, is_package }
    // detail_data에 실제 엘리베이터 상세 정보가 들어있음
    const detailData = elevatorData as any // Swagger 타입이 잘못되어 임시로 any 사용
    const elevatorDetail = detailData.detail_data || {}

    const media: Media = {
      id: String(detailData.media_id),
      name: detailData.name,
      category: 'apartment' as const,
      location: {
        address: detailData.location?.city
          ? `${detailData.location.city} ${detailData.location.district || ''} ${detailData.location.town || ''}`.trim()
          : elevatorDetail.address || '',
        lat: elevatorDetail.lat || 0,
        lng: elevatorDetail.lon || 0,
        city: detailData.location?.city || undefined,
        district: detailData.location?.district || undefined,
        dong: detailData.location?.town || undefined,
      },
      price: detailData.option?.[0]?.price || 0,
      priceUnit: 'month' as const,
      imageUrl: elevatorDetail.image_url?.[0] || undefined,
      exposureInfo: `1일 ${detailData.option?.[0]?.transmission_per_day || 0}회`,
      availability: 'available' as const,
      specifications: {
        resolution:
          elevatorDetail.resolution_width && elevatorDetail.resolution_height
            ? `${elevatorDetail.resolution_width}x${elevatorDetail.resolution_height}`
            : undefined,
      },
      images:
        elevatorDetail.image_url?.filter((url: any): url is string => url !== null && url !== '') ||
        [],
      description: elevatorDetail.description || detailData.title || '',
      deliveryOptions: (detailData.option || []).map((opt: any) => ({
        id: String(opt.option_id),
        name: `${opt.transmission_second}초`,
        description: `1일 ${opt.transmission_per_day}회`,
        price: opt.price,
        priceUnit: 'month' as const,
      })),
      mediaOptions: undefined,
      isBookmarked: detailData.is_bookmarked || false,
    }

    return { media, isLoading, error: error as Error | null }
  }

  // 데이터가 없는 경우
  return {
    media: null,
    isLoading,
    error: error as Error | null,
  }
}
