'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { mediaTypesService } from '@/lib/api/services/mediaTypesService';
import type { MediaType } from '@/lib/server/mockDb';

interface MediaCardProps {
  id: string;
  title: string;
  imageUrl: string;
}

function MediaCard({ id, title, imageUrl }: MediaCardProps) {
  return (
    <Link href={`/media-list?type=${id}`} className="relative group cursor-pointer block">
      {/* Card Container */}
      <div className="relative aspect-square rounded-3xl overflow-hidden bg-gray-100 shadow-sm group-hover:shadow-lg transition-shadow duration-300">
        <Image
          src={imageUrl}
          alt={title}
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-300"
          sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
          priority={id === 'billboard'}
        />

        {/* Hover Overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300" />
      </div>

      {/* Title */}
      <h3 className="mt-6 text-2xl font-normal text-[#111111] text-left leading-tight">
        {title}
      </h3>
    </Link>
  );
}

export default function MediaSearchPage() {
  const [mediaTypes, setMediaTypes] = useState<MediaType[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchMediaTypes = async () => {
      try {
        const { data } = await mediaTypesService.list();
        setMediaTypes(data);
      } catch (error) {
        console.error('Failed to fetch media types:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchMediaTypes();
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
      <main className="max-w-full mx-auto px-4 py-8 sm:px-6 sm:py-12 lg:py-16">
        {/* Page Title */}
        <div className="mb-6 sm:mb-8 lg:mb-10">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-[#111111]">
            매체 유형
          </h1>
        </div>

        {/* Media Type Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 sm:gap-8 lg:gap-10">
          {mediaTypes
            .filter(media => media.id !== 'all') // 'all' 타입 제외
            .map((media) => (
              <MediaCard
                key={media.id}
                id={media.id}
                title={media.title}
                imageUrl={media.imageUrl}
              />
            ))}
        </div>
      </main>
    </div>
  );
}