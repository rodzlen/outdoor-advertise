# Media Detail Client 리팩토링 계획

## 📋 개요

**대상 파일**: `frontend/src/app/media-detail/[id]/media-detail-client.tsx`
**현재 라인 수**: 603 lines
**목표 라인 수**: 100-150 lines
**예상 개선율**: 약 75% 코드 감소

---

## 🔍 리팩토링 제안

### 1. **컴포넌트 분리** (가장 효과적)

**분리 가능한 컴포넌트들**:

#### `ImageGallery` 컴포넌트
- **위치**: lines 273-323
- **책임**: 이미지 갤러리 표시 및 네비게이션
- **Props**: `images`, `currentIndex`, `onPrev`, `onNext`, `mediaName`
- **예상 라인 수**: ~60 lines

#### `MediaInfo` 컴포넌트
- **위치**: lines 354-396
- **책임**: 매체 정보 헤더 및 액션 버튼
- **Props**: `media`, `isBookmarked`, `onToggleBookmark`, `onShare`, `onShowDetail`
- **예상 라인 수**: ~50 lines

#### `DeliveryOptions` 컴포넌트
- **위치**: lines 399-453
- **책임**: 송출 방식/매체 선택 UI
- **Props**: `isSubway`, `deliveryOptions`, `subwayOptions`, `selectedOption`, `selectedSubwayOptions`, `onSelectOption`, `onToggleSubwayOption`, `formatPrice`
- **예상 라인 수**: ~70 lines

#### `DurationSelector` 컴포넌트
- **위치**: lines 456-475
- **책임**: 기간 선택 UI
- **Props**: `duration`, `onIncrease`, `onDecrease`
- **예상 라인 수**: ~30 lines

#### `FloatingCTA` 컴포넌트
- **위치**: lines 483-506
- **책임**: 하단 고정 CTA (가격 표시 및 캠페인 추가 버튼)
- **Props**: `totalPrice`, `onAddToCampaign`, `formatPrice`
- **예상 라인 수**: ~35 lines

#### `DetailModal` 컴포넌트
- **위치**: lines 509-563
- **책임**: 광고 상세 정보 모달
- **Props**: `isOpen`, `onClose`, `mediaSpecs` (상세 정보 데이터)
- **예상 라인 수**: ~70 lines

---

### 2. **커스텀 훅 추출**

**분리 가능한 로직**:

#### `useMediaData` 훅
- **위치**: lines 41-137
- **책임**: API 데이터 가져오기 및 Media 타입으로 변환
- **반환값**: `{ media, isLoading, error }`
- **예상 라인 수**: ~80 lines

#### `useImageGallery` 훅
- **위치**: lines 49, 190-196
- **책임**: 이미지 갤러리 상태 관리
- **반환값**: `{ currentImageIndex, handlePrev, handleNext }`
- **예상 라인 수**: ~20 lines

#### `useOptionSelection` 훅
- **위치**: lines 50-70, 230-239
- **책임**: 옵션 선택 로직 (단일/다중 선택)
- **반환값**: `{ selectedOption, selectedSubwayOptions, setSelectedOption, toggleSubwayOption }`
- **예상 라인 수**: ~40 lines

#### `useModalState` 훅
- **위치**: lines 53-56
- **책임**: 여러 모달의 상태 관리
- **반환값**: `{ modalStates, openModal, closeModal }`
- **예상 라인 수**: ~25 lines

---

### 3. **유틸리티 함수 분리**

**독립 함수들**:

#### `formatPrice` 함수
- **위치**: lines 172-183
- **책임**: 숫자를 한국어 가격 형식으로 변환
- **시그니처**: `(price: number) => string`
- **파일**: `utils/format-price.ts`

#### `validateImageUrl` 함수
- **위치**: lines 143-154
- **책임**: 이미지 URL 유효성 검증
- **시그니처**: `(url: string | undefined) => boolean`
- **파일**: `utils/validate-image.ts`

#### `transformApiData` 함수
- **위치**: lines 107-137
- **책임**: API 응답 데이터를 Media 타입으로 변환
- **시그니처**: `(apiData: BillboardAdResponse) => Media`
- **파일**: `utils/transform-api-data.ts`

---

### 4. **타입 정의 분리**

**별도 파일로 이동**:

```typescript
// types/media-detail.types.ts

export interface DeliveryOption {
  id: string
  name: string
  description: string
  price: number
  priceUnit: 'day' | 'week' | 'month'
}

export interface SubwayMediaOption {
  id: string
  name: string  // "B1", "B2", "B3" 등
  location: string  // "대합실", "승강장", "환승통로" 등
  price: number
  priceUnit: 'day' | 'week' | 'month'
}

export interface MediaDetailClientProps {
  mediaId: string
}
```

---

### 5. **상수 분리**

**별도 constants 파일로 이동**:

```typescript
// constants/media-detail.constants.ts

export const DEFAULT_MEDIA_DESCRIPTION =
  '테헤란로와 영동대로가 교차하는 삼성역 사거리에 위치, 하루 약 100만 명의 유동인구가 오가는 독보적인 입지를 자랑합니다. 강남 비즈니스 중심지에서 최고의 광고 효과를 경험하세요.'

export const PRICE_UNIT_MAP = {
  month: '월',
  week: '주',
  day: '일',
} as const

export const MEDIA_SPECIFICATIONS = {
  screenSize: '화면 크기: 100m² (가로 20m × 세로 5m)',
  resolution: '해상도: 4K UHD (3840 × 2160)',
  location: '위치: 삼성역 2번 출구 정면',
  visibility: '가시거리: 500m',
  // ... 기타 사양 정보
}
```

---

## 📁 제안 폴더 구조

```
media-detail/[id]/
├── media-detail-client.tsx (메인 컴포넌트, 100-150 lines)
├── _source/
│   ├── components/
│   │   ├── ImageGallery.tsx
│   │   ├── MediaInfo.tsx
│   │   ├── DeliveryOptions.tsx
│   │   ├── DurationSelector.tsx
│   │   ├── FloatingCTA.tsx
│   │   └── DetailModal.tsx
│   ├── hooks/
│   │   ├── use-media-data.ts
│   │   ├── use-image-gallery.ts
│   │   ├── use-option-selection.ts
│   │   └── use-modal-state.ts
│   ├── utils/
│   │   ├── format-price.ts
│   │   ├── validate-image.ts
│   │   └── transform-api-data.ts
│   ├── types/
│   │   └── media-detail.types.ts
│   └── constants/
│       └── media-detail.constants.ts
```

---

## 🎯 단계별 실행 계획

### **Phase 1: 기초 작업** (즉시 효과)

**우선순위**: High
**예상 시간**: 1-2시간

1. ✅ **타입 정의 분리**
   - `types/media-detail.types.ts` 생성
   - 인터페이스 이동 및 export

2. ✅ **유틸리티 함수 분리**
   - `utils/format-price.ts` 생성
   - `utils/validate-image.ts` 생성
   - 단위 테스트 작성 권장

3. ✅ **상수 분리**
   - `constants/media-detail.constants.ts` 생성
   - 하드코딩된 값들 이동

### **Phase 2: 컴포넌트 분리** (중간 효과)

**우선순위**: High
**예상 시간**: 3-4시간

4. ✅ **ImageGallery 컴포넌트 분리**
   - 가장 독립적인 컴포넌트
   - Props 인터페이스 정의
   - 이미지 처리 로직 포함

5. ✅ **FloatingCTA 컴포넌트 분리**
   - 레이아웃에 독립적
   - 간단한 Props 구조

6. ✅ **DeliveryOptions 컴포넌트 분리**
   - 복잡한 선택 로직 캡슐화
   - 지하철/일반 매체 분기 처리

### **Phase 3: 커스텀 훅 분리** (코드 품질 향상)

**우선순위**: Medium
**예상 시간**: 2-3시간

7. ✅ **useMediaData 훅 분리**
   - API 호출 및 데이터 변환 로직
   - `transform-api-data` 유틸 활용

8. ✅ **useOptionSelection 훅 분리**
   - 옵션 선택 상태 관리
   - 초기값 설정 로직 포함

9. ✅ **useModalState 훅 분리**
   - 여러 모달 상태 통합 관리
   - 열기/닫기 헬퍼 함수 제공

### **Phase 4: 마무리 작업** (완성도)

**우선순위**: Medium
**예상 시간**: 2-3시간

10. ✅ **나머지 컴포넌트 분리**
    - MediaInfo
    - DurationSelector
    - DetailModal

11. ✅ **메인 컴포넌트 정리**
    - 분리된 컴포넌트/훅 import
    - Props drilling 최소화
    - 코드 리뷰 및 테스트

---

## 💡 추가 개선 사항

### **Performance 최적화**

#### Memoization 적용
```typescript
// 계산 비용이 높은 값들 memoization
const totalPrice = useMemo(() =>
  isSubway
    ? selectedSubwayOptions.reduce((sum, opt) => sum + opt.price, 0) * duration
    : currentOption.price * duration,
  [isSubway, selectedSubwayOptions, currentOption, duration]
)

const displayImages = useMemo(() =>
  media.images && media.images.length > 0
    ? media.images.filter(validateImageUrl)
    : media.imageUrl && validateImageUrl(media.imageUrl)
      ? [media.imageUrl]
      : [],
  [media.images, media.imageUrl]
)
```

#### Callback 최적화
```typescript
// 이벤트 핸들러 최적화
const handlePrevImage = useCallback(() => {
  setCurrentImageIndex((prev) => (prev === 0 ? displayImages.length - 1 : prev - 1))
}, [displayImages.length])

const handleNextImage = useCallback(() => {
  setCurrentImageIndex((prev) => (prev === displayImages.length - 1 ? 0 : prev + 1))
}, [displayImages.length])
```

### **상태 관리 개선**

#### Props Drilling 해결
- Context API 도입 고려 (MediaDetailContext)
- 또는 Zustand 같은 경량 상태 관리 라이브러리

```typescript
// 예시: Context API 활용
const MediaDetailContext = createContext<MediaDetailContextValue | null>(null)

export const MediaDetailProvider: React.FC<Props> = ({ children, mediaId }) => {
  // 모든 상태와 로직을 여기서 관리
  return (
    <MediaDetailContext.Provider value={value}>
      {children}
    </MediaDetailContext.Provider>
  )
}
```

### **에러 처리 강화**

#### Error Boundary 추가
```typescript
// components/MediaDetailErrorBoundary.tsx
class MediaDetailErrorBoundary extends React.Component {
  // 컴포넌트 레벨 에러 처리
}
```

#### 로딩 상태 개선
```typescript
// components/MediaDetailSkeleton.tsx
// 구조화된 스켈레톤 UI
```

---

## 📊 예상 결과

### **코드 품질 향상**

| 지표 | 현재 | 목표 | 개선율 |
|------|------|------|--------|
| 라인 수 | 603 | 100-150 | ~75% |
| 컴포넌트 복잡도 | High | Low | ~70% |
| 재사용성 | Low | High | ~80% |
| 테스트 가능성 | Low | High | ~90% |
| 유지보수성 | Low | High | ~85% |

### **개발 경험 향상**

- ✅ 코드 가독성 향상
- ✅ 컴포넌트 재사용 가능
- ✅ 단위 테스트 작성 용이
- ✅ 협업 효율성 증대
- ✅ 버그 추적 간소화

### **성능 향상**

- ✅ 불필요한 리렌더링 방지 (memoization)
- ✅ 번들 크기 최적화 (코드 스플리팅 가능)
- ✅ 초기 로딩 속도 개선

---

## 🚨 주의사항

1. **기존 기능 보존**: 리팩토링 중 기능 변경 금지
2. **단계적 진행**: Phase별로 테스트하며 진행
3. **버전 관리**: 각 Phase마다 커밋
4. **테스트 작성**: 분리된 유틸/훅에 대한 테스트 작성
5. **타입 안정성**: TypeScript 타입 에러 없이 진행

---

## 📝 체크리스트

### Phase 1
- [ ] 타입 정의 파일 생성
- [ ] 유틸리티 함수 분리
- [ ] 상수 파일 생성
- [ ] 메인 컴포넌트에서 import 확인

### Phase 2
- [ ] ImageGallery 컴포넌트 생성 및 테스트
- [ ] FloatingCTA 컴포넌트 생성 및 테스트
- [ ] DeliveryOptions 컴포넌트 생성 및 테스트

### Phase 3
- [ ] useMediaData 훅 생성 및 테스트
- [ ] useOptionSelection 훅 생성 및 테스트
- [ ] useModalState 훅 생성 및 테스트

### Phase 4
- [ ] 나머지 컴포넌트 분리
- [ ] 메인 컴포넌트 최종 정리
- [ ] 전체 기능 테스트
- [ ] 성능 테스트
- [ ] 코드 리뷰

---

## 📚 참고 자료

- [React Best Practices](https://react.dev/learn/thinking-in-react)
- [Component Composition Patterns](https://react.dev/learn/passing-props-to-a-component)
- [Custom Hooks Guidelines](https://react.dev/learn/reusing-logic-with-custom-hooks)
- [TypeScript React Patterns](https://react-typescript-cheatsheet.netlify.app/)

---

**작성일**: 2025-10-20
**작성자**: Claude Code
**버전**: 1.0
