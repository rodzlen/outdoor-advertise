'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { MapPin, DollarSign, Monitor } from 'lucide-react';

interface MediaFiltersProps {
  filters: {
    location: string;
    priceRange: string;
    mediaType: string;
  };
  onFiltersChange: (filters: MediaFiltersProps['filters']) => void;
}

export function MediaFilters({ filters, onFiltersChange }: MediaFiltersProps) {
  const updateFilter = (key: string, value: string) => {
    onFiltersChange({
      ...filters,
      [key]: value,
    });
  };

  const clearFilters = () => {
    onFiltersChange({
      location: '',
      priceRange: '',
      mediaType: '',
    });
  };

  return (
    <div className="space-y-6">
      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg font-semibold text-[#1c1b1d]">
            필터
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Location Filter */}
          <div>
            <label className="text-sm font-medium text-[#1c1b1d] mb-3 flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              지역
            </label>
            <Select
              value={filters.location}
              onValueChange={(value) => updateFilter('location', value)}
            >
              <SelectTrigger className="rounded-xl border-gray-200">
                <SelectValue placeholder="지역 선택" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="gangnam">강남구</SelectItem>
                <SelectItem value="seocho">서초구</SelectItem>
                <SelectItem value="mapo">마포구</SelectItem>
                <SelectItem value="jongno">종로구</SelectItem>
                <SelectItem value="jung">중구</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Media Type Filter */}
          <div>
            <label className="text-sm font-medium text-[#1c1b1d] mb-3 flex items-center gap-2">
              <Monitor className="w-4 h-4" />
              매체 유형
            </label>
            <Select
              value={filters.mediaType}
              onValueChange={(value) => updateFilter('mediaType', value)}
            >
              <SelectTrigger className="rounded-xl border-gray-200">
                <SelectValue placeholder="매체 유형 선택" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="digital-billboard">디지털 빌보드</SelectItem>
                <SelectItem value="subway">지하철 광고</SelectItem>
                <SelectItem value="bus-stop">버스정류장</SelectItem>
                <SelectItem value="elevator">엘리베이터</SelectItem>
                <SelectItem value="building">건물 간판</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Price Range Filter */}
          <div>
            <label className="text-sm font-medium text-[#1c1b1d] mb-3 flex items-center gap-2">
              <DollarSign className="w-4 h-4" />
              가격 범위 (월)
            </label>
            <Select
              value={filters.priceRange}
              onValueChange={(value) => updateFilter('priceRange', value)}
            >
              <SelectTrigger className="rounded-xl border-gray-200">
                <SelectValue placeholder="가격 범위 선택" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0-100">100만원 이하</SelectItem>
                <SelectItem value="100-300">100-300만원</SelectItem>
                <SelectItem value="300-500">300-500만원</SelectItem>
                <SelectItem value="500-1000">500-1000만원</SelectItem>
                <SelectItem value="1000+">1000만원 이상</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Clear Filters */}
          <Button
            variant="outline"
            onClick={clearFilters}
            className="w-full rounded-xl bg-white hover:bg-[#f8f1f6] border-gray-200"
          >
            필터 초기화
          </Button>
        </CardContent>
      </Card>

      {/* Popular Locations */}
      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg font-semibold text-[#1c1b1d]">
            인기 지역
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {['강남역', '홍대입구', '명동', '잠실', '신촌'].map((location) => (
              <Button
                key={location}
                variant="ghost"
                className="w-full justify-start h-10 text-[#625b71] hover:text-[#4f378a] hover:bg-[#f8f1f6]"
                onClick={() => updateFilter('location', location)}
              >
                {location}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
