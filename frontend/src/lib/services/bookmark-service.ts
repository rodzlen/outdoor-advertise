'use client'

import type { Media } from '@/lib/server/mockDb'

const BOOKMARK_STORAGE_KEY = 'adrover_bookmarked_media'

export interface BookmarkedMedia {
  id: string
  name: string
  category?: string
  location: {
    district?: string
    city?: string
    address: string
  }
  price: number
  priceUnit: string
  imageUrl?: string
  bookmarkedAt: string
}

class BookmarkService {
  private getBookmarks(): BookmarkedMedia[] {
    if (typeof window === 'undefined') return []

    const stored = localStorage.getItem(BOOKMARK_STORAGE_KEY)
    if (!stored) return []

    try {
      return JSON.parse(stored)
    } catch (error) {
      console.error('Failed to parse bookmarks:', error)
      return []
    }
  }

  private saveBookmarks(bookmarks: BookmarkedMedia[]): void {
    if (typeof window === 'undefined') return

    try {
      localStorage.setItem(BOOKMARK_STORAGE_KEY, JSON.stringify(bookmarks))
    } catch (error) {
      console.error('Failed to save bookmarks:', error)
    }
  }

  public isBookmarked(mediaId: string): boolean {
    const bookmarks = this.getBookmarks()
    return bookmarks.some(bookmark => bookmark.id === mediaId)
  }

  public toggleBookmark(media: Media): boolean {
    const bookmarks = this.getBookmarks()
    const existingIndex = bookmarks.findIndex(b => b.id === media.id)

    if (existingIndex !== -1) {
      // Remove bookmark
      bookmarks.splice(existingIndex, 1)
      this.saveBookmarks(bookmarks)
      return false
    } else {
      // Add bookmark
      const bookmarkedMedia: BookmarkedMedia = {
        id: media.id,
        name: media.name,
        category: media.category,
        location: {
          district: media.location.district,
          city: media.location.city,
          address: media.location.address,
        },
        price: media.price,
        priceUnit: media.priceUnit,
        imageUrl: media.imageUrl,
        bookmarkedAt: new Date().toISOString(),
      }
      bookmarks.push(bookmarkedMedia)
      this.saveBookmarks(bookmarks)
      return true
    }
  }

  public getAllBookmarks(): BookmarkedMedia[] {
    return this.getBookmarks()
  }

  public getBookmarkCount(): number {
    return this.getBookmarks().length
  }

  public clearAllBookmarks(): void {
    if (typeof window === 'undefined') return
    localStorage.removeItem(BOOKMARK_STORAGE_KEY)
  }
}

export const bookmarkService = new BookmarkService()