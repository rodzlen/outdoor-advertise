'use client'

import type { MediaCategory } from '@/types/entities'
import { useV1MediasBillboardListQuery, useV1MediasBillboardRetrieveQuery } from '@/generated/swagger/MediaBillboardAd/MediaBillboardAd.query'
import { useV1MediasElevatorListQuery, useV1MediasElevatorRetrieveQuery } from '@/generated/swagger/MediaElevatorAd/MediaElevatorAd.query'

/**
 * 미디어 타입별로 리스트 쿼리를 관리하는 중앙 훅
 * 새로운 미디어 타입 API가 추가되면 이 파일에서 case를 추가하면 됩니다.
 * 
 * @param type - 미디어 타입 ('billboard', 'apartment', 'subway', 'busStop')
 * @param params - API 쿼리 파라미터
 * @returns 타입에 맞는 쿼리 훅 결과
 * 
 * @example
 * const { data, isLoading } = useMediaListQuery('billboard', { query: { page: 1 } })
 * const { data, isLoading } = useMediaListQuery('apartment', { query: { page: 1 } })
 */
export const useMediaListQuery = (type: MediaCategory, params: any) => {
  switch (type) {
    case 'billboard':
      return useV1MediasBillboardListQuery({ variables: params })
    
    case 'apartment': // elevator API 사용
      return useV1MediasElevatorListQuery({ variables: params })
    
    case 'subway':
      // TODO: 지하철 API 추가 시 아래 주석 해제하고 임시 코드 제거
      // return useV1MediasSubwayListQuery({ variables: params })
      console.warn('🚧 지하철 API 미구현 - 임시로 전광판 데이터 사용')
      return useV1MediasBillboardListQuery({ variables: params })
    
    case 'busStop':
      // TODO: 버스정류장 API 추가 시 아래 주석 해제하고 임시 코드 제거
      // return useV1MediasBusStopListQuery({ variables: params })
      console.warn('🚧 버스정류장 API 미구현 - 임시로 전광판 데이터 사용')
      return useV1MediasBillboardListQuery({ variables: params })
    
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
 * @returns 타입에 맞는 상세 쿼리 훅 결과
 * 
 * @example
 * const { data, isLoading } = useMediaDetailQuery('billboard', '123')
 * const { data, isLoading } = useMediaDetailQuery('apartment', '456')
 */
export const useMediaDetailQuery = (type: MediaCategory, id: string) => {
  const numericId = Number(id)
  
  switch (type) {
    case 'billboard':
      return useV1MediasBillboardRetrieveQuery({ 
        variables: { id: numericId },
        options: { enabled: !!id }
      })
    
    case 'apartment': // elevator API 사용
      return useV1MediasElevatorRetrieveQuery({ 
        variables: { id: numericId },
        options: { enabled: !!id }
      })
    
    case 'subway':
      // TODO: 지하철 API 추가 시 아래 주석 해제하고 임시 코드 제거
      // return useV1MediasSubwayRetrieveQuery({ 
      //   variables: { id: numericId },
      //   options: { enabled: !!id }
      // })
      console.warn('🚧 지하철 상세 API 미구현 - 임시로 전광판 데이터 사용')
      return useV1MediasBillboardRetrieveQuery({ 
        variables: { id: numericId },
        options: { enabled: !!id }
      })
    
    case 'busStop':
      // TODO: 버스정류장 API 추가 시 아래 주석 해제하고 임시 코드 제거
      // return useV1MediasBusStopRetrieveQuery({ 
      //   variables: { id: numericId },
      //   options: { enabled: !!id }
      // })
      console.warn('🚧 버스정류장 상세 API 미구현 - 임시로 전광판 데이터 사용')
      return useV1MediasBillboardRetrieveQuery({ 
        variables: { id: numericId },
        options: { enabled: !!id }
      })
    
    default:
      console.warn(`⚠️ 알 수 없는 미디어 타입: ${type} - 기본값으로 전광판 사용`)
      return useV1MediasBillboardRetrieveQuery({ 
        variables: { id: numericId },
        options: { enabled: !!id }
      })
  }
}