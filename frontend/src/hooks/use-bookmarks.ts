'use client'

import { useCallback } from 'react'
import type { Media } from '@/types/entities'
import { useV1MediasBookmarkCreateMutation } from '@/generated/swagger/MediaBookmark/MediaBookmark.query'
import { useQueryClient } from '@tanstack/react-query'
import { useNotification } from '@/app/(admin)/admin/_components/notification'
import { QUERY_KEY_MEDIA_BILLBOARD_AD_API } from '@/generated/swagger/MediaBillboardAd/MediaBillboardAd.query'
import { QUERY_KEY_MEDIA_ELEVATOR_API } from '@/generated/swagger/MediaElevator/MediaElevator.query'
import { QUERY_KEY_MEDIA_BUS_API } from '@/generated/swagger/MediaBus/MediaBus.query'
import { QUERY_KEY_MEDIA_BOOKMARK_API } from '@/generated/swagger/MediaBookmark/MediaBookmark.query'
import type {
  PaginatedBillBoardListListType,
  PaginatedElevatorListListType,
  PaginatedBusUnifiedListListType,
} from '@/generated/swagger/@types/data-contracts'

interface BookmarkContext {
  previousDataList: Array<{
    queryKey: any
    data:
      | PaginatedBillBoardListListType
      | PaginatedElevatorListListType
      | PaginatedBusUnifiedListListType
  }>
}

export function useBookmarks() {
  const queryClient = useQueryClient()
  const { addNotification } = useNotification()

  const bookmarkMutation = useV1MediasBookmarkCreateMutation({
    options: {
      // 🚀 Optimistic Update: 클릭 즉시 UI 반영
      onMutate: async (variables) => {
        const mediaId = variables.mediaId

        // 1. 현재 진행 중인 쿼리 취소 (race condition 방지)
        await queryClient.cancelQueries({
          queryKey: QUERY_KEY_MEDIA_BILLBOARD_AD_API.V_1_MEDIAS_BILLBOARD_LIST(),
        })
        await queryClient.cancelQueries({
          queryKey: QUERY_KEY_MEDIA_BILLBOARD_AD_API.V_1_MEDIAS_BILLBOARD_RETRIEVE(),
        })
        // 엘리베이터 통합 쿼리 취소
        await queryClient.cancelQueries({
          queryKey: QUERY_KEY_MEDIA_ELEVATOR_API.V_1_MEDIAS_ELEVATOR_LIST(),
        })
        // 버스 통합 쿼리 취소
        await queryClient.cancelQueries({
          queryKey: QUERY_KEY_MEDIA_BUS_API.V_1_MEDIAS_BUS_LIST(),
        })

        // 2. 모든 페이지의 캐시 데이터를 찾아서 업데이트
        const queryCache = queryClient.getQueryCache()

        // 전광판 리스트 쿼리 찾기
        const billboardQueries = queryCache.findAll({
          queryKey: QUERY_KEY_MEDIA_BILLBOARD_AD_API.V_1_MEDIAS_BILLBOARD_LIST(),
        })

        // 엘리베이터 통합 리스트 쿼리 찾기
        const elevatorQueries = queryCache.findAll({
          queryKey: QUERY_KEY_MEDIA_ELEVATOR_API.V_1_MEDIAS_ELEVATOR_LIST(),
        })

        // 버스 통합 리스트 쿼리 찾기
        const busQueries = queryCache.findAll({
          queryKey: QUERY_KEY_MEDIA_BUS_API.V_1_MEDIAS_BUS_LIST(),
        })

        const previousDataList: Array<{
          queryKey: any
          data:
            | PaginatedBillBoardListListType
            | PaginatedElevatorListListType
            | PaginatedBusUnifiedListListType
        }> = []

        // 3. 전광판 리스트에서 해당 미디어 아이템 찾아서 업데이트
        billboardQueries.forEach((query) => {
          const queryKey = query.queryKey
          const data = queryClient.getQueryData<PaginatedBillBoardListListType>(queryKey)

          if (data) {
            // 백업 저장
            previousDataList.push({ queryKey, data })

            // 해당 미디어가 있는지 확인하고 업데이트
            const hasMedia = data.results.some((item) => item.media_id === mediaId)
            if (hasMedia) {
              queryClient.setQueryData<PaginatedBillBoardListListType>(queryKey, (oldData) => {
                if (!oldData) return oldData

                return {
                  ...oldData,
                  results: oldData.results.map((item) => {
                    if (item.media_id === mediaId) {
                      return {
                        ...item,
                        is_bookmarked: !item.is_bookmarked,
                      }
                    }
                    return item
                  }),
                }
              })
            }
          }
        })

        // 4. 엘리베이터 통합 리스트에서 해당 미디어 아이템 찾아서 업데이트
        elevatorQueries.forEach((query) => {
          const queryKey = query.queryKey
          const data = queryClient.getQueryData<PaginatedElevatorListListType>(queryKey)

          if (data) {
            // 백업 저장
            previousDataList.push({ queryKey, data })

            // 해당 미디어가 있는지 확인하고 업데이트
            const hasMedia = data.results.some((item) => item.media_id === mediaId)
            if (hasMedia) {
              queryClient.setQueryData<PaginatedElevatorListListType>(queryKey, (oldData) => {
                if (!oldData) return oldData

                return {
                  ...oldData,
                  results: oldData.results.map((item) => {
                    if (item.media_id === mediaId) {
                      return {
                        ...item,
                        is_bookmarked: !item.is_bookmarked,
                      }
                    }
                    return item
                  }),
                }
              })
            }
          }
        })

        // 5. 버스 통합 리스트에서 해당 미디어 아이템 찾아서 업데이트
        busQueries.forEach((query) => {
          const queryKey = query.queryKey
          const data = queryClient.getQueryData<PaginatedBusUnifiedListListType>(queryKey)

          if (data) {
            // 백업 저장
            previousDataList.push({ queryKey, data })

            // 해당 미디어가 있는지 확인하고 업데이트
            const hasMedia = data.results.some((item) => item.media_id === mediaId)
            if (hasMedia) {
              queryClient.setQueryData<PaginatedBusUnifiedListListType>(queryKey, (oldData) => {
                if (!oldData) return oldData

                return {
                  ...oldData,
                  results: oldData.results.map((item) => {
                    if (item.media_id === mediaId) {
                      return {
                        ...item,
                        is_bookmarked: !item.is_bookmarked,
                      }
                    }
                    return item
                  }),
                }
              })
            }
          }
        })

        // 6. 상세 페이지 캐시도 업데이트 (전광판)
        const billboardDetailQueries = queryCache.findAll({
          queryKey: QUERY_KEY_MEDIA_BILLBOARD_AD_API.V_1_MEDIAS_BILLBOARD_RETRIEVE(),
        })

        billboardDetailQueries.forEach((query) => {
          const queryKey = query.queryKey
          const data = queryClient.getQueryData(queryKey) as any

          if (data && data.billboardad?.media_id === mediaId) {
            queryClient.setQueryData(queryKey, (oldData: any) => {
              if (!oldData) return oldData

              return {
                ...oldData,
                is_bookmarked: !oldData.is_bookmarked,
              }
            })
          }
        })

        console.log('⚡ 낙관적 업데이트 완료', {
          mediaId,
          updatedBillboardListPages: billboardQueries.length,
          updatedElevatorListPages: elevatorQueries.length,
          updatedBusListPages: busQueries.length,
          updatedBillboardDetailPages: billboardDetailQueries.length,
          totalBackups: previousDataList.length,
        })
        return { previousDataList } as BookmarkContext
      },

      onSuccess: (data, variables) => {
        console.log('✅ 북마크 API 성공', {
          mediaId: variables.mediaId,
          isBookmarked: data.is_bookmarked,
        })
        
        // 북마크 페이지 캐시 무효화 (북마크 해제 시 UI 업데이트 보장)
        queryClient.invalidateQueries({
          queryKey: QUERY_KEY_MEDIA_BOOKMARK_API.V_1_MEDIAS_BOOKMARK_MEDIA_LIST_LIST(),
        })

        // 성공 알림 표시
        if (data.is_bookmarked) {
          addNotification({
            type: 'success',
            title: '관심 매체에 추가되었습니다',
            duration: 3000,
          })
        } else {
          addNotification({
            type: 'success',
            title: '관심 매체에서 제거되었습니다',
            duration: 3000,
          })
        }
      },

      onError: (error, variables, onMutateResult) => {
        console.error('❌ 북마크 처리 실패 - 롤백 중...', error)

        // 4. 실패 시 모든 페이지 이전 상태로 롤백
        const context = onMutateResult as BookmarkContext | undefined
        if (context?.previousDataList) {
          context.previousDataList.forEach(({ queryKey, data }) => {
            queryClient.setQueryData(queryKey, data)
          })
          console.log('🔄 롤백 완료', { restoredPages: context.previousDataList.length })
        }

        // 에러 알림 표시
        addNotification({
          type: 'error',
          title: '북마크 처리 중 오류가 발생했습니다',
          message: '잠시 후 다시 시도해 주세요.',
          duration: 5000,
        })
      },
    },
  })

  const toggleBookmark = useCallback(
    (media: Media) => {
      bookmarkMutation.mutate({
        mediaId: Number(media.id),
        params: {},
      })
    },
    [bookmarkMutation]
  )

  return {
    toggleBookmark,
    isLoading: bookmarkMutation.isPending,
  }
}
