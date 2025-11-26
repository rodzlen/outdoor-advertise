'use client'

import type { MediaCategory } from '@/types/entities'
import {
  useV1MediasBillboardListQuery,
  useV1MediasBillboardRetrieveQuery,
} from '@/generated/swagger/MediaBillboardAd/MediaBillboardAd.query'
import {
  useV1MediasElevatorListQuery,
} from '@/generated/swagger/MediaElevator/MediaElevator.query'
import {
  useV1MediasBusListQuery,
} from '@/generated/swagger/MediaBus/MediaBus.query'
import {
  useV1MediasElevatorSingleRetrieveQuery,
} from '@/generated/swagger/MediaElevatorAd/MediaElevatorAd.query'
import {
  useV1MediasElevatorPackageRetrieveQuery,
} from '@/generated/swagger/MediaElevatorPackage/MediaElevatorPackage.query'
import {
  useV1MediasBusSingleRetrieveQuery,
} from '@/generated/swagger/MediaBusAd/MediaBusAd.query'
import {
  useV1MediasBusPackageRetrieveQuery,
} from '@/generated/swagger/MediaBusPackage/MediaBusPackage.query'

/**
 * 미디어 타입별로 리스트 쿼리를 관리하는 중앙 훅
 * 새로운 미디어 타입 API가 추가되면 이 파일에서 case를 추가하면 됩니다.
 *
 * @param type - 미디어 타입 ('billboard', 'apartment', 'busStop')
 * @param params - API 쿼리 파라미터
 * @returns 타입에 맞는 쿼리 훅 결과
 *
 * @example
 * const { data, isLoading } = useMediaListQuery('billboard', { query: { page: 1 } })
 * const { data, isLoading } = useMediaListQuery('busStop', { query: { page: 1 } })
 */
export const useMediaListQuery = (type: MediaCategory, params: any) => {
  // 공통 옵션 설정 - 캐싱 최적화
  const queryOptions = {
    staleTime: 5 * 60 * 1000, // 5분간 fresh 상태 유지
    cacheTime: 30 * 60 * 1000, // 30분간 캐시 유지
  }

  switch (type) {
    case 'billboard':
      return useV1MediasBillboardListQuery({ 
        variables: params,
        options: queryOptions
      })

    case 'apartment': // elevator 통합 API
      return useV1MediasElevatorListQuery({ 
        variables: params,
        options: queryOptions
      })

    case 'busStop': // bus 통합 API
      return useV1MediasBusListQuery({ 
        variables: params,
        options: queryOptions
      })

    default:
      console.warn(`⚠️ 알 수 없는 미디어 타입: ${type} - 기본값으로 전광판 사용`)
      return useV1MediasBillboardListQuery({ 
        variables: params,
        options: queryOptions
      })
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
  switch (type) {
    case 'billboard':
      return useV1MediasBillboardRetrieveQuery({
        variables: { mediaId: Number(id) },
        options: { enabled: !!id },
      })

    case 'apartment': // elevator API - 단일/패키지 구분
      if (isPackage) {
        return useV1MediasElevatorPackageRetrieveQuery({
          variables: { mediaId: Number(id) },
          options: { enabled: !!id },
        })
      }
      return useV1MediasElevatorSingleRetrieveQuery({
        variables: { mediaId: Number(id) },
        options: { enabled: !!id },
      })


    case 'busStop':
      // 단일 상품 / 패키지 상품 분기
      if (isPackage) {
        return useV1MediasBusPackageRetrieveQuery({
          variables: { mediaId: Number(id) },
        })
      }
      return useV1MediasBusSingleRetrieveQuery({
        variables: { mediaId: Number(id) },
      })

    default:
      console.warn(`⚠️ 알 수 없는 미디어 타입: ${type} - 기본값으로 전광판 사용`)
      return useV1MediasElevatorSingleRetrieveQuery({
        variables: { mediaId: Number(id) },
        options: { enabled: !!id },
      })
  }
}
