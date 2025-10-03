'use client'

import { MapContainer } from '../base/map-container'
import { MapOverlay } from '../base/map-overlay'
import { NaverMap } from '../core/naver-map'
import { useMapFilter } from '@/components/map/hooks/use-map-filter'
import { useMapExpand } from '@/components/map/hooks/use-map-expand'
import type { MapMarker, MapCenter } from '@/components/map/types'
import { cn } from '@/lib/utils'

interface FilterableMapProps {
  markers: MapMarker[]
  categories?: string[]
  center?: MapCenter
  zoom?: number
  height?: string
  className?: string
  onMarkerClick?: (marker: MapMarker) => void
  expandable?: boolean
  showCategoryFilter?: boolean
}

/**
 * 필터링 가능한 지도 컴포넌트
 * 카테고리별 필터링 기능을 제공하는 지도
 *
 * @example
 * ```tsx
 * <FilterableMap
 *   markers={markers}
 *   categories={['outdoor', 'indoor', 'digital']}
 *   onMarkerClick={handleMarkerClick}
 * />
 * ```
 */
export function FilterableMap({
  markers,
  categories: customCategories,
  center,
  zoom,
  height = '500px',
  className,
  onMarkerClick,
  expandable = false,
  showCategoryFilter = true,
}: FilterableMapProps) {
  const { isExpanded, toggleExpand } = useMapExpand()
  const { filteredMarkers, selectedCategory, setCategory, categories } = useMapFilter({
    markers,
    categories: customCategories,
  })

  return (
    <MapContainer
      expandable={expandable}
      showControls
      height={height}
      isExpanded={isExpanded}
      onExpand={expandable ? toggleExpand : undefined}
      className={className}
      renderOverlay={() => showCategoryFilter && categories.length > 1 && (
        <MapOverlay position="top">
          <CategoryFilter
            categories={categories}
            selectedCategory={selectedCategory}
            onCategoryChange={setCategory}
          />
        </MapOverlay>
      )}
    >
      <NaverMap
        markers={filteredMarkers}
        center={center}
        zoom={zoom}
        onMarkerClick={onMarkerClick}
        showControls={false}  // MapContainer에서 처리하므로 비활성화
        width="100%"
        height="100%"
      />
    </MapContainer>
  )
}

/**
 * 카테고리 필터 컴포넌트
 */
interface CategoryFilterProps {
  categories: string[]
  selectedCategory: string
  onCategoryChange: (category: string) => void
}

function CategoryFilter({
  categories,
  selectedCategory,
  onCategoryChange,
}: CategoryFilterProps) {
  return (
    <div className="bg-white rounded-lg shadow-md p-2 flex gap-2 flex-wrap">
      {categories.map(category => (
        <button
          key={category}
          onClick={() => onCategoryChange(category)}
          className={cn(
            'px-3 py-1.5 rounded-md text-sm font-medium transition-colors',
            selectedCategory === category
              ? 'bg-blue-500 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          )}
        >
          {category === 'all' ? '전체' : category}
        </button>
      ))}
    </div>
  )
}