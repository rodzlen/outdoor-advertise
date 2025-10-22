'use client'

import { useState, useCallback } from 'react'
import type { Media } from '@/types/entities'
import { useV1MediasBookmarkCreateMutation } from '@/generated/swagger/MediaBookmark/MediaBookmark.query'
import { useQueryClient } from '@tanstack/react-query'
import { QUERY_KEY_MEDIA_BILLBOARD_AD_API } from '@/generated/swagger/MediaBillboardAd/MediaBillboardAd.query'

export function useBookmarks() {
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set())
  const queryClient = useQueryClient()
  
  const bookmarkMutation = useV1MediasBookmarkCreateMutation({
    options: {
      onSuccess: (data, variables) => {
        const mediaId = variables.mediaId.toString()
        setBookmarkedIds(prev => {
          const newSet = new Set(prev)
          if (data.is_bookmarked) {
            newSet.add(mediaId)
          } else {
            newSet.delete(mediaId)
          }
          return newSet
        })
        
        // 🚀 React Query 캐시 무효화로 미디어 리스트 자동 업데이트
        queryClient.invalidateQueries({ 
          queryKey: QUERY_KEY_MEDIA_BILLBOARD_AD_API.V_1_MEDIAS_BILLBOARD_LIST() 
        })
        
        console.log('✅ 북마크 성공! 캐시 무효화 완료')
      },
      onError: (error) => {
        console.error('❌ 북마크 처리 중 오류가 발생했습니다:', error)
      }
    }
  })

  const toggleBookmark = useCallback((media: Media) => {
    bookmarkMutation.mutate({
      mediaId: Number(media.id),
      params: {}
    })
  }, [bookmarkMutation])

  const isBookmarked = useCallback((mediaId: string) => {
    return bookmarkedIds.has(mediaId)
  }, [bookmarkedIds])

  return {
    isBookmarked,
    toggleBookmark,
    bookmarkedIds,
    isLoading: false,
    bookmarkCount: bookmarkedIds.size
  }
}