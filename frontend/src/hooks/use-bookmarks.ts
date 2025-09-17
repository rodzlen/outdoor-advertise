'use client'

import { useState, useEffect, useCallback } from 'react'
import { bookmarkService } from '@/lib/services/bookmark-service'
import type { Media } from '@/lib/server/mockDb'

export function useBookmarks() {
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set())
  const [isLoading, setIsLoading] = useState(true)

  // Load bookmarks on mount
  useEffect(() => {
    const loadBookmarks = () => {
      const bookmarks = bookmarkService.getAllBookmarks()
      setBookmarkedIds(new Set(bookmarks.map(b => b.id)))
      setIsLoading(false)
    }

    loadBookmarks()

    // Listen for storage changes (for multi-tab sync)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'adrover_bookmarked_media') {
        loadBookmarks()
      }
    }

    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [])

  const toggleBookmark = useCallback((media: Media) => {
    const isNowBookmarked = bookmarkService.toggleBookmark(media)

    setBookmarkedIds(prev => {
      const newSet = new Set(prev)
      if (isNowBookmarked) {
        newSet.add(media.id)
      } else {
        newSet.delete(media.id)
      }
      return newSet
    })

    return isNowBookmarked
  }, [])

  const isBookmarked = useCallback((mediaId: string) => {
    return bookmarkedIds.has(mediaId)
  }, [bookmarkedIds])

  return {
    isBookmarked,
    toggleBookmark,
    bookmarkedIds,
    isLoading,
    bookmarkCount: bookmarkedIds.size
  }
}