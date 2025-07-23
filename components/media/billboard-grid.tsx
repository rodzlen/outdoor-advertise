'use client';

import { useState } from 'react';
import { BillboardCard } from '@/components/media/billboard-card';

interface BillboardGridProps {
  searchTerm: string;
  selectedDistrict: string;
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
    location: '서울 강남구 영동대로 506',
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
  {
    id: 'mapo-bridge',
    title: '마포대교 전광판',
    location: '서울 마포구 마포대로 100',
    price: '35,000,000원/월',
    image: '/placeholder.svg?height=300&width=400&text=Mapo+Bridge',
    district: '마포',
    featured: true,
    category: 'digital-billboard',
    specs: {
      size: '22m x 14m',
      resolution: '4K LED',
      dailyViews: '450K+',
    },
  },
  {
    id: 'jongno-tower',
    title: '종로타워 전광판',
    location: '서울 종로구 종로 50',
    price: '45,000,000원/월',
    image: '/placeholder.svg?height=300&width=400&text=Jongno+Tower',
    district: '종로',
    featured: false,
    category: 'digital-billboard',
    specs: {
      size: '20m x 16m',
      resolution: '4K LED',
      dailyViews: '500K+',
    },
  },
];

export function BillboardGrid({
  searchTerm,
  selectedDistrict,
}: BillboardGridProps) {
  const [favorites, setFavorites] = useState<string[]>([]);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((fav) => fav !== id) : [...prev, id],
    );
  };

  const filteredBillboards = billboardData.filter((billboard) => {
    const matchesSearch =
      billboard.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      billboard.location.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesDistrict =
      selectedDistrict === '전체' || billboard.district === selectedDistrict;

    return matchesSearch && matchesDistrict;
  });

  return (
    <div className="space-y-6">
      {/* Results Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-[#1c1b1d]">
            {filteredBillboards.length}개의 전광판을 찾았습니다
          </h2>
          <p className="text-[#625b71] text-sm mt-1">
            {selectedDistrict !== '전체' && `${selectedDistrict}구 지역 • `}
            가격순으로 정렬됨
          </p>
        </div>
      </div>

      {/* Billboard Grid */}
      <div className="grid md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6">
        {filteredBillboards.map((billboard) => (
          <BillboardCard
            key={billboard.id}
            billboard={billboard}
            isFavorite={favorites.includes(billboard.id)}
            onToggleFavorite={() => toggleFavorite(billboard.id)}
          />
        ))}
      </div>

      {/* Load More */}
      {filteredBillboards.length > 0 && (
        <div className="text-center pt-8">
          <button className="px-8 py-3 bg-white border border-gray-200 rounded-xl text-[#625b71] hover:bg-[#f8f1f6] hover:border-[#4f378a] hover:text-[#4f378a] transition-all duration-200">
            더 많은 전광판 보기
          </button>
        </div>
      )}
    </div>
  );
}
