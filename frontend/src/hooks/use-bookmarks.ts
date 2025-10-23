'use client'

import { useCallback } from 'react'
import type { Media } from '@/types/entities'
import { useV1MediasBookmarkCreateMutation } from '@/generated/swagger/MediaBookmark/MediaBookmark.query'
import { useQueryClient } from '@tanstack/react-query'
import { QUERY_KEY_MEDIA_BILLBOARD_AD_API } from '@/generated/swagger/MediaBillboardAd/MediaBillboardAd.query'
import type { PaginatedBillBoardListListType } from '@/generated/swagger/@types/data-contracts'

interface BookmarkContext {
  previousDataList: Array<{ queryKey: any, data: PaginatedBillBoardListListType }>
}

export function useBookmarks() {
  const queryClient = useQueryClient()
  
  const bookmarkMutation = useV1MediasBookmarkCreateMutation({
    options: {
      // 🚀 Optimistic Update: 클릭 즉시 UI 반영
      onMutate: async (variables) => {
        const mediaId = variables.mediaId
        
        // 1. 현재 진행 중인 쿼리 취소 (race condition 방지)
        await queryClient.cancelQueries({ 
          queryKey: QUERY_KEY_MEDIA_BILLBOARD_AD_API.V_1_MEDIAS_BILLBOARD_LIST() 
        })
        await queryClient.cancelQueries({ 
          queryKey: QUERY_KEY_MEDIA_BILLBOARD_AD_API.V_1_MEDIAS_BILLBOARD_RETRIEVE() 
        })
        
        // 2. 모든 페이지의 캐시 데이터를 찾아서 업데이트
        const queryCache = queryClient.getQueryCache()
        const queries = queryCache.findAll({
          queryKey: QUERY_KEY_MEDIA_BILLBOARD_AD_API.V_1_MEDIAS_BILLBOARD_LIST()
        })
        
        const previousDataList: Array<{ queryKey: any, data: PaginatedBillBoardListListType }> = []
        
        // 3. 모든 페이지에서 해당 미디어 아이템 찾아서 업데이트
        queries.forEach((query) => {
          const queryKey = query.queryKey
          const data = queryClient.getQueryData<PaginatedBillBoardListListType>(queryKey)
          
          if (data) {
            // 백업 저장
            previousDataList.push({ queryKey, data })
            
            // 해당 미디어가 있는지 확인하고 업데이트
            const hasMedia = data.results.some(item => item.media_id === mediaId)
            if (hasMedia) {
              queryClient.setQueryData<PaginatedBillBoardListListType>(queryKey, (oldData) => {
                if (!oldData) return oldData
                
                return {
                  ...oldData,
                  results: oldData.results.map((item) => {
                    if (item.media_id === mediaId) {
                      return {
                        ...item,
                        is_bookmarked: !item.is_bookmarked
                      }
                    }
                    return item
                  })
                }
              })
            }
          }
        })
        
        // 4. 상세 페이지 캐시도 업데이트
        const detailQueries = queryCache.findAll({
          queryKey: QUERY_KEY_MEDIA_BILLBOARD_AD_API.V_1_MEDIAS_BILLBOARD_RETRIEVE()
        })
        
        detailQueries.forEach((query) => {
          const queryKey = query.queryKey
          const data = queryClient.getQueryData(queryKey) as any
          
          if (data && data.billboardad?.media_id === mediaId) {
            queryClient.setQueryData(queryKey, (oldData: any) => {
              if (!oldData) return oldData
              
              return {
                ...oldData,
                is_bookmarked: !oldData.is_bookmarked
              }
            })
          }
        })
        
        console.log('⚡ 낙관적 업데이트 완료', { 
          mediaId, 
          updatedListPages: previousDataList.length,
          updatedDetailPages: detailQueries.length 
        })
        return { previousDataList } as BookmarkContext
      },
      
      onSuccess: (data, variables) => {
        console.log('✅ 북마크 API 성공', {
          mediaId: variables.mediaId,
          isBookmarked: data.is_bookmarked
        })
        // 캐시 무효화 제거 - 이미 낙관적으로 업데이트됨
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
      }
    }
  })

  const toggleBookmark = useCallback((media: Media) => {
    bookmarkMutation.mutate({
      mediaId: Number(media.id),
      params: {}
    })
  }, [bookmarkMutation])

  return {
    toggleBookmark,
    isLoading: bookmarkMutation.isPending
  }
}