'use client'

import { useV1MediasBillboardRetrieveQuery } from '@/generated/swagger/MediaBillboardAd/MediaBillboardAd.query'
import { useV1MediasElevatorSingleRetrieveQuery } from '@/generated/swagger/MediaElevatorAd/MediaElevatorAd.query'
import { useV1MediasElevatorPackageRetrieveQuery } from '@/generated/swagger/MediaElevatorPackage/MediaElevatorPackage.query'
import { useV1MediasBusSingleRetrieveQuery } from '@/generated/swagger/MediaBusAd/MediaBusAd.query'
import { useV1MediasBusPackageRetrieveQuery } from '@/generated/swagger/MediaBusPackage/MediaBusPackage.query'
import type { Media, MediaCategory } from '@/types/entities'
import { getPriceUnit, type PeriodType } from '@/utils/period'

interface UseMediaDataResult {
  media: Media | null
  rawMediaData: any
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
  } = useV1MediasElevatorPackageRetrieveQuery({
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
    category === 'billboard'
      ? billboardLoading
      : category === 'apartment'
        ? elevatorLoading
        : category === 'busStop'
          ? busLoading
          : false

  const error =
    category === 'billboard'
      ? billboardError
      : category === 'apartment'
        ? elevatorError
        : category === 'busStop'
          ? busError
          : null

  // 전광판 데이터 변환
  if (category === 'billboard' && billboardData) {
    const billboard = billboardData.billboardad
    const options = Array.isArray(billboardData.option) ? billboardData.option : []

    const media: Media = {
      id: String(billboard.media_id),
      name: billboard.name,
      category: 'billboard' as const,
      location: {
        address: billboard.coordinates?.[0]?.address || '',
        lat: billboard.coordinates?.[0]?.lat ? Number(billboard.coordinates[0].lat) : 0,
        lng: billboard.coordinates?.[0]?.lon ? Number(billboard.coordinates[0].lon) : 0,
      },
      price: typeof options[0]?.price === 'number' ? options[0].price : 0,
      priceUnit: billboard.period_type
        ? getPriceUnit(billboard.period_type as PeriodType)
        : 'month',
      // 기간 정보 추가
      periodType: billboard.period_type || '개월',
      periodValue: billboard.period_value || 1,
      imageUrl: billboard.image_url?.[0] || undefined,
      imageAlt: billboard.image_alt || undefined,
      exposureInfo: `1일 ${typeof options[0]?.transmission_per_day === 'number' ? options[0].transmission_per_day : 0}회`,
      availability: 'available' as const,
      specifications: {
        width: billboard.width,
        height: billboard.height,
      },
      images: billboard.image_url?.filter((url): url is string => url !== null && url !== '') || [],
      description: billboard.description || undefined,
      deliveryOptions: options.map((opt) => ({
        id: String(opt.option_id),
        name: `${opt.transmission_second}초`,
        description: `1일 ${opt.transmission_per_day}회${opt.description ? `, ${opt.description}` : ''}`,
        price: opt.price,
        priceUnit: billboard.period_type
          ? getPriceUnit(billboard.period_type as PeriodType)
          : 'month',
      })),
      mediaOptions: undefined,
      isBookmarked: billboardData.is_bookmarked,
    }

    return { media, rawMediaData: billboardData, isLoading, error: error as Error | null }
  }

  // 엘리베이터 데이터 변환
  if (category === 'apartment' && elevatorData) {
    const elevatorDetail = elevatorData as any // 타입 캐스팅

    const media: Media = {
      id: String(elevatorDetail.media_id),
      name: elevatorDetail.name,
      category: 'apartment' as const,
      location: {
        address:
          elevatorDetail.coordinates?.[0]?.address ||
          (elevatorDetail.location
            ? `${elevatorDetail.location.city || ''} ${elevatorDetail.location.district || ''} ${elevatorDetail.location.town || ''}`.trim()
            : ''),
        // 아파트 단일 매체는 coordinates 배열의 첫 번째 요소에 위도/경도가 있음
        lat: elevatorDetail.coordinates?.[0]?.lat || 0,
        lng: elevatorDetail.coordinates?.[0]?.lon || 0,
        city: elevatorDetail.location?.city || undefined,
        district: elevatorDetail.location?.district || undefined,
        dong: elevatorDetail.location?.town || undefined,
      },
      price: elevatorDetail.option?.[0]?.price || 0,
      priceUnit: elevatorDetail.period_type
        ? getPriceUnit(elevatorDetail.period_type as PeriodType)
        : 'month',
      // 기간 정보 추가
      periodType: elevatorDetail.period_type || '개월',
      periodValue: elevatorDetail.period_value || 1,
      imageUrl: elevatorDetail.image_url?.find((url: any) => url !== null) || undefined,
      imageAlt: elevatorDetail.image_alt || undefined,
      exposureInfo: `1일 ${elevatorDetail.option?.[0]?.transmission_per_day || 0}회`,
      availability: 'available' as const,
      specifications: {
        resolution:
          elevatorDetail.resolution_width && elevatorDetail.resolution_height
            ? `${elevatorDetail.resolution_width} x ${elevatorDetail.resolution_height}`
            : undefined,
        // 아파트 관련 상세 정보들
        ...((elevatorDetail.complex_name ||
          elevatorDetail.brand ||
          elevatorDetail.building_type) && {
          format: [
            elevatorDetail.complex_name && `단지: ${elevatorDetail.complex_name}`,
            elevatorDetail.brand && `브랜드: ${elevatorDetail.brand}`,
            elevatorDetail.building_type && `건물유형: ${elevatorDetail.building_type}`,
            elevatorDetail.occupancy_year && `입주년도: ${elevatorDetail.occupancy_year}년`,
            elevatorDetail.households && `세대수: ${elevatorDetail.households}세대`,
            elevatorDetail.ev_internal_monitor && `모니터: ${elevatorDetail.ev_internal_monitor}대`,
            elevatorDetail.total_structure && `전체기수: ${elevatorDetail.total_structure}기`,
            elevatorDetail.spec && `사양: ${elevatorDetail.spec}인치`,
          ]
            .filter(Boolean)
            .join(', '),
        }),
      },
      images:
        elevatorDetail.image_url?.filter((url: any): url is string => url !== null && url !== '') ||
        [],
      description: elevatorDetail.description || '',
      deliveryOptions: (elevatorDetail.option || []).map((opt: any) => ({
        id: String(opt.option_id),
        name: `${opt.transmission_second}초`,
        description: `1일 ${opt.transmission_per_day}회${opt.description ? `, ${opt.description}` : ''}`,
        price: opt.price,
        priceUnit: elevatorDetail.period_type
          ? getPriceUnit(elevatorDetail.period_type as PeriodType)
          : 'month',
      })),
      mediaOptions:
        productType === 'package' && elevatorDetail.linked_unit_ads
          ? elevatorDetail.linked_unit_ads.map((unit: any) => ({
              id: String(unit.media_id),
              name: unit.name || '건물',
              location: {
                address: unit.coordinates?.[0]?.address || '',
                lat: unit.coordinates?.[0]?.lat || 0,
                lng: unit.coordinates?.[0]?.lon || 0,
              },
              price: 0, // 패키지는 개별 가격 없음
              priceUnit: elevatorDetail.period_type
                ? getPriceUnit(elevatorDetail.period_type as PeriodType)
                : 'month',
            }))
          : undefined,
      isBookmarked: elevatorDetail.is_bookmarked || false,
    }

    return { media, rawMediaData: elevatorData, isLoading, error: error as Error | null }
  }

  // 버스 데이터 변환
  if (category === 'busStop' && busData) {
    const busDetail = busData as any // 타입 캐스팅

    // type A(디지털쉘터) vs type B(스마트쉘터) 구분
    const isTypeB = busDetail.option_type === 'type B'

    // 위치 정보 추출 (bus_stop_items에서 첫 번째 정류장 기준)
    const firstBusStop = busDetail.bus_stop_items?.[0]
    const lat = firstBusStop?.lat || firstBusStop?.lon || 0
    const lng = firstBusStop?.lon || firstBusStop?.lng || 0

    const media: Media = {
      id: String(busDetail.media_id),
      name: busDetail.name,
      category: 'busStop' as const,
      location: {
        address:
          busDetail.address_description ||
          (busDetail.bus_stop_location
            ? `${busDetail.bus_stop_location.city || ''} ${busDetail.bus_stop_location.district || ''} ${busDetail.bus_stop_location.town || ''}`.trim()
            : ''),
        lat,
        lng,
        city: busDetail.bus_stop_location?.city || undefined,
        district: busDetail.bus_stop_location?.district || undefined,
        dong: busDetail.bus_stop_location?.town || undefined,
      },
      // 가격: type B는 options[0].price, type A는 bus_stop_items[0].options[0].price
      price: isTypeB
        ? busDetail.options?.[0]?.price || 0
        : busDetail.bus_stop_items?.[0]?.options?.[0]?.price || 0,
      priceUnit: busDetail.period_type
        ? getPriceUnit(busDetail.period_type as PeriodType)
        : 'month',
      // 기간 정보 추가
      periodType: busDetail.period_type || '개월',
      periodValue: busDetail.period_value || 1,
      imageUrl: busDetail.image_url?.find((url: any) => url !== null) || undefined,
      imageAlt: busDetail.image_alt || undefined,
      // 노출 정보
      exposureInfo: isTypeB
        ? `1일 ${busDetail.options?.[0]?.transmission_per_day || 0}회`
        : `1일 ${busDetail.bus_stop_items?.[0]?.options?.[0]?.transmission_per_day || 0}회`,
      availability: 'available' as const,
      specifications: {
        resolution: busDetail.resolution || undefined,
        device: busDetail.device ? `${busDetail.device}개` : undefined,
        surface: busDetail.surface ? `${busDetail.surface}면` : undefined,
        totalCount: busDetail.total_structure_count
          ? `전체 ${busDetail.total_structure_count}개`
          : undefined,
        spec: busDetail.spec || undefined,
      },
      images:
        busDetail.image_url?.filter((url: any): url is string => url !== null && url !== '') || [],
      description: busDetail.description || '',
      // deliveryOptions: 디지털쉘터 패키지는 루트 options 사용, 스마트쉘터는 루트 options, 디지털쉘터 단일은 정류장별 옵션
      deliveryOptions: (() => {
        // 루트에 options가 있는 경우 (디지털쉘터 패키지 포함)
        if (busDetail.options && busDetail.options.length > 0) {
          return busDetail.options.map((opt: any) => ({
            id: String(opt.option_id || Math.random()),
            name: `${opt.transmission_second}초`,
            description: `1일 ${opt.transmission_per_day}회`,
            price: opt.price,
            priceUnit: busDetail.period_type
              ? getPriceUnit(busDetail.period_type as PeriodType)
              : 'month',
          }))
        }
        // 정류장별 옵션이 있는 경우 (디지털쉘터 단일)
        else if (busDetail.bus_stop_items && busDetail.bus_stop_items.length > 0) {
          return busDetail.bus_stop_items.flatMap((item: any) =>
            (item.options || []).map((opt: any) => ({
              id: String(opt.option_id || Math.random()),
              name: `${opt.transmission_second}초`,
              description: `1일 ${opt.transmission_per_day}회`,
              price: opt.price,
              priceUnit: busDetail.period_type
                ? getPriceUnit(busDetail.period_type as PeriodType)
                : 'month',
            }))
          )
        }
        return []
      })(),
      mediaOptions:
        productType === 'package' && busDetail.bus_station_info
          ? busDetail.bus_station_info.map((station: any) => ({
              id: String(station.bus_stop_code || Math.random()),
              name: station.bus_stop_name || '정류장',
              location: {
                address: '',
                lat: station.lat || 0,
                lng: station.lon || 0,
              },
              price: 0, // 패키지는 개별 가격 없음
              priceUnit: busDetail.period_type
                ? getPriceUnit(busDetail.period_type as PeriodType)
                : 'month',
            }))
          : undefined,
      isBookmarked: busDetail.is_bookmarked || false,
      // 원본 데이터 추가 (UI에서 옵션 타입에 따라 다르게 처리)
      options: isTypeB ? busDetail.options || [] : busDetail.bus_stop_items || [],
      optionType: busDetail.option_type, // 옵션 타입 추가 (type A / type B)
    }

    return { media, rawMediaData: busData, isLoading, error: error as Error | null }
  }

  // 데이터가 없는 경우
  return {
    media: null,
    rawMediaData: null,
    isLoading,
    error: error as Error | null,
  }
}
