'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LocationBreadcrumb } from '@/components/media/location-breadcrumb';
import { DistrictFilter } from '@/components/media/district-filter';

interface CategorySpecificFiltersProps {
  categoryFilters: {
    locationPath: string[];
    selectedDistrict: string;
  };
  onCategoryFiltersChange: (
    filters: CategorySpecificFiltersProps['categoryFilters'],
  ) => void;
}

export function CategorySpecificFilters({
  categoryFilters,
  onCategoryFiltersChange,
}: CategorySpecificFiltersProps) {
  const updateLocationPath = (path: string[]) => {
    onCategoryFiltersChange({
      ...categoryFilters,
      locationPath: path,
    });
  };

  const updateSelectedDistrict = (district: string) => {
    onCategoryFiltersChange({
      ...categoryFilters,
      selectedDistrict: district,
    });
  };

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg font-semibold text-[#1c1b1d]">
          지역 필터
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <h4 className="text-sm font-medium text-[#1c1b1d] mb-3">위치 경로</h4>
          <LocationBreadcrumb
            locationPath={categoryFilters.locationPath}
            onLocationChange={updateLocationPath}
          />
        </div>

        <div>
          <h4 className="text-sm font-medium text-[#1c1b1d] mb-3">
            구/군 선택
          </h4>
          <DistrictFilter
            selectedDistrict={categoryFilters.selectedDistrict}
            onDistrictChange={updateSelectedDistrict}
          />
        </div>
      </CardContent>
    </Card>
  );
}
