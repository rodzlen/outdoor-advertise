'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import type { MediaType } from '@/types/entities'
import { MediaCard } from '@/components/MediaCard'
import { MOCK_MEDIA_TYPES } from '@/fixtures'

export default function MediaSearchPage() {
  const [mediaTypes, setMediaTypes] = useState<MediaType[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Use fixture data directly
    setMediaTypes(MOCK_MEDIA_TYPES)
    setIsLoading(false)
  }, [])

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <div className="text-gray-500">로딩 중...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Main Content */}
      <main className="mx-auto max-w-full py-8 sm:py-12 lg:py-16">
        {/* Page Title */}
        <div className="mb-6 sm:mb-8 lg:mb-10">
          <h1 className="text-2xl font-semibold text-neutral-800 sm:text-3xl lg:text-4xl">
            매체 유형
          </h1>
        </div>

        {/* Media Type Grid */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-8 lg:grid-cols-3 lg:gap-10 xl:grid-cols-4">
          {mediaTypes
            .filter((media) => media.id !== 'all')
            .map((media) => (
              <Link
                key={media.id}
                href={`/media-list?type=${media.id}`}
                className="group relative block cursor-pointer"
              >
                <MediaCard
                  media={{
                    id: media.id,
                    name: media.title,
                    imageUrl: media.imageUrl,
                    price: 0,
                    isPackage: media.isPackage,
                  }}
                  variant="search-tile"
                  showPrice={false}
                  showQuantity={false}
                  showActions={false}
                  showName={false}
                />
                <h3 className="mt-6 text-left text-2xl leading-tight font-normal text-neutral-800">
                  {media.title}
                </h3>
              </Link>
            ))}
        </div>
      </main>
    </div>
  )
}
