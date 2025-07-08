## FEATURE:

Kakao Map 정적 통합 - 더미 좌표 데이터를 활용한 지도 UI 구현 (서버 연동 없이)

## EXAMPLES:

### 1. Kakao Map 초기 설정
```tsx
// app/layout.tsx에 스크립트 추가
import Script from 'next/script'

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <Script 
          src={`//dapi.kakao.com/v2/maps/sdk.js?appkey=${process.env.NEXT_PUBLIC_KAKAO_APP_KEY}&libraries=services,clusterer&autoload=false`}
          strategy="beforeInteractive"
        />
      </body>
    </html>
  )
}
```

### 2. 지도 컴포넌트 구현
```tsx
// components/media/static-media-map.tsx
'use client'
import { Map, MapMarker, MarkerClusterer } from 'react-kakao-maps-sdk'
import { mockMediaLocations } from '@/lib/mock-data/locations'

export function StaticMediaMap({ category }: { category?: string }) {
  const [map, setMap] = useState<kakao.maps.Map>()
  const [selectedMedia, setSelectedMedia] = useState<MockMedia | null>(null)
  
  // 카테고리별 필터링
  const locations = category 
    ? mockMediaLocations.filter(m => m.category === category)
    : mockMediaLocations
  
  return (
    <div className="relative w-full h-[600px]">
      <Map
        center={{ lat: 37.566826, lng: 126.9786567 }}
        style={{ width: '100%', height: '100%' }}
        level={8}
        onCreate={setMap}
      >
        <MarkerClusterer
          averageCenter={true}
          minLevel={10}
        >
          {locations.map((location) => (
            <MapMarker
              key={location.id}
              position={location.coordinates}
              image={{
                src: `/markers/${location.category.toLowerCase()}.png`,
                size: { width: 35, height: 35 }
              }}
              onClick={() => setSelectedMedia(location)}
            />
          ))}
        </MarkerClusterer>
      </Map>
      
      {selectedMedia && (
        <MediaInfoOverlay 
          media={selectedMedia}
          onClose={() => setSelectedMedia(null)}
        />
      )}
      
      <MapControls map={map} />
    </div>
  )
}
```

### 3. 더미 위치 데이터 생성
```typescript
// lib/mock-data/locations.ts
export const mockMediaLocations = [
  // 전광판 - 주요 지역별로 분포
  ...generateBillboards(),
  // 지하철 - 호선별로 분포
  ...generateSubwayStations(),
  // 버스정류장 - 주요 도로변
  ...generateBusStops(),
  // 아파트 - 주거 밀집 지역
  ...generateApartments()
]

function generateBillboards() {
  const areas = [
    { name: '강남역', lat: 37.497942, lng: 127.027619 },
    { name: '신촌', lat: 37.555946, lng: 126.936857 },
    { name: '홍대', lat: 37.554474, lng: 126.923806 },
    { name: '명동', lat: 37.563514, lng: 126.983362 },
    { name: '잠실', lat: 37.513131, lng: 127.100110 }
  ]
  
  return areas.map((area, idx) => ({
    id: `billboard-${idx + 1}`,
    category: 'BILLBOARD',
    name: `${area.name} 대형 전광판`,
    coordinates: { lat: area.lat, lng: area.lng },
    address: `서울특별시 ${area.name}`,
    price: 3000000 + Math.random() * 5000000,
    specs: {
      size: '15m x 10m',
      visibility: `일 평균 ${Math.floor(10 + Math.random() * 90)}만명`
    }
  }))
}
```

### 4. 지도 컨트롤 UI
```tsx
// components/media/map-controls.tsx
export function MapControls({ map }: { map?: kakao.maps.Map }) {
  const [searchKeyword, setSearchKeyword] = useState('')
  
  const handleSearch = () => {
    if (!map || !searchKeyword) return
    
    const ps = new kakao.maps.services.Places()
    ps.keywordSearch(searchKeyword, (data, status) => {
      if (status === kakao.maps.services.Status.OK) {
        const bounds = new kakao.maps.LatLngBounds()
        data.forEach(place => {
          bounds.extend(new kakao.maps.LatLng(Number(place.y), Number(place.x)))
        })
        map.setBounds(bounds)
      }
    })
  }
  
  const moveToCurrentLocation = () => {
    if (navigator.geolocation && map) {
      navigator.geolocation.getCurrentPosition((position) => {
        const lat = position.coords.latitude
        const lng = position.coords.longitude
        map.setCenter(new kakao.maps.LatLng(lat, lng))
        map.setLevel(3)
      })
    }
  }
  
  return (
    <div className="absolute top-4 left-4 z-10 space-y-2">
      <div className="bg-white rounded-lg shadow-lg p-4">
        <Input
          placeholder="지역으로 검색..."
          value={searchKeyword}
          onChange={(e) => setSearchKeyword(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
        />
      </div>
      
      <Button 
        onClick={moveToCurrentLocation}
        size="sm"
        variant="secondary"
        className="bg-white"
      >
        <LocateIcon className="w-4 h-4 mr-1" />
        내 위치
      </Button>
    </div>
  )
}
```

## DOCUMENTATION:

### 필수 참조 문서:
- **react-kakao-maps-sdk**: https://react-kakao-maps-sdk.jaeseokim.dev/
- **Kakao Map API**: https://apis.map.kakao.com/web/documentation/

### 필요한 패키지:
```bash
npm install react-kakao-maps-sdk
```

## OTHER CONSIDERATIONS:

### 구현 필요 사항:

1. **환경 변수 설정**
   - `NEXT_PUBLIC_KAKAO_APP_KEY` 추가
   - Kakao Developers에서 앱 생성 및 키 발급

2. **마커 이미지 준비**
   - `/public/markers/billboard.png`
   - `/public/markers/subway.png`
   - `/public/markers/bus_stop.png`
   - `/public/markers/apartment.png`

3. **지도 기능 구현**
   - 클러스터링 (이미 예시에 포함)
   - 커스텀 오버레이 (매체 정보 표시)
   - 지도 타입 변경 (일반/위성)
   - 줌 컨트롤

4. **인터랙션 개선**
   - 마커 호버 효과
   - 부드러운 지도 이동
   - 로딩 상태 표시

### 성능 최적화:
- 뷰포트 기반 마커 렌더링
- 디바운싱된 검색
- 지도 인스턴스 재사용
- 이미지 프리로딩

### 더미 데이터 확장:
- 서울 전체 지역 커버
- 실제와 유사한 분포
- 매체별 특성 반영
- 가격 및 스펙 다양화