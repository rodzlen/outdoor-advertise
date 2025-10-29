'use client'

import { useV1MediasBillboardRetrieveQuery } from '@/generated/swagger/MediaBillboardAd/MediaBillboardAd.query'
import { useV1MediasElevatorSingleRetrieveQuery } from '@/generated/swagger/MediaElevatorAd/MediaElevatorAd.query'
import { useV1MediasElevatorPackacgeRetrieveQuery } from '@/generated/swagger/MediaElevatorPackage/MediaElevatorPackage.query'
import { useV1MediasBusSingleRetrieveQuery } from '@/generated/swagger/MediaBusAd/MediaBusAd.query'
import { useV1MediasBusPackageRetrieveQuery } from '@/generated/swagger/MediaBusPackage/MediaBusPackage.query'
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
 * @param category - 매체 카테고리 (billboard, apartment, busStop 등)
 * @param productType - 엘리베이터/버스의 경우 single/package 구분 (optional)
 * @returns API 데이터를 Media 타입으로 변환한 결과, 로딩 상태, 에러
 */
export function useMediaData(
  mediaId: string,
  category: MediaCategory = 'billboard',
  productType?: 'single' | 'package'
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
      enabled: !!mediaId && category === 'apartment' && productType !== 'package',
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
      enabled: !!mediaId && category === 'apartment' && productType === 'package',
    },
  })

  // 버스 단일 상품 API 호출
  const {
    data: busSingleData,
    isLoading: busSingleLoading,
    error: busSingleError,
  } = useV1MediasBusSingleRetrieveQuery({
    variables: { mediaId: Number(mediaId) },
    options: {
      enabled: !!mediaId && category === 'busStop' && productType !== 'package',
    },
  })

  // 버스 패키지 상품 API 호출
  const {
    data: busPackageData,
    isLoading: busPackageLoading,
    error: busPackageError,
  } = useV1MediasBusPackageRetrieveQuery({
    variables: { mediaId: Number(mediaId) },
    options: {
      enabled: !!mediaId && category === 'busStop' && productType === 'package',
    },
  })

  // 엘리베이터 데이터 통합
  const elevatorData = productType === 'package' ? elevatorPackageData : elevatorSingleData
  const elevatorLoading = productType === 'package' ? elevatorPackageLoading : elevatorSingleLoading
  const elevatorError = productType === 'package' ? elevatorPackageError : elevatorSingleError

  // 버스 데이터 통합
  const busData = productType === 'package' ? busPackageData : busSingleData
  const busLoading = productType === 'package' ? busPackageLoading : busSingleLoading
  const busError = productType === 'package' ? busPackageError : busSingleError

  // 로딩 및 에러 상태 통합
  const isLoading = 
    category === 'billboard' ? billboardLoading : 
    category === 'apartment' ? elevatorLoading :
    category === 'busStop' ? busLoading : false
  
  const error = 
    category === 'billboard' ? billboardError : 
    category === 'apartment' ? elevatorError :
    category === 'busStop' ? busError : null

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
        lat: detailData.lat ? Number(detailData.lat) || 0 : 0,
        lng: detailData.lon ? Number(detailData.lon) || 0 : 0,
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
      mediaOptions: productType === 'package' && detailData.linked_unit_ads
        ? detailData.linked_unit_ads.map((unit: any) => ({
            id: String(unit.media_id),
            name: unit.name || '건물',
            location: {
              address: '',
              lat: Number(unit.lat) || 0,
              lng: Number(unit.lon) || 0,
            },
            price: 0, // 패키지는 개별 가격 없음
            priceUnit: 'month' as const,
          }))
        : undefined,
      isBookmarked: detailData.is_bookmarked || false,
    }

    return { media, isLoading, error: error as Error | null }
  }

  // 버스 데이터 변환
  if (category === 'busStop' && busData) {
    const busDetail = busData as any // 타입 캐스팅

    const media: Media = {
      id: String(busDetail.media_id),
      name: busDetail.name,
      category: 'busStop' as const,
      location: {
        address: busDetail.address_description || 
          (busDetail.bus_stop_location 
            ? `${busDetail.bus_stop_location.city || ''} ${busDetail.bus_stop_location.district || ''} ${busDetail.bus_stop_location.town || ''}`.trim()
            : ''),
        lat: typeof busDetail.lat === 'number' ? busDetail.lat : Number(busDetail.lat) || 0,
        lng: typeof busDetail.lon === 'number' ? busDetail.lon : Number(busDetail.lon) || 0,
        city: busDetail.bus_stop_location?.city || undefined,
        district: busDetail.bus_stop_location?.district || undefined,
        dong: busDetail.bus_stop_location?.town || undefined,
      },
      price: busDetail.options?.[0]?.price || 0,
      priceUnit: 'month' as const,
      imageUrl: busDetail.image_url?.find((url: any) => url !== null) || undefined,
      exposureInfo: `1일 ${busDetail.options?.[0]?.transmission_per_day || 0}회`,
      availability: 'available' as const,
      specifications: {
        resolution: busDetail.resolution || undefined,
        device: busDetail.device ? `${busDetail.device}개` : undefined,
        surface: busDetail.surface ? `${busDetail.surface}면` : undefined,
        totalCount: busDetail.total_structure_count ? `전체 ${busDetail.total_structure_count}개` : undefined,
        spec: busDetail.spec || undefined,
      },
      images:
        busDetail.image_url?.filter((url: any): url is string => url !== null && url !== '') ||
        [],
      description: busDetail.description || busDetail.title || '',
      deliveryOptions: (busDetail.options || []).map((opt: any) => ({
        id: String(opt.code || Math.random()), // code 필드 사용, 없으면 임시값
        name: `${opt.transmission_second}초`,
        description: `1일 ${opt.transmission_per_day}회`,
        price: opt.price,
        priceUnit: 'month' as const,
      })),
      mediaOptions: productType === 'package' && busDetail.bus_station_info 
        ? busDetail.bus_station_info.map((station: any) => ({
            id: String(station.station_id || Math.random()),
            name: station.name || '정류장',
            location: {
              address: '',
              lat: Number(station.lat) || 0,
              lng: Number(station.lon) || 0,
            },
            price: 0, // 패키지는 개별 가격 없음
            priceUnit: 'month' as const,
          }))
        : undefined,
      isBookmarked: busDetail.is_bookmarked || false,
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
