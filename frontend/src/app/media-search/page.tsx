'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { MediaType } from '@/types/entities';
import { MediaCard } from '@/domains/media/components/media-card';
import { MOCK_MEDIA_TYPES } from '@/fixtures';

export default function MediaSearchPage() {
  const [mediaTypes, setMediaTypes] = useState<MediaType[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Use fixture data directly
    setMediaTypes(MOCK_MEDIA_TYPES);
    setIsLoading(false);
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-gray-500">로딩 중...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Main Content */}
      <main className="max-w-full mx-auto py-8 sm:py-12 lg:py-16">
        {/* Page Title */}
        <div className="mb-6 sm:mb-8 lg:mb-10">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-neutral-800">
            매체 유형
          </h1>
        </div>

        {/* Media Type Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 sm:gap-8 lg:gap-10">
          {mediaTypes
            .filter(media => media.id !== 'all')
            .map((media) => (
              <Link
                key={media.id}
                href={`/media-list?type=${media.id}`}
                className="relative group cursor-pointer block"
              >
                <MediaCard
                  media={{ id: media.id, name: media.title, imageUrl: media.imageUrl, price: 0 }}
                  variant="search-tile"
                  showPrice={false}
                  showQuantity={false}
                  showActions={false}
                  showName={false}
                />
                <h3 className="mt-6 text-2xl font-normal text-neutral-800 text-left leading-tight">
                  {media.title}
                </h3>
              </Link>
            ))}
        </div>
      </main>
    </div>
  );
}
