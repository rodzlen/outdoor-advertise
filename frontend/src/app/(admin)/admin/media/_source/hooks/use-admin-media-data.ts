'use client'

import { useV1AdminsBillboardsRetrieveQuery } from '@/generated/swagger/AdminsBillboard/AdminsBillboard.query'
import { useV1AdminsBusSinglesRetrieveQuery } from '@/generated/swagger/AdminsBusSingle/AdminsBusSingle.query'
import { useV1AdminsBusPackagesRetrieveQuery } from '@/generated/swagger/AdminsBusPackage/AdminsBusPackage.query'
import { useV1AdminsElevatorsRetrieveQuery } from '@/generated/swagger/AdminsElevator/AdminsElevator.query'
import { useV1AdminsElevatorPackagesRetrieveQuery } from '@/generated/swagger/AdminsElevatorPackage/AdminsElevatorPackage.query'
import { useV1AdminsMediasListQuery } from '@/generated/swagger/AdminsMedia/AdminsMedia.query'

type MediaCategory = 'billboard' | 'bus' | 'bus_pkg' | 'elevator' | 'elevator_pkg'

interface UseAdminMediaDataProps {
  mediaId: string
  mediaCategory?: MediaCategory
  enabled?: boolean
}

/**
 * Admin 매체 상세 정보를 가져오는 통합 훅
 * media_category 값에 따라 적절한 API를 호출합니다
 */
export function useAdminMediaData({ mediaId, mediaCategory, enabled = true }: UseAdminMediaDataProps) {
  const numericMediaId = parseInt(mediaId)
  
  // 전광판
  const billboardQuery = useV1AdminsBillboardsRetrieveQuery({
    variables: { mediaId: numericMediaId },
    options: {
      enabled: enabled && mediaCategory === 'billboard',
      retry: 1,
    },
  })

  // 버스 단일
  const busSingleQuery = useV1AdminsBusSinglesRetrieveQuery({
    variables: { mediaId: numericMediaId },
    options: {
      enabled: enabled && mediaCategory === 'bus',
      retry: 1,
    },
  })

  // 버스 패키지
  const busPackageQuery = useV1AdminsBusPackagesRetrieveQuery({
    variables: { mediaId: numericMediaId },
    options: {
      enabled: enabled && mediaCategory === 'bus_pkg',
      retry: 1,
    },
  })

  // 엘리베이터 단일
  const elevatorSingleQuery = useV1AdminsElevatorsRetrieveQuery({
    variables: { mediaId: numericMediaId },
    options: {
      enabled: enabled && mediaCategory === 'elevator',
      retry: 1,
    },
  })

  // 엘리베이터 패키지
  const elevatorPackageQuery = useV1AdminsElevatorPackagesRetrieveQuery({
    variables: { mediaId: numericMediaId },
    options: {
      enabled: enabled && mediaCategory === 'elevator_pkg',
      retry: 1,
    },
  })

  // 현재 활성화된 쿼리 선택
  const currentQuery = (() => {
    switch (mediaCategory) {
      case 'billboard':
        return billboardQuery
      case 'bus':
        return busSingleQuery
      case 'bus_pkg':
        return busPackageQuery
      case 'elevator':
        return elevatorSingleQuery
      case 'elevator_pkg':
        return elevatorPackageQuery
      default:
        return billboardQuery
    }
  })()

  return {
    data: currentQuery.data,
    isLoading: currentQuery.isLoading,
    error: currentQuery.error,
    refetch: currentQuery.refetch,
  }
}