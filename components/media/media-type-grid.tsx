'use client';

import { useState } from 'react';
import { BillboardCard } from '@/components/media/billboard-card';
import { Button } from '@/components/ui/button';

interface MediaTypeGridProps {
  searchTerm: string;
  filters: {
    location: string;
    priceRange: string;
    mediaType: string;
  };
  categoryFilters?: {
    locationPath: string[];
    selectedDistrict: string;
  };
}

const billboardData = [
  {
    id: 'coex-kpop-square',
    title: '코엑스 케이팝스퀘어 전광판',
    location: '서울 강남구 영동대로 513',
    price: '140,000,000원/월',
    image: '/placeholder.svg?height=300&width=400&text=COEX+K-POP+Square',
    district: '강남',
    featured: true,
    category: 'digital-billboard',
    specs: {
      size: '20m x 15m',
      resolution: '4K LED',
      dailyViews: '500K+',
    },
  },
  {
    id: 'coex-media-tower',
    title: '코엑스 미디어타워 전광판',
    location: '서울 강남구 봉은사로 524',
    price: '30,000,000원/월 부터',
    image: '/placeholder.svg?height=300&width=400&text=COEX+Media+Tower',
    district: '강남',
    featured: false,
    category: 'digital-billboard',
    specs: {
      size: '15m x 10m',
      resolution: 'Full HD LED',
      dailyViews: '300K+',
    },
  },
  {
    id: 'parnas-media-tower',
    title: '파르나스 미디어타워 전광판',
    location: '서울 강남구 테헤란로 521',
    price: '40,000,000원/월 부터',
    image: '/placeholder.svg?height=300&width=400&text=Parnas+Media+Tower',
    district: '강남',
    featured: false,
    category: 'digital-billboard',
    specs: {
      size: '18m x 12m',
      resolution: '4K LED',
      dailyViews: '400K+',
    },
  },
  {
    id: 'hyundai-department-hwall',
    title: '현대백화점 무역센터 H-Wall 전광판',
    location: '서울 강남구 테헤란로 517',
    price: '50,000,000원/월',
    image: '/placeholder.svg?height=300&width=400&text=Hyundai+H-Wall',
    district: '강남',
    featured: true,
    category: 'digital-billboard',
    specs: {
      size: '25m x 18m',
      resolution: '8K LED',
      dailyViews: '600K+',
    },
  },
  {
    id: 'sinlim-station',
    title: '신림역 전광판',
    location: '서울 관악구 신림로 506',
    price: '12,000,000원/월 부터',
    image: '/placeholder.svg?height=300&width=400&text=Sinlim+Station',
    district: '관악',
    featured: false,
    category: 'digital-billboard',
    specs: {
      size: '10m x 8m',
      resolution: 'Full HD LED',
      dailyViews: '200K+',
    },
  },
  {
    id: 'gangdong-square',
    title: '강동 스퀘어 전광판',
    location: '서울 강동구 천호대로 1000',
    price: '25,000,000원/월',
    image: '/placeholder.svg?height=300&width=400&text=Gangdong+Square',
    district: '강동',
    featured: false,
    category: 'digital-billboard',
    specs: {
      size: '16m x 12m',
      resolution: '4K LED',
      dailyViews: '350K+',
    },
  },
  // Add some non-billboard media for general search
  {
    id: 'subway-gangnam-1',
    title: '강남역 지하철 광고',
    location: '서울 강남구 강남대로 지하 396',
    price: '5,000,000원/월',
    image: '/placeholder.svg?height=300&width=400&text=Gangnam+Subway',
    district: '강남',
    featured: false,
    category: 'subway',
    specs: {
      size: '3m x 2m',
      resolution: '인쇄물',
      dailyViews: '800K+',
    },
  },
  {
    id: 'bus-stop-hongdae',
    title: '홍대입구 버스정류장 광고',
    location: '서울 마포구 양화로 지하 188',
    price: '2,000,000원/월',
    image: '/placeholder.svg?height=300&width=400&text=Hongdae+Bus+Stop',
    district: '마포',
    featured: false,
    category: 'bus-stop',
    specs: {
      size: '2m x 1.5m',
      resolution: '인쇄물',
      dailyViews: '150K+',
    },
  },
];

export function MediaTypeGrid({
  searchTerm,
  filters,
  categoryFilters,
}: MediaTypeGridProps) {
  const [favorites, setFavorites] = useState<string[]>([]);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((fav) => fav !== id) : [...prev, id],
    );
  };

  const filteredMedia = billboardData.filter((media) => {
    const matchesSearch =
      media.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      media.location.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesLocation =
      !filters.location || media.location.includes(filters.location);
    const matchesType =
      !filters.mediaType || media.category === filters.mediaType;
    const matchesPriceRange = !filters.priceRange; // Add price range logic here

    // Category-specific filtering (for digital billboard)
    let matchesCategoryFilters = true;
    if (categoryFilters && filters.mediaType === 'digital-billboard') {
      const matchesDistrict =
        categoryFilters.selectedDistrict === '전체' ||
        media.district === categoryFilters.selectedDistrict;
      matchesCategoryFilters = matchesDistrict;
    }

    return (
      matchesSearch &&
      matchesLocation &&
      matchesType &&
      matchesPriceRange &&
      matchesCategoryFilters
    );
  });

  const getCategoryTitle = () => {
    if (filters.mediaType === 'digital-billboard') return '전광판';
    if (filters.mediaType === 'subway') return '지하철 광고';
    if (filters.mediaType === 'bus-stop') return '버스정류장 광고';
    if (filters.mediaType === 'elevator') return '엘리베이터 광고';
    return '매체';
  };

  return (
    <div className="space-y-6">
      {/* Results Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-[#1c1b1d]">
            {filteredMedia.length}개의 {getCategoryTitle()}를 찾았습니다
          </h2>
          <p className="text-[#625b71] text-sm mt-1">
            {categoryFilters &&
              categoryFilters.selectedDistrict !== '전체' &&
              `${categoryFilters.selectedDistrict}구 지역 • `}
            가격순으로 정렬됨
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-[#625b71]">정렬:</span>
          <Button
            variant="ghost"
            size="sm"
            className="text-[#4f378a] hover:bg-[#f8f1f6]"
          >
            추천순
          </Button>
        </div>
      </div>

      {/* Media Grid */}
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredMedia.map((media) => (
          <BillboardCard
            key={media.id}
            billboard={media}
            isFavorite={favorites.includes(media.id)}
            onToggleFavorite={() => toggleFavorite(media.id)}
          />
        ))}
      </div>

      {/* Load More */}
      {filteredMedia.length > 0 && (
        <div className="text-center pt-8">
          <button className="px-8 py-3 bg-white border border-gray-200 rounded-xl text-[#625b71] hover:bg-[#f8f1f6] hover:border-[#4f378a] hover:text-[#4f378a] transition-all duration-200">
            더 많은 {getCategoryTitle()} 보기
          </button>
        </div>
      )}
    </div>
  );
}
