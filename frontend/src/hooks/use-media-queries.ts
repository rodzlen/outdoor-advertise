'use client'

import type { MediaCategory } from '@/types/entities'
import {
  useV1MediasBillboardListQuery,
  useV1MediasBillboardRetrieveQuery,
} from '@/generated/swagger/MediaBillboardAd/MediaBillboardAd.query'
import {
  useV1MediasElevatorSingleListQuery,
  useV1MediasElevatorSingleRetrieveQuery,
} from '@/generated/swagger/MediaElevatorAd/MediaElevatorAd.query'
import {
  useV1MediasElevatorPackacgeListQuery,
  useV1MediasElevatorPackacgeRetrieveQuery,
} from '@/generated/swagger/MediaElevatorPackage/MediaElevatorPackage.query'
import {
  useV1MediasBusSingleListQuery,
  useV1MediasBusSingleRetrieveQuery,
} from '@/generated/swagger/MediaBusAd/MediaBusAd.query'
import {
  useV1MediasBusPackageListQuery,
  useV1MediasBusPackageRetrieveQuery,
} from '@/generated/swagger/MediaBusPackage/MediaBusPackage.query'

/**
 * 미디어 타입별로 리스트 쿼리를 관리하는 중앙 훅
 * 새로운 미디어 타입 API가 추가되면 이 파일에서 case를 추가하면 됩니다.
 *
 * @param type - 미디어 타입 ('billboard', 'apartment', 'subway', 'busStop')
 * @param params - API 쿼리 파라미터 (busStop의 경우 productType: 'single' | 'package' 포함)
 * @returns 타입에 맞는 쿼리 훅 결과
 *
 * @example
 * const { data, isLoading } = useMediaListQuery('billboard', { query: { page: 1 } })
 * const { data, isLoading } = useMediaListQuery('busStop', { query: { page: 1 }, productType: 'single' })
 */
export const useMediaListQuery = (type: MediaCategory, params: any) => {
  switch (type) {
    case 'billboard':
      return useV1MediasBillboardListQuery({ variables: params })

    case 'apartment': // elevator API - 단일/패키지 구분
      if (params.productType === 'package') {
        return useV1MediasElevatorPackacgeListQuery({ variables: params })
      }
      return useV1MediasElevatorSingleListQuery({ variables: params })

    case 'subway':
      // TODO: 지하철 API 추가 시 아래 주석 해제하고 임시 코드 제거
      // return useV1MediasSubwayListQuery({ variables: params })
      console.warn('🚧 지하철 API 미구현 - 임시로 전광판 데이터 사용')
      return useV1MediasElevatorSingleListQuery({ variables: params })

    case 'busStop':
      // 단일 상품 / 패키지 상품 분기
      if (params.productType === 'package') {
        return useV1MediasBusPackageListQuery({ variables: params })
      }
      return useV1MediasBusSingleListQuery({ variables: params })

    default:
      console.warn(`⚠️ 알 수 없는 미디어 타입: ${type} - 기본값으로 전광판 사용`)
      return useV1MediasBillboardListQuery({ variables: params })
  }
}

/**
 * 미디어 타입별로 상세 쿼리를 관리하는 중앙 훅
 *
 * @param type - 미디어 타입
 * @param id - 미디어 ID
 * @param isPackage - busStop 타입의 경우 패키지 여부 (optional)
 * @returns 타입에 맞는 상세 쿼리 훅 결과
 *
 * @example
 * const { data, isLoading } = useMediaDetailQuery('billboard', '123')
 * const { data, isLoading } = useMediaDetailQuery('busStop', '456', false) // 단일 상품
 * const { data, isLoading } = useMediaDetailQuery('busStop', '789', true) // 패키지 상품
 */
export const useMediaDetailQuery = (type: MediaCategory, id: string, isPackage?: boolean) => {
  const numericId = Number(id)

  switch (type) {
    case 'billboard':
      return useV1MediasBillboardRetrieveQuery({
        variables: { mediaId: numericId },
        options: { enabled: !!id },
      })

    case 'apartment': // elevator API - 단일/패키지 구분
      if (isPackage) {
        return useV1MediasElevatorPackacgeRetrieveQuery({
          variables: { mediaId: numericId },
          options: { enabled: !!id },
        })
      }
      return useV1MediasElevatorSingleRetrieveQuery({
        variables: { mediaId: numericId },
        options: { enabled: !!id },
      })

    case 'subway':
      // TODO: 지하철 API 추가 시 아래 주석 해제하고 임시 코드 제거
      // return useV1MediasSubwayRetrieveQuery({
      //   variables: { mediaId: numericId },
      //   options: { enabled: !!id }
      // })
      console.warn('🚧 지하철 상세 API 미구현 - 임시로 전광판 데이터 사용')
      return useV1MediasElevatorSingleRetrieveQuery({
        variables: { mediaId: numericId },
        options: { enabled: !!id },
      })

    case 'busStop':
      // 단일 상품 / 패키지 상품 분기
      if (isPackage) {
        return useV1MediasBusPackageRetrieveQuery({
          variables: { mediaId: numericId },
        })
      }
      return useV1MediasBusSingleRetrieveQuery({
        variables: { mediaId: numericId },
      })

    default:
      console.warn(`⚠️ 알 수 없는 미디어 타입: ${type} - 기본값으로 전광판 사용`)
      return useV1MediasElevatorSingleRetrieveQuery({
        variables: { mediaId: numericId },
        options: { enabled: !!id },
      })
  }
}
