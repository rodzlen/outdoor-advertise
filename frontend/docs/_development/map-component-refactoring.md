# 지도 컴포넌트 리팩토링 가이드

## 📋 목차
1. [현황 분석](#현황-분석)
2. [문제점](#문제점)
3. [해결 방안](#해결-방안)
4. [새로운 아키텍처](#새로운-아키텍처)
5. [구현 계획](#구현-계획)
6. [마이그레이션 전략](#마이그레이션-전략)

## 현황 분석

### 현재 지도 컴포넌트 사용 현황

| 페이지 | 파일 경로 | 사용 방식 | 특징 |
|--------|----------|-----------|------|
| 미디어 리스트 | `/app/media-list/media-list-client.tsx` | `NaverMap` 직접 사용 | 다중 마커, 확대/축소 기능 |
| 미디어 상세 | `/app/media-detail/[id]/media-detail-client.tsx` | `NaverMap` 직접 사용 | 단일 마커, 확대/축소 기능 |
| AI 리포트 | `/app/campaign/ai-report/_components/map-view-section.tsx` | `MapViewSection` 래핑 | 카테고리 필터, 스토어 연동 |
| 캠페인 상세 | `/app/campaigns/[id]/_components/campaign-detail-content.tsx` | `MapViewSection` + `CampaignLayout.MapSection` | 중첩 래핑 |

### 핵심 컴포넌트
- **`NaverMap`**: 네이버 지도 API를 활용한 기본 지도 컴포넌트
- **`NaverMapScript`**: 네이버 지도 스크립트 로더
- **`MapViewSection`**: AI 리포트용 특화 컴포넌트
- **`CampaignLayout.MapSection`**: 캠페인 레이아웃 래퍼

## 문제점

### 1. 코드 중복
- 각 페이지마다 `isMapExpanded` state와 관련 로직 중복
- 지도 컨트롤 UI 중복 구현
- 마커 처리 로직 중복

### 2. 일관성 부족
- 페이지마다 다른 구현 패턴 사용
- 스타일링 방식 불일치
- 컴포넌트 계층 구조 혼재

### 3. 확장성 제한
- 새 기능 추가 시 모든 페이지 수정 필요
- 공통 기능 변경 시 파편화된 코드 수정
- 테스트 코드 작성 어려움

### 4. 유지보수성 저하
- 버그 수정 시 여러 곳 수정 필요
- 일관된 사용자 경험 보장 어려움

## 해결 방안

### 설계 원칙

1. **Composition over Inheritance (합성 우선)**
   - 상속보다 합성을 통한 기능 조합
   - 작은 단위의 컴포넌트를 조합하여 복잡한 기능 구현

2. **Single Responsibility Principle (단일 책임 원칙)**
   - 각 컴포넌트는 하나의 책임만 가짐
   - 지도 렌더링, 컨트롤, 오버레이 등 분리

3. **Open/Closed Principle (개방-폐쇄 원칙)**
   - 확장에는 열려있고 수정에는 닫혀있는 구조
   - Props와 Render Props를 통한 확장

4. **DRY (Don't Repeat Yourself)**
   - 공통 로직은 hooks로 추출
   - 재사용 가능한 컴포넌트 단위로 분리

## 새로운 아키텍처

### 디렉토리 구조

```
src/features/map/
├── components/
│   ├── base/                      # 기본 컴포넌트
│   │   ├── map-container.tsx      # 메인 컨테이너
│   │   ├── map-controls.tsx       # 컨트롤 UI (줌, 확대)
│   │   └── map-overlay.tsx        # 오버레이 레이어
│   │
│   ├── composites/                # 조합 컴포넌트
│   │   ├── expandable-map.tsx     # 확대/축소 가능 지도
│   │   ├── filterable-map.tsx     # 필터링 가능 지도
│   │   └── interactive-map.tsx    # 인터랙티브 지도
│   │
│   ├── specialized/               # 특화 컴포넌트
│   │   ├── media-list-map.tsx     # 미디어 리스트용
│   │   ├── media-detail-map.tsx   # 미디어 상세용
│   │   └── campaign-map.tsx       # 캠페인용
│   │
│   └── core/                      # 핵심 컴포넌트
│       ├── naver-map.tsx          # 네이버 지도 (기존 수정)
│       └── naver-map-script.tsx   # 스크립트 로더
│
├── hooks/                         # 커스텀 훅
│   ├── use-map-expand.ts          # 확대/축소 로직
│   ├── use-map-markers.ts         # 마커 관리
│   ├── use-map-filter.ts          # 필터링 로직
│   └── use-map-controls.ts        # 컨트롤 관리
│
├── types/                         # 타입 정의
│   └── index.ts
│
└── utils/                         # 유틸리티
    ├── marker-utils.ts            # 마커 관련 유틸
    └── map-utils.ts               # 지도 관련 유틸
```

### 컴포넌트 계층 구조

```
MapContainer (base)
  ├── MapControls (base)
  ├── NaverMap (core)
  └── MapOverlay (base)
      └── FilterPanel
      └── InfoWindow
```

### 주요 인터페이스

```typescript
// 기본 MapContainer Props
interface MapContainerProps {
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

  // 이벤트
  onExpand?: (isExpanded: boolean) => void

  // 커스터마이징 (Render Props)
  renderControls?: (props: ControlsRenderProps) => ReactNode
  renderOverlay?: (props: OverlayRenderProps) => ReactNode
}

// 마커 타입
interface MapMarker {
  id: string
  lat: number
  lng: number
  title?: string
  content?: string
  category?: string
  metadata?: Record<string, any>
}

// 컨트롤 Props
interface MapControlsProps {
  expandable?: boolean
  zoomable?: boolean
  isExpanded?: boolean
  onExpand?: () => void
  onZoomIn?: () => void
  onZoomOut?: () => void
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left'
}
```

## 구현 계획

### Phase 1: 기반 구축 (완료)
1. ✅ 현황 분석 문서 작성
2. ✅ 기본 컴포넌트 구현
   - ✅ `map-container.tsx`
   - ✅ `map-controls.tsx`
   - ✅ `map-overlay.tsx`
3. ✅ 핵심 hooks 구현
   - ✅ `use-map-expand.ts`
   - ✅ `use-map-markers.ts`
   - ✅ `use-map-filter.ts`

### Phase 2: 조합 컴포넌트 (완료)
1. ✅ 조합 컴포넌트 구현
   - ✅ `expandable-map.tsx`
   - ✅ `filterable-map.tsx`
2. ✅ 특화 컴포넌트 구현
   - ✅ `media-list-map.tsx`
   - ✅ `media-detail-map.tsx`
   - ✅ `campaign-map.tsx`

### Phase 3: 마이그레이션 (완료)
1. ✅ 기존 페이지 리팩토링
   - ✅ 미디어 리스트 페이지 (이미 적용)
   - ✅ 미디어 상세 페이지 (이미 적용)
   - ✅ AI 리포트 페이지 (CampaignMap 적용 완료)
   - ✅ 캠페인 상세 페이지 (MapViewSection 통해 적용)
2. ✅ Context API 통합
   - ✅ MapProvider/useMapContext로 인스턴스 관리
   - ✅ 줌 컨트롤 연결 완료
3. ✅ 문서화 완료

## 마이그레이션 전략

### 단계별 접근

#### Step 1: 병렬 개발
- 기존 코드 유지하면서 새 컴포넌트 개발
- 영향 없이 독립적으로 진행

#### Step 2: 점진적 교체
- 페이지별로 순차적으로 새 컴포넌트로 교체
- A/B 테스트 가능한 구조로 진행

#### Step 3: 레거시 제거
- 모든 페이지 마이그레이션 완료 후 기존 코드 제거
- 사용하지 않는 컴포넌트 정리

### 마이그레이션 예시

#### Before (기존 코드)
```tsx
// media-list-client.tsx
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

#### After (새 컴포넌트)
```tsx
// media-list-client.tsx
import { MediaListMap } from '@/features/map/components/specialized'

<MediaListMap
  media={mediaData}
  onMediaSelect={handleMediaSelect}
/>
```

### 하위 호환성 유지

1. **Props 호환성**
   - 기존 NaverMap props 유지
   - Deprecated 표시 후 점진적 제거

2. **동작 일관성**
   - 기존 UX 패턴 유지
   - 시각적 변경 최소화

3. **데이터 구조**
   - 기존 MapMarker 인터페이스 확장
   - Breaking change 방지

## 기대 효과

### 개발 생산성
- 📈 신규 기능 개발 시간 **50% 단축**
- 📈 코드 재사용률 **70% 향상**

### 유지보수성
- ✅ 단일 소스로 버그 수정
- ✅ 일관된 사용자 경험
- ✅ 테스트 커버리지 향상

### 확장성
- ✅ 새 지도 provider 추가 용이 (Google Maps, Kakao Map)
- ✅ 새 기능 추가 시 기존 코드 수정 불필요
- ✅ 플러그인 방식의 기능 확장

## 참고 자료

### 관련 문서
- [PLANNING.md](../PLANNING.md) - 프로젝트 아키텍처
- [네이버 지도 API 문서](https://navermaps.github.io/maps.js.ncp/docs/)

### 디자인 패턴
- [Compound Components Pattern](https://kentcdodds.com/blog/compound-components-with-react-hooks)
- [Render Props Pattern](https://react.dev/reference/react/cloneElement#passing-data-with-a-render-prop)
- [Custom Hooks Pattern](https://react.dev/learn/reusing-logic-with-custom-hooks)

## 체크리스트

### 구현 전 확인사항
- [ ] 네이버 지도 API 키 확인
- [ ] 디자인 시스템 가이드 확인
- [ ] 성능 요구사항 확인
- [ ] 브라우저 호환성 확인

### 구현 중 확인사항
- [ ] TypeScript 타입 안정성
- [ ] 접근성 (a11y) 준수
- [ ] 반응형 디자인 적용
- [ ] 성능 최적화 (React.memo, useMemo)

### 구현 후 확인사항
- [ ] 단위 테스트 작성
- [ ] E2E 테스트 작성
- [ ] Storybook 스토리 작성
- [ ] 사용 가이드 문서화