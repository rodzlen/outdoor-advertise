import { ReactNode } from 'react'

/**
 * 지도 마커 인터페이스
 */
export interface MapMarker {
  id: string
  lat: number
  lng: number
  title?: string
  content?: string
  category?: string
  exposureInfo?: string
  price?: string
  imageUrl?: string
  detailUrl?: string
  address?: string
  metadata?: Record<string, any>
}

/**
 * 지도 중심점 인터페이스
 */
export interface MapCenter {
  lat: number
  lng: number
}

/**
 * 지도 컨테이너 Props
 */
export interface MapContainerProps {
  // 기본 설정
  children: ReactNode
  className?: string

  // 기능 플래그
  expandable?: boolean
  filterable?: boolean
  showControls?: boolean

  // 레이아웃
  layout?: 'default' | 'compact' | 'fullscreen'
  expandedLayout?: 'fullscreen' | 'modal'
  height?: string

  // 상태
  isExpanded?: boolean

  // 이벤트
  onExpand?: (isExpanded: boolean) => void

  // 커스터마이징 (Render Props)
  renderControls?: (props: ControlsRenderProps) => ReactNode
  renderOverlay?: (props: OverlayRenderProps) => ReactNode
}

/**
 * 컨트롤 렌더 Props
 */
export interface ControlsRenderProps {
  isExpanded: boolean
  onExpand: () => void
  onZoomIn: () => void
  onZoomOut: () => void
}

/**
 * 오버레이 렌더 Props
 */
export interface OverlayRenderProps {
  isExpanded: boolean
  markers: MapMarker[]
  selectedMarker?: MapMarker
}

/**
 * 지도 컨트롤 Props
 */
export interface MapControlsProps {
  expandable?: boolean
  zoomable?: boolean
  isExpanded?: boolean
  onExpand?: () => void
  onZoomIn?: () => void
  onZoomOut?: () => void
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left'
  className?: string
}

/**
 * 지도 오버레이 Props
 */
export interface MapOverlayProps {
  children?: ReactNode
  className?: string
  position?: 'top' | 'bottom' | 'left' | 'right' | 'center'
}

/**
 * 확대/축소 훅 옵션
 */
export interface UseMapExpandOptions {
  defaultExpanded?: boolean
  onExpand?: (isExpanded: boolean) => void
}

/**
 * 확대/축소 훅 반환값
 */
export interface UseMapExpandReturn {
  isExpanded: boolean
  toggleExpand: () => void
  setExpanded: (expanded: boolean) => void
}

/**
 * 마커 관리 훅 옵션
 */
export interface UseMapMarkersOptions<T = any> {
  data: T[]
  transform?: (item: T) => MapMarker
}

/**
 * 마커 관리 훅 반환값
 */
export interface UseMapMarkersReturn {
  markers: MapMarker[]
  selectedMarker?: MapMarker
  selectMarker: (marker: MapMarker) => void
  clearSelection: () => void
}

/**
 * 필터링 훅 옵션
 */
export interface UseMapFilterOptions {
  markers: MapMarker[]
  categories?: string[]
  defaultCategory?: string
}

/**
 * 필터링 훅 반환값
 */
export interface UseMapFilterReturn {
  filteredMarkers: MapMarker[]
  selectedCategory: string
  setCategory: (category: string) => void
  categories: string[]
}
