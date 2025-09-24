# 지도 컴포넌트 사용 가이드

## 🚀 Quick Start

### 1. 미디어 리스트 페이지 (여러 마커)

```tsx
import { MediaListMap } from '@/features/map/components'

function MediaListPage() {
  const mediaData = [
    {
      media_id: 1,
      name: '강남역 1번 출구',
      latitude: 37.4979,
      longitude: 127.0276,
      media_types: [{ name: 'outdoor' }],
      daily_impressions: 50000,
      price: 1000000,
      images: [{ image_url: '/image1.jpg' }],
    },
    // ... more media
  ]

  const handleMediaSelect = (mediaId: number) => {
    // 미디어 상세 페이지로 이동
    router.push(`/media-detail/${mediaId}`)
  }

  return (
    <MediaListMap
      media={mediaData}
      onMediaSelect={handleMediaSelect}
    />
  )
}
```

### 2. 미디어 상세 페이지 (단일 마커)

```tsx
import { MediaDetailMap } from '@/features/map/components'

function MediaDetailPage({ media }) {
  return (
    <div>
      <h1>{media.name}</h1>
      <MediaDetailMap media={media} />
    </div>
  )
}
```

### 3. 캠페인 페이지 (필터링 기능)

```tsx
import { CampaignMap } from '@/features/map/components'

function CampaignPage({ report }) {
  return (
    <CampaignMap
      report={report}
      onMediaSelect={(mediaId) => console.log(mediaId)}
    />
  )
}
```

## 🎯 고급 사용법

### 커스텀 컨트롤 렌더링

```tsx
import { MapContainer, NaverMap } from '@/features/map/components'

function CustomMap() {
  return (
    <MapContainer
      expandable
      showControls
      renderControls={({ isExpanded, onExpand, onZoomIn, onZoomOut }) => (
        <div className="custom-controls">
          <button onClick={onExpand}>
            {isExpanded ? '축소' : '확대'}
          </button>
          <button onClick={onZoomIn}>+</button>
          <button onClick={onZoomOut}>-</button>
        </div>
      )}
    >
      <NaverMap markers={markers} />
    </MapContainer>
  )
}
```

### 커스텀 오버레이 추가

```tsx
import { MapContainer, MapOverlay, NaverMap } from '@/features/map/components'

function MapWithOverlay() {
  return (
    <MapContainer>
      <NaverMap markers={markers} />
      <MapOverlay position="top">
        <SearchBar />
      </MapOverlay>
      <MapOverlay position="bottom">
        <MediaInfo />
      </MapOverlay>
    </MapContainer>
  )
}
```

### 필터링 가능한 지도

```tsx
import { FilterableMap } from '@/features/map/components'

function FilterMap() {
  const markers = [
    { id: '1', lat: 37.5, lng: 127.0, category: 'outdoor' },
    { id: '2', lat: 37.51, lng: 127.01, category: 'indoor' },
    { id: '3', lat: 37.49, lng: 127.02, category: 'digital' },
  ]

  return (
    <FilterableMap
      markers={markers}
      categories={['outdoor', 'indoor', 'digital']}
      expandable
      showCategoryFilter
    />
  )
}
```

## 🪝 Custom Hooks 사용법

### useMapExpand - 확대/축소 상태 관리

```tsx
import { useMapExpand } from '@/features/map/hooks'

function MyComponent() {
  const { isExpanded, toggleExpand, setExpanded } = useMapExpand({
    defaultExpanded: false,
    onExpand: (expanded) => {
      console.log('Map expanded:', expanded)
    },
  })

  return (
    <div>
      <button onClick={toggleExpand}>
        {isExpanded ? '축소' : '확대'}
      </button>
      <button onClick={() => setExpanded(false)}>
        닫기
      </button>
    </div>
  )
}
```

### useMapMarkers - 마커 관리

```tsx
import { useMapMarkers } from '@/features/map/hooks'

function MyMapComponent({ data }) {
  const { markers, selectedMarker, selectMarker, clearSelection } = useMapMarkers({
    data: data,
    transform: (item) => ({
      id: item.id,
      lat: item.location.lat,
      lng: item.location.lng,
      title: item.name,
    }),
  })

  return (
    <>
      <NaverMap
        markers={markers}
        onMarkerClick={selectMarker}
      />
      {selectedMarker && (
        <div>
          선택된 마커: {selectedMarker.title}
          <button onClick={clearSelection}>선택 해제</button>
        </div>
      )}
    </>
  )
}
```

### useMapFilter - 마커 필터링

```tsx
import { useMapFilter } from '@/features/map/hooks'

function FilteredMap({ allMarkers }) {
  const {
    filteredMarkers,
    selectedCategory,
    setCategory,
    categories,
  } = useMapFilter({
    markers: allMarkers,
    defaultCategory: 'all',
  })

  return (
    <>
      <div>
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={selectedCategory === cat ? 'active' : ''}
          >
            {cat}
          </button>
        ))}
      </div>
      <NaverMap markers={filteredMarkers} />
    </>
  )
}
```

## 📦 컴포넌트 구조

```
features/map/
├── components/
│   ├── base/               # 기본 빌딩 블록
│   │   ├── MapContainer    # 컨테이너
│   │   ├── MapControls     # 컨트롤 버튼
│   │   └── MapOverlay      # 오버레이
│   │
│   ├── composites/         # 조합 컴포넌트
│   │   ├── ExpandableMap   # 확대/축소 지도
│   │   └── FilterableMap   # 필터링 지도
│   │
│   ├── specialized/        # 특화 컴포넌트
│   │   ├── MediaListMap    # 미디어 리스트용
│   │   ├── MediaDetailMap  # 미디어 상세용
│   │   └── CampaignMap     # 캠페인용
│   │
│   └── core/              # 핵심 컴포넌트
│       └── NaverMap       # 네이버 지도
│
├── hooks/                 # 커스텀 훅
│   ├── useMapExpand       # 확대/축소
│   ├── useMapMarkers      # 마커 관리
│   └── useMapFilter       # 필터링
│
└── types/                 # 타입 정의
```

## 🔄 마이그레이션 가이드

### Before (기존 코드)

```tsx
// 기존 방식 - 중복된 로직
const [isMapExpanded, setIsMapExpanded] = useState(false)

<div className={`${isMapExpanded ? 'h-[calc(100vh-200px)]' : ''}`}>
  <NaverMap
    markers={mapMarkers}
    onMarkerClick={handleMarkerClick}
    showControls={true}
    onExpand={() => setIsMapExpanded(!isMapExpanded)}
    isExpanded={isMapExpanded}
  />
</div>
```

### After (새 컴포넌트)

```tsx
// 새 방식 - 간단하고 재사용 가능
import { MediaListMap } from '@/features/map/components'

<MediaListMap
  media={mediaData}
  onMediaSelect={handleMediaSelect}
/>
```

## ⚙️ Props 참조

### MediaListMap

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| media | Media[] | required | 미디어 데이터 배열 |
| onMediaSelect | (id: number) => void | - | 미디어 선택 핸들러 |
| className | string | - | 추가 CSS 클래스 |

### MediaDetailMap

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| media | MediaDetail | required | 미디어 상세 데이터 |
| className | string | - | 추가 CSS 클래스 |

### CampaignMap

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| report | CampaignReport | required | 캠페인 리포트 데이터 |
| onMediaSelect | (id: string) => void | - | 미디어 선택 핸들러 |
| className | string | - | 추가 CSS 클래스 |

## 🎨 스타일링

모든 컴포넌트는 Tailwind CSS 클래스를 지원합니다:

```tsx
<MediaListMap
  media={data}
  className="border-2 border-blue-500 rounded-xl shadow-lg"
/>
```

## 🚧 주의사항

1. **네이버 지도 API 키**: 환경 변수에 `NEXT_PUBLIC_NAVER_MAP_CLIENT_ID` 설정 필요
2. **SSR**: 모든 지도 컴포넌트는 `'use client'` 지시어 필요
3. **성능**: 많은 마커(100개 이상)를 표시할 때는 클러스터링 고려

## 📝 체크리스트

- [ ] 네이버 지도 API 키 설정
- [ ] 기존 코드를 새 컴포넌트로 마이그레이션
- [ ] 타입 정의 확인
- [ ] 테스트 작성