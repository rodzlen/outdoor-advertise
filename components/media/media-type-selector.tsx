'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Monitor,
  Train,
  Bus,
  Building2,
  ArrowRight,
  Users,
  MapPin,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';

const mediaTypes = [
  {
    id: 'digital-billboard',
    title: '전광판 광고',
    description: '도심의 랜드마크에서 브랜드를 알리세요',
    detailDescription:
      '높은 가시성과 임팩트로 브랜드 인지도를 극대화할 수 있습니다',
    icon: Monitor,
    image: '/placeholder.svg?height=300&width=400',
    stats: {
      locations: '500+',
      avgViews: '150K/일',
      priceRange: '300-800만원',
    },
    popular: true,
    color: 'from-blue-500 to-purple-600',
  },
  {
    id: 'subway',
    title: '지하철 광고',
    description:
      '하루 수백만 명의 발걸음이 머무는 곳에서 확실한 노출을 경험하세요',
    detailDescription: '통근 시간대 집중 노출로 높은 도달률을 보장합니다',
    icon: Train,
    image: '/placeholder.svg?height=300&width=400',
    stats: {
      locations: '300+',
      avgViews: '200K/일',
      priceRange: '200-500만원',
    },
    popular: false,
    color: 'from-green-500 to-teal-600',
  },
  {
    id: 'bus-stop',
    title: '버스정류장 광고',
    description: '일상 속 가장 가까운 거리에서 잠재 고객과 만나보세요',
    detailDescription:
      '지역 밀착형 광고로 타겟 고객에게 직접 어필할 수 있습니다',
    icon: Bus,
    image: '/placeholder.svg?height=300&width=400',
    stats: {
      locations: '1,200+',
      avgViews: '80K/일',
      priceRange: '100-300만원',
    },
    popular: false,
    color: 'from-orange-500 to-red-500',
  },
  {
    id: 'elevator',
    title: '아파트 엘리베이터 광고',
    description: '매일 마주치는 공간에서 브랜드를 노출하고 신뢰를 쌓아보세요',
    detailDescription:
      '반복 노출을 통한 브랜드 친숙도 향상과 높은 기억률을 제공합니다',
    icon: Building2,
    image: '/placeholder.svg?height=300&width=400',
    stats: {
      locations: '2,000+',
      avgViews: '50K/일',
      priceRange: '50-200만원',
    },
    popular: true,
    color: 'from-purple-500 to-pink-500',
  },
];

export function MediaTypeSelector() {
  const router = useRouter();

  const handleMediaTypeSelect = (mediaType: string) => {
    // This navigates to /media/search with the type query parameter
    if (mediaType === 'digital-billboard') {
      router.push('/media/search?type=digital-billboard');
    } else if (mediaType === 'all') {
      router.push('/media/search');
    } else {
      router.push(`/media/search?type=${mediaType}`);
    }
  };

  return (
    <div className="space-y-8">
      {/* Section Header */}
      <div className="text-center">
        <h2 className="text-2xl font-semibold text-[#1c1b1d] mb-2">
          매체 유형을 선택해주세요
        </h2>
        <p className="text-[#625b71]">
          각 매체의 특성을 확인하고 캠페인에 적합한 유형을 선택하세요
        </p>
      </div>

      {/* Media Type Grid */}
      <div className="grid md:grid-cols-2 gap-8">
        {mediaTypes.map((media) => {
          const IconComponent = media.icon;
          return (
            <Card
              key={media.id}
              className="group cursor-pointer border-0 shadow-sm hover:shadow-2xl transition-all duration-500 overflow-hidden bg-white"
              onClick={() => handleMediaTypeSelect(media.id)}
            >
              <div className="relative h-64 overflow-hidden">
                <Image
                  src={media.image || '/placeholder.svg'}
                  alt={media.title}
                  width={400}
                  height={300}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                />
                <div
                  className={`absolute inset-0 bg-gradient-to-t ${media.color} opacity-20 group-hover:opacity-30 transition-opacity duration-300`}
                />

                {/* Popular Badge */}
                {media.popular && (
                  <Badge className="absolute top-4 left-4 bg-white text-[#4f378a] hover:bg-white">
                    인기
                  </Badge>
                )}

                {/* Icon */}
                <div className="absolute top-4 right-4 w-12 h-12 bg-white/90 rounded-xl flex items-center justify-center group-hover:bg-white transition-colors duration-300">
                  <IconComponent className="w-6 h-6 text-[#4f378a]" />
                </div>

                {/* Hover Arrow */}
                <div className="absolute bottom-4 right-4 w-10 h-10 bg-[#4f378a] rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transform translate-x-2 group-hover:translate-x-0 transition-all duration-300">
                  <ArrowRight className="w-5 h-5 text-white" />
                </div>
              </div>

              <CardContent className="p-8">
                <div className="space-y-6">
                  {/* Title and Description */}
                  <div>
                    <h3 className="text-2xl font-semibold text-[#1c1b1d] mb-3 group-hover:text-[#4f378a] transition-colors duration-300">
                      {media.title}
                    </h3>
                    <p className="text-[#625b71] leading-relaxed mb-2">
                      {media.description}
                    </p>
                    <p className="text-sm text-[#625b71]">
                      {media.detailDescription}
                    </p>
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-4 pt-4 border-t border-gray-100">
                    <div className="text-center">
                      <div className="flex items-center justify-center mb-1">
                        <MapPin className="w-4 h-4 text-[#4f378a] mr-1" />
                      </div>
                      <div className="text-sm font-semibold text-[#1c1b1d]">
                        {media.stats.locations}
                      </div>
                      <div className="text-xs text-[#625b71]">매체 수</div>
                    </div>
                    <div className="text-center">
                      <div className="flex items-center justify-center mb-1">
                        <Users className="w-4 h-4 text-[#4a4459] mr-1" />
                      </div>
                      <div className="text-sm font-semibold text-[#1c1b1d]">
                        {media.stats.avgViews}
                      </div>
                      <div className="text-xs text-[#625b71]">평균 노출</div>
                    </div>
                    <div className="text-center">
                      <div className="flex items-center justify-center mb-1">
                        <Monitor className="w-4 h-4 text-[#49454f] mr-1" />
                      </div>
                      <div className="text-sm font-semibold text-[#1c1b1d]">
                        {media.stats.priceRange}
                      </div>
                      <div className="text-xs text-[#625b71]">월 예산</div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Bottom CTA */}
      <div className="text-center pt-8">
        <p className="text-[#625b71] mb-4">원하는 매체 유형이 없으신가요?</p>
        <button
          onClick={() => handleMediaTypeSelect('all')}
          className="text-[#4f378a] hover:text-[#4a4459] font-medium underline underline-offset-4 hover:underline-offset-2 transition-all duration-200"
        >
          모든 매체 보기
        </button>
      </div>
    </div>
  );
}
