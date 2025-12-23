'use client'

import { useMemo } from 'react'
import type { MediaCategory } from '@/types/entities'
import { useMediaListQuery } from './use-media-queries'
import { normalizers, normalizeToMapFormat } from '@/utils/media-normalizers'

/**
 * 통합 미디어 리스트 훅
 * 타입별로 적절한 API를 호출하고 데이터를 정규화합니다.
 *
 * @param type - 미디어 타입
 * @param queryParams - API 쿼리 파라미터 (busStop의 경우 productType 포함)
 * @returns 정규화된 미디어 리스트 데이터
 */
export const useMediaList = (type: MediaCategory, queryParams: any) => {
  // 타입별 적절한 쿼리 사용 (busStop의 경우 productType 전달)
  const queryResult = useMediaListQuery(type, queryParams)

  // 데이터 정규화
  const normalizedData = useMemo(() => {
    // 엘리베이터 API는 직접 배열을 반환하고, 다른 API는 { results: [] } 형태를 반환
    const dataArray = Array.isArray(queryResult.data)
      ? queryResult.data
      : queryResult.data?.results || []

    if (!dataArray || dataArray.length === 0) {
      return []
    }

    const normalizer = normalizers[type] || normalizers.billboard
    return dataArray.map(normalizer)
  }, [queryResult.data, type])

  // 맵 데이터 형식으로 변환 (여러 좌표 지원)
  const mapData = useMemo(() => {
    const dataArray = Array.isArray(queryResult.data)
      ? queryResult.data
      : queryResult.data?.results || []

    if (!dataArray || dataArray.length === 0) return []

    return normalizedData.flatMap((media, index) => {
      const mapFormatResults = normalizeToMapFormat(media)
      // normalizeToMapFormat이 이제 배열을 반환하므로 각 항목에 추가 정보 병합
      return mapFormatResults.map((mapItem: any) => ({
        ...mapItem,
        price: media.price,
        images: media.imageUrl ? [{ image_url: media.imageUrl }] : [],
        isPackage: media.isPackage,
        // 원본 API 응답에서 period_type, period_value와 min_option 정보 추가
        period_type: dataArray[index]?.period_type,
        period_value: dataArray[index]?.period_value,
        min_option: dataArray[index]?.min_option,
      }))
    })
  }, [normalizedData, queryResult.data])

  return {
    ...queryResult,
    data: normalizedData,
    mapData,
    pagination: {
      totalCount: Array.isArray(queryResult.data)
        ? queryResult.data.length
        : queryResult.data?.count || 0,
      hasNextPage: Array.isArray(queryResult.data) ? false : !!queryResult.data?.next,
      hasPreviousPage: Array.isArray(queryResult.data) ? false : !!queryResult.data?.previous,
    },
  }
}
