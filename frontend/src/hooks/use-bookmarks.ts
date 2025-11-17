'use client'

import { useCallback } from 'react'
import type { Media } from '@/types/entities'
import { useV1MediasBookmarkCreateMutation } from '@/generated/swagger/MediaBookmark/MediaBookmark.query'
import { useQueryClient } from '@tanstack/react-query'
import { useNotification } from '@/app/(admin)/admin/_components/notification'
import { QUERY_KEY_MEDIA_BILLBOARD_AD_API } from '@/generated/swagger/MediaBillboardAd/MediaBillboardAd.query'
import { QUERY_KEY_MEDIA_ELEVATOR_AD_API } from '@/generated/swagger/MediaElevatorAd/MediaElevatorAd.query'
import { QUERY_KEY_MEDIA_ELEVATOR_PACKAGE_API } from '@/generated/swagger/MediaElevatorPackage/MediaElevatorPackage.query'
import { QUERY_KEY_MEDIA_BUS_AD_API } from '@/generated/swagger/MediaBusAd/MediaBusAd.query'
import { QUERY_KEY_MEDIA_BUS_PACKAGE_API } from '@/generated/swagger/MediaBusPackage/MediaBusPackage.query'
import { QUERY_KEY_MEDIA_BOOKMARK_API } from '@/generated/swagger/MediaBookmark/MediaBookmark.query'
import type {
  PaginatedBillBoardListListType,
  PaginatedElevatorListListType,
  PaginatedBusADListListType,
  PaginatedBusPKGListListType,
} from '@/generated/swagger/@types/data-contracts'

interface BookmarkContext {
  previousDataList: Array<{
    queryKey: any
    data:
      | PaginatedBillBoardListListType
      | PaginatedElevatorListListType
      | PaginatedBusADListListType
      | PaginatedBusPKGListListType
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
        // 엘리베이터 단일 쿼리 취소
        await queryClient.cancelQueries({
          queryKey: QUERY_KEY_MEDIA_ELEVATOR_AD_API.V_1_MEDIAS_ELEVATOR_SINGLE_LIST(),
        })
        await queryClient.cancelQueries({
          queryKey: QUERY_KEY_MEDIA_ELEVATOR_AD_API.V_1_MEDIAS_ELEVATOR_SINGLE_RETRIEVE(),
        })
        // 엘리베이터 패키지 쿼리 취소
        await queryClient.cancelQueries({
          queryKey: QUERY_KEY_MEDIA_ELEVATOR_PACKAGE_API.V_1_MEDIAS_ELEVATOR_PACKACGE_LIST(),
        })
        await queryClient.cancelQueries({
          queryKey: QUERY_KEY_MEDIA_ELEVATOR_PACKAGE_API.V_1_MEDIAS_ELEVATOR_PACKACGE_RETRIEVE(),
        })
        // 버스 쿼리도 취소
        await queryClient.cancelQueries({
          queryKey: QUERY_KEY_MEDIA_BUS_AD_API.V_1_MEDIAS_BUS_SINGLE_LIST(),
        })
        await queryClient.cancelQueries({
          queryKey: QUERY_KEY_MEDIA_BUS_AD_API.V_1_MEDIAS_BUS_SINGLE_RETRIEVE(),
        })
        await queryClient.cancelQueries({
          queryKey: QUERY_KEY_MEDIA_BUS_PACKAGE_API.V_1_MEDIAS_BUS_PACKAGE_LIST(),
        })
        await queryClient.cancelQueries({
          queryKey: QUERY_KEY_MEDIA_BUS_PACKAGE_API.V_1_MEDIAS_BUS_PACKAGE_RETRIEVE(),
        })

        // 2. 모든 페이지의 캐시 데이터를 찾아서 업데이트
        const queryCache = queryClient.getQueryCache()

        // 전광판 리스트 쿼리 찾기
        const billboardQueries = queryCache.findAll({
          queryKey: QUERY_KEY_MEDIA_BILLBOARD_AD_API.V_1_MEDIAS_BILLBOARD_LIST(),
        })

        // 엘리베이터 단일 상품 리스트 쿼리 찾기
        const elevatorSingleQueries = queryCache.findAll({
          queryKey: QUERY_KEY_MEDIA_ELEVATOR_AD_API.V_1_MEDIAS_ELEVATOR_SINGLE_LIST(),
        })

        // 엘리베이터 패키지 상품 리스트 쿼리 찾기
        const elevatorPackageQueries = queryCache.findAll({
          queryKey: QUERY_KEY_MEDIA_ELEVATOR_PACKAGE_API.V_1_MEDIAS_ELEVATOR_PACKACGE_LIST(),
        })

        // 버스 단일 상품 리스트 쿼리 찾기
        const busSingleQueries = queryCache.findAll({
          queryKey: QUERY_KEY_MEDIA_BUS_AD_API.V_1_MEDIAS_BUS_SINGLE_LIST(),
        })

        // 버스 패키지 상품 리스트 쿼리 찾기
        const busPackageQueries = queryCache.findAll({
          queryKey: QUERY_KEY_MEDIA_BUS_PACKAGE_API.V_1_MEDIAS_BUS_PACKAGE_LIST(),
        })

        const previousDataList: Array<{
          queryKey: any
          data:
            | PaginatedBillBoardListListType
            | PaginatedElevatorListListType
            | PaginatedBusADListListType
            | PaginatedBusPKGListListType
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

        // 4. 엘리베이터 단일 상품 리스트에서 해당 미디어 아이템 찾아서 업데이트
        elevatorSingleQueries.forEach((query) => {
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

        // 5. 엘리베이터 패키지 상품 리스트에서 해당 미디어 아이템 찾아서 업데이트
        elevatorPackageQueries.forEach((query) => {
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

        // 5. 버스 단일 상품 리스트에서 해당 미디어 아이템 찾아서 업데이트
        busSingleQueries.forEach((query) => {
          const queryKey = query.queryKey
          const data = queryClient.getQueryData<PaginatedBusADListListType>(queryKey)

          if (data) {
            // 백업 저장
            previousDataList.push({ queryKey, data })

            // 해당 미디어가 있는지 확인하고 업데이트
            const hasMedia = data.results.some((item) => item.media_id === mediaId)
            if (hasMedia) {
              queryClient.setQueryData<PaginatedBusADListListType>(queryKey, (oldData) => {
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

        // 6. 버스 패키지 상품 리스트에서 해당 미디어 아이템 찾아서 업데이트
        busPackageQueries.forEach((query) => {
          const queryKey = query.queryKey
          const data = queryClient.getQueryData<PaginatedBusPKGListListType>(queryKey)

          if (data) {
            // 백업 저장
            previousDataList.push({ queryKey, data })

            // 해당 미디어가 있는지 확인하고 업데이트
            const hasMedia = data.results.some((item) => item.media_id === mediaId)
            if (hasMedia) {
              queryClient.setQueryData<PaginatedBusPKGListListType>(queryKey, (oldData) => {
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

        // 7. 상세 페이지 캐시도 업데이트 (전광판)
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

        // 8. 상세 페이지 캐시도 업데이트 (엘리베이터 단일 상품)
        const elevatorSingleDetailQueries = queryCache.findAll({
          queryKey: QUERY_KEY_MEDIA_ELEVATOR_AD_API.V_1_MEDIAS_ELEVATOR_SINGLE_RETRIEVE(),
        })

        elevatorSingleDetailQueries.forEach((query) => {
          const queryKey = query.queryKey
          const data = queryClient.getQueryData(queryKey) as any

          if (data && data.elevatorad?.media_id === mediaId) {
            queryClient.setQueryData(queryKey, (oldData: any) => {
              if (!oldData) return oldData

              return {
                ...oldData,
                is_bookmarked: !oldData.is_bookmarked,
              }
            })
          }
        })

        // 9. 상세 페이지 캐시도 업데이트 (엘리베이터 패키지 상품)
        const elevatorPackageDetailQueries = queryCache.findAll({
          queryKey: QUERY_KEY_MEDIA_ELEVATOR_PACKAGE_API.V_1_MEDIAS_ELEVATOR_PACKACGE_RETRIEVE(),
        })

        elevatorPackageDetailQueries.forEach((query) => {
          const queryKey = query.queryKey
          const data = queryClient.getQueryData(queryKey) as any

          if (data && data.elevatorpkg?.media_id === mediaId) {
            queryClient.setQueryData(queryKey, (oldData: any) => {
              if (!oldData) return oldData

              return {
                ...oldData,
                is_bookmarked: !oldData.is_bookmarked,
              }
            })
          }
        })

        // 10. 상세 페이지 캐시도 업데이트 (버스 단일 상품)
        const busSingleDetailQueries = queryCache.findAll({
          queryKey: QUERY_KEY_MEDIA_BUS_AD_API.V_1_MEDIAS_BUS_SINGLE_RETRIEVE(),
        })

        busSingleDetailQueries.forEach((query) => {
          const queryKey = query.queryKey
          const data = queryClient.getQueryData(queryKey) as any

          if (data && data.busad?.media_id === mediaId) {
            queryClient.setQueryData(queryKey, (oldData: any) => {
              if (!oldData) return oldData

              return {
                ...oldData,
                is_bookmarked: !oldData.is_bookmarked,
              }
            })
          }
        })

        // 10. 상세 페이지 캐시도 업데이트 (버스 패키지 상품)
        const busPackageDetailQueries = queryCache.findAll({
          queryKey: QUERY_KEY_MEDIA_BUS_PACKAGE_API.V_1_MEDIAS_BUS_PACKAGE_RETRIEVE(),
        })

        busPackageDetailQueries.forEach((query) => {
          const queryKey = query.queryKey
          const data = queryClient.getQueryData(queryKey) as any

          if (data && data.buspackage?.media_id === mediaId) {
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
          updatedBusSingleListPages: busSingleQueries.length,
          updatedBusPackageListPages: busPackageQueries.length,
          updatedBillboardDetailPages: billboardDetailQueries.length,
          updatedElevatorSingleListPages: elevatorSingleQueries.length,
          updatedElevatorPackageListPages: elevatorPackageQueries.length,
          updatedElevatorSingleDetailPages: elevatorSingleDetailQueries.length,
          updatedElevatorPackageDetailPages: elevatorPackageDetailQueries.length,
          updatedBusSingleDetailPages: busSingleDetailQueries.length,
          updatedBusPackageDetailPages: busPackageDetailQueries.length,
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
