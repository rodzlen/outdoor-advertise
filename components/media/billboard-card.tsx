'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Heart, MapPin, Eye, Monitor, Zap } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';

interface BillboardCardProps {
  billboard: {
    id: string;
    title: string;
    location: string;
    price: string;
    image: string;
    district: string;
    featured: boolean;
    category: string;
    specs: {
      size: string;
      resolution: string;
      dailyViews: string;
    };
  };
  isFavorite: boolean;
  onToggleFavorite: () => void;
}

export function BillboardCard({
  billboard,
  isFavorite,
  onToggleFavorite,
}: BillboardCardProps) {
  const router = useRouter();

  const getCategoryBadge = () => {
    switch (billboard.category) {
      case 'digital-billboard':
        return '전광판';
      case 'subway':
        return '지하철';
      case 'bus-stop':
        return '버스정류장';
      case 'elevator':
        return '엘리베이터';
      default:
        return billboard.district + '구';
    }
  };

  const handleCardClick = () => {
    if (billboard.category === 'digital-billboard') {
      // Navigate to detail page for digital billboards
      router.push(`/media/billboard/${billboard.id}`);
    } else {
      // For other categories, you could implement different detail pages
      console.log('Detail page for', billboard.category, 'not implemented yet');
    }
  };

  return (
    <Card
      className="group cursor-pointer border-0 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden bg-white"
      onClick={handleCardClick}
    >
      <div className="relative">
        <Image
          src={billboard.image}
          alt={billboard.title}
          width={400}
          height={300}
          className="w-full h-48 object-cover rounded-t-xl"
        />
        <Button
          variant="ghost"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite();
          }}
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/80 hover:bg-white backdrop-blur-sm"
        >
          <Heart
            className={`w-4 h-4 ${
              isFavorite ? 'fill-red-500 text-red-500' : 'text-gray-600'
            }`}
          />
        </Button>
        {billboard.featured && (
          <Badge className="absolute top-3 left-3 bg-[#4f378a] hover:bg-[#4a4459] text-white">
            추천
          </Badge>
        )}
      </div>

      <CardContent className="p-5">
        <div className="space-y-4">
          {/* Title and Location */}
          <div>
            <h3 className="font-semibold text-lg text-[#1c1b1d] group-hover:text-[#4f378a] transition-colors line-clamp-1">
              {billboard.title}
            </h3>
            <div className="flex items-center gap-1 mt-1">
              <MapPin className="w-4 h-4 text-[#625b71]" />
              <span className="text-sm text-[#625b71] line-clamp-1">
                {billboard.location}
              </span>
            </div>
          </div>

          {/* Specs */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="flex items-center gap-1">
              <Monitor className="w-3 h-3 text-[#4f378a]" />
              <span className="text-[#625b71]">{billboard.specs.size}</span>
            </div>
            <div className="flex items-center gap-1">
              <Zap className="w-3 h-3 text-[#4a4459]" />
              <span className="text-[#625b71]">
                {billboard.specs.resolution}
              </span>
            </div>
            <div className="flex items-center gap-1 col-span-2">
              <Eye className="w-3 h-3 text-[#49454f]" />
              <span className="text-[#625b71]">
                일 평균 {billboard.specs.dailyViews} 노출
              </span>
            </div>
          </div>

          {/* Price */}
          <div className="pt-2 border-t border-gray-100">
            <div className="flex items-center justify-between">
              <span className="font-bold text-lg text-[#4f378a]">
                {billboard.price}
              </span>
              <Badge
                variant="secondary"
                className="bg-[#f8f1f6] text-[#4a4459] text-xs"
              >
                {getCategoryBadge()}
              </Badge>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
