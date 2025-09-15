# AI 리포트 수정 모드 구현 가이드

## 📋 개요

AI 리포트 페이지에서 "수정하기" 버튼을 클릭하여 매체 삭제 및 수량 조정이 가능한 편집 모드를 구현합니다.

### 주요 기능
- 매체 카드 삭제 (X 버튼)
- 매체별 수량 조정
- 실시간 총액 계산
- 수정 완료/취소

### 기술 스택
- Next.js 14 (App Router)
- TypeScript
- Zustand (상태 관리)
- Tailwind CSS

---

## 🔍 현재 상태 분석

### ✅ 이미 구현된 기능
1. **MediaFilterTabs의 수정하기 버튼** (UI만 존재, 기능 없음)
2. **Store 기본 구조** (`mediaQuantities`, `updateMediaQuantity`)
3. **매체 수량 조절** (MediaListSection에서 +/- 버튼 완전 구현)
4. **총액 계산** (FloatingActionBar에서 실시간 계산 구현)

### ❌ 새로 구현 필요
1. **Store 확장**
   - 수정 모드 상태 관리 (`isEditMode`, `deletedMediaIds`, `originalData`)
   - 수정 관련 액션 (`setEditMode`, `deleteMedia`, `saveChanges`, `cancelChanges`)
   - 헬퍼 함수 (`canDeleteMedia`, `getActiveMediaCount`, `getFilteredTotalAmount`)

2. **MediaCard 컴포넌트 분리**
   - 현재 MediaListSection에 인라인으로 구현됨
   - 별도 컴포넌트로 분리 필요
   - X 버튼 추가 (수정 모드에서만 표시)

3. **수정 모드 UI 변경**
   - 버튼 스타일 전환
   - CTA 버튼 비활성화
   - 지도 확대 버튼 비활성화

### 🔄 리팩토링 고려사항
- **중복 API 호출**: MediaListSection, FloatingActionBar, MapViewSection에서 각각 `/api/media` 호출
  - 추후 최적화 과제로 남김 (현재는 기능 구현에 집중)

---

## 📐 구현 전략

### 1단계: Store 확장 우선
- 수정 모드의 핵심인 상태 관리부터 구현
- 기존 Store 구조를 유지하면서 확장

### 2단계: MediaCard 컴포넌트 분리
- 재사용성과 유지보수성 향상
- X 버튼 로직을 깔끔하게 관리

### 3단계: UI 컴포넌트 수정
- MediaFilterTabs, FloatingActionBar, MapViewSection 순차적 수정
- 각 컴포넌트에서 Store의 수정 모드 상태 활용

### 4단계: 키보드 네비게이션 및 접근성
- ESC 키 취소 기능
- aria-label 추가

---

## 🏗️ 아키텍처

### 상태 관리 구조
```typescript
// Store 구조
interface EditModeState {
  isEditMode: boolean           // 수정 모드 여부
  deletedMediaIds: Set<string>  // 삭제된 매체 ID Set
  originalData: {               // 원본 데이터 (복원용)
    mediaQuantities: MediaQuantity
    deletedMediaIds: Set<string>
  }
}
```

### 컴포넌트 계층 구조
```
AIReportContent
├── PageHeader
├── AIAnalysisReport
├── MediaFilterTabs (수정하기 버튼)
├── MediaListSection
│   └── MediaCard (X 버튼)
├── MapViewSection
└── FloatingActionBar (CTA 비활성화)
```

---

## 📦 구현 상세

### 1. Store 확장 (`ai-campaign-report-store.ts`)

```typescript
interface AICampaignReportStore {
  // 기존 상태 + 추가 상태
  isEditMode: boolean
  deletedMediaIds: Set<string>
  originalData: {
    mediaQuantities: MediaQuantity
    deletedMediaIds: Set<string>
  } | null

  // 추가 액션
  setEditMode: (enabled: boolean) => void
  deleteMedia: (mediaId: string) => void
  saveChanges: () => void
  cancelChanges: () => void
  canDeleteMedia: () => boolean  // 최소 1개 매체 유지 검증
  getActiveMediaCount: () => number
  getFilteredTotalAmount: () => number  // 삭제되지 않은 매체 총액
}

// 구현 예시
setEditMode: (enabled) => {
  if (enabled) {
    // 수정 모드 진입: 원본 데이터 백업
    set((state) => ({
      isEditMode: true,
      originalData: {
        mediaQuantities: { ...state.mediaQuantities },
        deletedMediaIds: new Set(state.deletedMediaIds)
      }
    }))
  } else {
    // 수정 모드 종료
    set({ isEditMode: false })
  }
}

deleteMedia: (mediaId) => {
  set((state) => {
    // 최소 1개 매체 유지 검증
    const activeCount = state.report!.recommendedMedia.length - state.deletedMediaIds.size
    if (activeCount <= 1) {
      // Toast 메시지: "최소 1개 이상의 매체가 필요합니다"
      return state
    }

    const newDeletedIds = new Set(state.deletedMediaIds)
    newDeletedIds.add(mediaId)
    return { deletedMediaIds: newDeletedIds }
  })
}
```

### 2. MediaFilterTabs 컴포넌트

```typescript
export function MediaFilterTabs() {
  const {
    isEditMode,
    setEditMode,
    saveChanges,
    originalData
  } = useAICampaignReportStore()

  const handleEditToggle = () => {
    if (isEditMode) {
      // 수정 완료
      saveChanges()
      setEditMode(false)
    } else {
      // 수정 시작
      setEditMode(true)
    }
  }

  return (
    <div className="relative mt-8">
      <div className="flex items-center gap-4">
        {/* 카테고리 탭들 */}

        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={handleEditToggle}
            className={`
              flex items-center gap-2 px-4 py-2 h-10 rounded-[100px]
              text-[14px] tracking-[-0.35px] transition-all
              ${isEditMode
                ? 'bg-[#111111] text-white'  // 수정 모드
                : 'bg-[#F7F7FB] text-[#111111]'  // 기본 모드
              }
            `}
          >
            {isEditMode ? '수정 완료' : '수정하기'}
          </button>

          {/* 점 3개 버튼 - 수정 모드에서 숨김 */}
          {!isEditMode && (
            <button className="flex items-center justify-center w-10 h-10 bg-[#F7F7FB] rounded-[100px]">
              {/* SVG 아이콘 */}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
```

### 3. MediaCard 컴포넌트 (새로 생성)

**파일 위치**: `src/app/campaign/ai-report/_components/media-card.tsx`

```typescript
'use client'

import { useState } from 'react'
import Image from 'next/image'
import { useAICampaignReportStore } from '@/stores/ai-campaign-report-store'
import type { Media } from '@/lib/server/mockDb'

interface MediaCardProps {
  media: Media
  quantity: number
  onQuantityChange: (mediaId: string, quantity: number) => void
  reportStatus: string
}

export function MediaCard({ media, quantity, onQuantityChange, reportStatus }: MediaCardProps) {
  const { isEditMode, deleteMedia, canDeleteMedia } = useAICampaignReportStore()
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = () => {
    if (!canDeleteMedia()) {
      // Toast: "최소 1개 이상의 매체가 필요합니다"
      alert('최소 1개 이상의 매체가 필요합니다') // 임시 alert, 추후 Toast로 변경
      return
    }

    setIsDeleting(true)
    setTimeout(() => {
      deleteMedia(media.id)
    }, 300) // 애니메이션 후 삭제
  }

  const formatPrice = (price: number) => {
    if (price >= 10000000) {
      const amount = Math.floor(price / 10000000)
      const remainder = Math.floor((price % 10000000) / 1000000)
      if (remainder > 0) {
        return `${amount}천 ${remainder}백만`
      }
      return `${amount}천만`
    } else if (price >= 1000000) {
      return `${Math.floor(price / 1000000)}백만`
    } else if (price >= 10000) {
      return `${Math.floor(price / 10000)}만`
    } else {
      return `${price.toLocaleString()}`
    }
  }

  const subtotal = media.price * quantity

  return (
    <div
      className={`
        relative flex flex-col gap-3 sm:gap-4 lg:gap-5
        w-full max-w-[240px] sm:max-w-[260px] md:max-w-[265px]
        lg:max-w-[270px] xl:max-w-[273px] mx-auto
        transition-all duration-300
        ${isDeleting ? 'opacity-0 scale-95' : 'opacity-100 scale-100'}
      `}
    >
      {/* X 버튼 - 수정 모드에서만 표시 */}
      {isEditMode && !isDeleting && (
        <button
          onClick={handleDelete}
          className="
            absolute top-5 right-5 z-10
            w-10 h-10 rounded-full bg-white
            flex items-center justify-center
            shadow-[0px_4px_10px_rgba(0,0,0,0.16)]
            hover:shadow-[0px_6px_16px_rgba(0,0,0,0.2)]
            transition-shadow
          "
          aria-label="매체 삭제"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M15 5L5 15M5 5L15 15" stroke="#111" strokeWidth="2" strokeLinecap="round"/>
          </svg>
        </button>
      )}

      {/* 이미지 영역 */}
      <div className="relative aspect-square w-full rounded-[24px] overflow-hidden bg-gray-100 cursor-pointer">
        {media.imageUrl ? (
          <Image
            src={media.imageUrl}
            alt={media.name}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 273px"
            className="object-cover"
            onClick={() => !isEditMode && (window.location.href = `/media/${media.id}`)}
          />
        ) : (
          <div className="flex items-center justify-center h-full text-gray-400">
            이미지 없음
          </div>
        )}
      </div>

      {/* 정보 영역 */}
      <div className="flex flex-col gap-2 sm:gap-2.5 pl-1.5 sm:pl-2 pr-3 sm:pr-4">
        <div className="flex flex-col gap-0.5">
          <h3 className="text-[14px] sm:text-[15px] lg:text-[16px] font-semibold text-[#111111] leading-[1.4] sm:leading-[1.5] tracking-[-0.35px] sm:tracking-[-0.4px]">
            {media.name}
          </h3>
          <p className="text-[12px] sm:text-[13px] lg:text-[14px] text-[#767676] leading-[1.4] sm:leading-[1.5] tracking-[-0.3px] sm:tracking-[-0.35px]">
            {media.exposureInfo}
          </p>
          <p className="text-[12px] sm:text-[13px] lg:text-[14px] text-[#767676] leading-[1.4] sm:leading-[1.5] tracking-[-0.3px] sm:tracking-[-0.35px]">
            {formatPrice(media.price)} 원/월
          </p>
        </div>

        {/* 수량 조절 영역 */}
        <div className="flex items-center justify-between">
          <div className="text-[14px] sm:text-[15px] md:text-[16px] lg:text-[17px] xl:text-[18px] font-semibold text-[#111111] leading-[1.3] sm:leading-[1.4] tracking-[-0.4px] sm:tracking-[-0.45px] whitespace-nowrap">
            {formatPrice(subtotal)}원
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 lg:gap-2.5">
            <button
              onClick={() => onQuantityChange(media.id, quantity - 1)}
              disabled={quantity <= 1 || reportStatus !== 'planning'}
              className={`w-8 h-8 sm:w-9 sm:h-9 lg:w-10 lg:h-10 rounded-[500px] bg-white border flex items-center justify-center ${
                quantity <= 1 || reportStatus !== 'planning'
                  ? 'border-[#E5E5EC] text-gray-400 cursor-not-allowed'
                  : 'border-[#E5E5EC] text-[#111111] hover:bg-gray-50'
              }`}
            >
              <div className="w-[6px] sm:w-[7px] lg:w-[8.889px] h-[1px] sm:h-[1px] lg:h-[1.111px] bg-[#111111] rounded-[500px]" />
            </button>
            <span className="text-[12px] sm:text-[13px] lg:text-[14px] text-[#111111] min-w-[45px] sm:min-w-[50px] lg:min-w-[60px] text-center tracking-[-0.3px] sm:tracking-[-0.35px]">
              {quantity}개월
            </span>
            <button
              onClick={() => onQuantityChange(media.id, quantity + 1)}
              disabled={reportStatus !== 'planning'}
              className={`w-8 h-8 sm:w-9 sm:h-9 lg:w-10 lg:h-10 rounded-[500px] bg-white border flex items-center justify-center ${
                reportStatus !== 'planning'
                  ? 'border-[#E5E5EC] text-gray-400 cursor-not-allowed'
                  : 'border-[#E5E5EC] text-[#111111] hover:bg-gray-50'
              }`}
            >
              <div className="relative w-[6px] h-[6px] sm:w-[7px] sm:h-[7px] lg:w-[8.889px] lg:h-[8.889px]">
                <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[1px] sm:h-[1px] lg:h-[1.111px] bg-[#111111] rounded-[500px]" />
                <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[1px] sm:w-[1px] lg:w-[1.111px] bg-[#111111] rounded-[500px]" />
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
```

### 4. MediaListSection 수정 (MediaCard 사용)

**파일**: `src/app/campaign/ai-report/_components/media-list-section.tsx`

```typescript
'use client'

import { useState, useEffect } from 'react'
import { useAICampaignReportStore } from '@/stores/ai-campaign-report-store'
import { MediaCard } from './media-card'
import type { AICampaignReport, Media } from '@/lib/server/mockDb'

interface MediaListSectionProps {
  report: AICampaignReport
}

export function MediaListSection({ report }: MediaListSectionProps) {
  const {
    selectedCategory,
    mediaQuantities,
    updateMediaQuantity,
    deletedMediaIds // 추가
  } = useAICampaignReportStore()
  const [mediaList, setMediaList] = useState<Media[]>([])

  useEffect(() => {
    fetchMediaData()
  }, [report])

  const fetchMediaData = async () => {
    try {
      const response = await fetch('/api/media')
      const data = await response.json()
      setMediaList(data.data || [])
    } catch (error) {
      console.error('Failed to fetch media:', error)
    }
  }

  // 추천된 미디어 중 삭제되지 않은 것만 필터링
  const recommendedMedia = mediaList.filter((media) =>
    report.recommendedMedia.some((rec) => rec.mediaId === media.id) &&
    !deletedMediaIds.has(media.id) // 삭제된 매체 제외
  )

  // 카테고리 필터링
  const filteredMedia = recommendedMedia.filter((media) => {
    if (selectedCategory === 'all') return true
    return media.category === selectedCategory
  })

  return (
    <div className="relative">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-x-[30px] lg:gap-y-[30px]">
        {filteredMedia.map((media) => {
          const quantity = mediaQuantities[media.id] || 1

          return (
            <MediaCard
              key={media.id}
              media={media}
              quantity={quantity}
              onQuantityChange={updateMediaQuantity}
              reportStatus={report.status}
            />
          )
        })}
      </div>

      {filteredMedia.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          선택된 카테고리에 해당하는 추천 매체가 없습니다.
        </div>
      )}
    </div>
  )
}
```

### 5. FloatingActionBar 수정

**수정 사항**: isEditMode일 때 버튼 비활성화, 삭제된 매체 제외한 총액 계산

```typescript
export function FloatingActionBar({ report }: FloatingActionBarProps) {
  const {
    mediaQuantities,
    isEditMode,  // 추가
    deletedMediaIds  // 추가
  } = useAICampaignReportStore()

  // ... 기존 코드 ...

  const calculateTotal = () => {
    let total = 0
    report.recommendedMedia.forEach((rec) => {
      // 삭제된 매체 제외
      if (deletedMediaIds.has(rec.mediaId)) return

      const media = mediaList.find((m) => m.id === rec.mediaId)
      if (media) {
        const quantity = mediaQuantities[rec.mediaId] || rec.quantity
        total += media.price * quantity
      }
    })
    setTotalAmount(total)
  }

  // ... 기존 코드 ...

  return (
    <>
      <div className="fixed bottom-4 sm:bottom-10 md:bottom-16 lg:bottom-20 right-4 sm:right-10 md:right-16 lg:right-20 z-50">
        <div className="bg-white rounded-[100px] ... ">
          {/* ... 총액 표시 부분 ... */}

          <button
            onClick={handleInquiry}
            disabled={isSubmitting || report.status !== 'planning' || isEditMode} // isEditMode 조건 추가
            className={`... ${
              report.status === 'planning' && !isEditMode  // isEditMode 조건 추가
                ? 'bg-[#6040B0] text-white hover:bg-[#4F3599]'
                : 'bg-[#F1F1F5] text-[#999999] cursor-not-allowed'
            } ...`}
          >
            {isSubmitting ? '처리 중...' :
             isEditMode ? '예약 문의하기' :  // 수정 모드일 때도 텍스트 표시
             report.status === 'planning' ? '예약 문의하기' :
             report.status === 'inquiring' ? '문의 중' :
             report.status === 'active' ? '진행 중' : '종료'}
          </button>
        </div>
      </div>
      {/* ... 모달 부분 ... */}
    </>
  )
}
```

### 6. MapViewSection 수정

**수정 사항**: 삭제된 매체 마커 제거, 지도 확대 버튼 비활성화

```typescript
export function MapViewSection({ report }: MapViewSectionProps) {
  const {
    selectedCategory,
    isEditMode,  // 추가
    deletedMediaIds  // 추가
  } = useAICampaignReportStore()

  // ... 기존 코드 ...

  // 추천된 미디어 중 삭제되지 않은 것만 필터링
  const recommendedMedia = mediaList.filter((media) =>
    report.recommendedMedia.some((rec) => rec.mediaId === media.id) &&
    !deletedMediaIds.has(media.id)  // 삭제된 매체 제외
  )

  // ... 카테고리 필터링 코드 ...

  const handleExpand = () => {
    // 수정 모드에서는 동작하지 않음
    if (!isEditMode) {
      window.location.href = `/campaign/${report.id}/map`
    }
  }

  return (
    <div className="relative w-full">
      <div className="h-[400px] sm:h-[500px] md:h-[600px] lg:h-[720px] w-full xl:w-[853px] rounded-[24px] overflow-hidden relative">
        {/* 네이버 지도 */}
        <NaverMap
          // ... 기존 props ...
          markers={mapMarkers}
          onMarkerClick={!isEditMode ? handleMarkerClick : undefined}  // 수정 모드에서 클릭 비활성화
        />

        {/* 지도 컨트롤 */}
        <div className="absolute top-4 right-4 flex flex-col gap-4">
          <button
            onClick={handleExpand}
            disabled={isEditMode}  // 수정 모드에서 비활성화
            className={`w-10 h-10 bg-white rounded-[100px] shadow-[0px_0px_4px_0px_rgba(0,0,0,0.25)] flex items-center justify-center
              ${isEditMode
                ? 'opacity-50 cursor-not-allowed'
                : 'hover:bg-gray-50'
              }`}
          >
            {/* 지도 확대 아이콘 */}
          </button>

          {/* 줌 버튼들은 수정 모드에서도 동작 */}
          {/* ... 기존 줌 버튼 코드 ... */}
        </div>
      </div>
    </div>
  )
}
```

---

## 🎯 주요 기능 동작

### 수정 모드 진입 플로우
```mermaid
graph LR
    A[수정하기 클릭] --> B[원본 데이터 백업]
    B --> C[isEditMode = true]
    C --> D[X 버튼 표시]
    D --> E[CTA 버튼 비활성화]
    E --> F[지도 버튼 비활성화]
```

### 매체 삭제 플로우
```mermaid
graph LR
    A[X 버튼 클릭] --> B{최소 1개?}
    B -->|Yes| C[Toast 경고]
    B -->|No| D[Fade Out 애니메이션]
    D --> E[deletedMediaIds에 추가]
    E --> F[총액 재계산]
    F --> G[지도 마커 제거]
```

### 수정 완료/취소 플로우
```mermaid
graph LR
    A[수정 완료] --> B[변경사항 저장]
    B --> C[isEditMode = false]
    C --> D[UI 원상복구]

    E[ESC/취소] --> F[확인 모달]
    F -->|확인| G[원본 데이터 복원]
    G --> H[isEditMode = false]
```

---

## ⚡ 성능 최적화

### 1. 애니메이션 최적화
- CSS `transition` 사용 (JavaScript 애니메이션 대신)
- `will-change` 속성으로 레이어 최적화
- 삭제 애니메이션 0.3s로 제한

### 2. 상태 관리 최적화
- Set 자료구조로 O(1) 삭제 검색
- 얕은 복사로 불변성 유지
- 계산된 값 메모이제이션

### 3. 렌더링 최적화
- 조건부 렌더링으로 불필요한 DOM 생성 방지
- React.memo로 MediaCard 재렌더링 방지

---

## 🔍 테스트 시나리오

### 단위 테스트
1. **Store 테스트**
   - 수정 모드 진입/종료
   - 매체 삭제 (최소 1개 검증)
   - 원본 데이터 복원

2. **컴포넌트 테스트**
   - X 버튼 표시/숨김
   - 버튼 스타일 변경
   - 비활성화 상태

### E2E 테스트
1. **수정 플로우**
   - 수정하기 → 매체 삭제 → 수정 완료
   - 수정하기 → 매체 삭제 → ESC 취소

2. **검증 시나리오**
   - 최소 1개 매체 유지
   - 총액 실시간 계산
   - 지도 마커 동기화

---

## 🚀 Phase별 구현 가이드

### 📊 Phase 개요
총 5개 Phase로 나누어 진행하며, 각 Phase는 독립적으로 테스트 가능합니다.

| Phase | 예상 소요 시간 | 중요도 | 의존성 |
|-------|--------------|--------|--------|
| Phase 1 | 30-45분 | 🔴 Critical | 없음 |
| Phase 2 | 20-30분 | 🔴 Critical | Phase 1 |
| Phase 3 | 45-60분 | 🟡 Important | Phase 1 |
| Phase 4 | 30-40분 | 🟢 Normal | Phase 1, 3 |
| Phase 5 | 20-30분 | 🔵 Nice-to-have | Phase 1-4 |

**총 예상 시간**: 2.5 - 3.5시간

---

## Phase 1: Store 확장 ✅ Completed (2025-01-15)
**목표**: 수정 모드 상태 관리 기반 구축

### 체크리스트
```markdown
✅ ai-campaign-report-store.ts 파일 열기
✅ 상태 추가
  ✅ isEditMode: boolean = false
  ✅ deletedMediaIds: Set<string> = new Set()
  ✅ originalData: { mediaQuantities, deletedMediaIds } | null = null

✅ 액션 메서드 추가
  ✅ setEditMode(enabled: boolean) 구현
    - enabled가 true일 때 originalData 백업
    - enabled가 false일 때 originalData 클리어
  ✅ deleteMedia(mediaId: string) 구현
    - canDeleteMedia() 체크
    - deletedMediaIds에 추가
  ✅ saveChanges() 구현
    - originalData = null로 설정
  ✅ cancelChanges() 구현
    - originalData에서 복원
    - isEditMode = false

✅ 헬퍼 함수 추가
  ✅ canDeleteMedia(): boolean
    - activeCount > 1 체크
  ✅ getActiveMediaCount(): number
    - 총 매체 수 - 삭제된 매체 수
  ✅ getFilteredTotalAmount(): number
    - 삭제된 매체 제외 총액 계산 (비율 기반 임시 구현)

✅ 테스트
  ✅ Store 상태 변경 확인
  ✅ TypeScript 타입 체크 통과
```

### Phase 1 테스트 시나리오
```javascript
// 브라우저 콘솔에서 테스트
const store = useAICampaignReportStore.getState()
store.setEditMode(true)
console.log(store.isEditMode) // true
```

---

## Phase 2: MediaFilterTabs 수정 ✅ Completed (2025-01-15)
**목표**: 수정 모드 진입/종료 UI 구현

### 체크리스트
```markdown
✅ media-filter-tabs.tsx 파일 열기

✅ Store 연결
  ✅ isEditMode, setEditMode, saveChanges import
  ✅ useAICampaignReportStore에서 필요한 값 구조분해

✅ 버튼 핸들러 구현
  ✅ handleEditToggle() 함수 작성
    - isEditMode true → saveChanges() + setEditMode(false)
    - isEditMode false → setEditMode(true)

✅ UI 수정
  ✅ 수정하기 버튼 onClick 연결
  ✅ 버튼 텍스트 조건부 렌더링 (수정하기/수정 완료)
  ✅ 버튼 스타일 조건부 변경
    - 수정 모드: bg-[#111111] text-white
    - 기본 모드: bg-[#F7F7FB] text-[#111111]
  ✅ 점 3개 버튼 조건부 렌더링 (!isEditMode)

✅ 테스트
  ✅ 버튼 클릭 시 텍스트 변경 확인
  ✅ TypeScript 타입 체크 통과
  ✅ 점 3개 버튼 숨김/표시 확인
```

### Phase 2 테스트 시나리오
- 수정하기 버튼 클릭 → "수정 완료"로 변경
- 버튼 색상 검정색으로 변경
- 점 3개 버튼 숨김

---

## Phase 3: MediaCard 컴포넌트 생성 ✅ Completed (2025-01-15)
**목표**: 재사용 가능한 매체 카드 컴포넌트 분리

### 체크리스트
```markdown
✅ media-card.tsx 파일 생성

✅ 컴포넌트 구조
  ✅ Props 인터페이스 정의
    - media: Media
    - quantity: number
    - onQuantityChange: (mediaId, quantity) => void
    - reportStatus: string
  ✅ Store 연결 (isEditMode, deleteMedia, canDeleteMedia)
  ✅ isDeleting 로컬 상태 추가

✅ X 버튼 구현
  ✅ 수정 모드에서만 표시 (isEditMode && !isDeleting)
  ✅ handleDelete() 함수 구현
    - canDeleteMedia() 체크
    - 실패 시 console.warn (임시)
    - 성공 시 애니메이션 → 삭제
  ✅ X 버튼 스타일링
    - position: absolute top-5 right-5
    - 32px 원형, 검정/반투명 배경
    - hover 효과

✅ 애니메이션
  ✅ 삭제 시 fade out (opacity-0 scale-95)
  ✅ transition-all duration-300
  ✅ 300ms 후 실제 삭제

✅ MediaListSection 수정
  ✅ MediaCard import
  ✅ 인라인 카드 코드를 MediaCard로 교체
  ✅ deletedMediaIds 필터링 추가

✅ 테스트
  ✅ TypeScript 타입 체크 통과
  ✅ 삭제 애니메이션 동작 구현
  ✅ 최소 1개 매체 유지 로직 구현
```

### Phase 3 테스트 시나리오
- 수정 모드에서 X 버튼 표시
- X 버튼 클릭 시 카드 삭제
- 마지막 카드 삭제 시 경고 메시지

---

## Phase 4: 컴포넌트 통합 ✅ Completed (2025-01-15)
**목표**: 나머지 컴포넌트들 수정 모드 대응

### 체크리스트
```markdown
✅ FloatingActionBar 수정
  ✅ Store에서 isEditMode, deletedMediaIds 가져오기
  ✅ calculateTotal()에 deletedMediaIds 필터링 추가
  ✅ CTA 버튼 disabled 조건에 isEditMode 추가
  ✅ 버튼 스타일 조건부 변경
    - 수정 모드: bg-[#F1F1F5] text-[#999999]

✅ MapViewSection 수정
  ✅ Store에서 isEditMode, deletedMediaIds 가져오기
  ✅ recommendedMedia 필터링에 deletedMediaIds 적용
  ✅ 지도 확대 버튼 disabled={isEditMode}
  ✅ 지도 확대 버튼 스타일 조건부 변경
    - 수정 모드: opacity-50 cursor-not-allowed
  ✅ 마커 클릭 이벤트 조건부 처리

✅ 통합 테스트
  ✅ 매체 삭제 시 총액 재계산 확인
  ✅ 매체 삭제 시 지도 마커 제거 확인
  ✅ CTA 버튼 비활성화 확인
  ✅ 지도 확대 버튼 비활성화 확인
```

### Phase 4 테스트 시나리오
- 전체 플로우 테스트
- 매체 삭제 → 총액 변경 → 지도 마커 제거
- 버튼 비활성화 상태 확인

---

## Phase 5: 키보드 네비게이션 및 접근성 ✅ Completed (2025-01-15)
**목표**: 접근성 및 사용성 개선

### 체크리스트
```markdown
✅ ESC 키 처리
  ✅ useEffect로 keydown 이벤트 리스너 추가
  ✅ ESC 키 감지 시 handleCancel() 호출
  ✅ 확인 모달 구현
    - "변경사항이 저장되지 않습니다. 나가시겠습니까?"
    - 확인: cancelChanges() 호출
    - 취소: 모달 닫기

✅ 접근성 개선
  ✅ X 버튼에 aria-label="[매체명] 매체 삭제" 추가
  ✅ 수정하기 버튼에 aria-pressed={isEditMode} 추가
  ✅ 비활성화된 버튼에 aria-disabled 추가
  ✅ 수량 조절 버튼에 aria-label 추가
  ✅ 수량 표시에 aria-live="polite" 추가

✅ 포커스 관리
  ✅ 매체 삭제 후 다음 카드로 포커스 이동
  ✅ 수정 모드 진입 시 첫 번째 X 버튼으로 포커스

✅ 최종 테스트
  ✅ ESC 키로 수정 취소 확인
  ✅ Tab 키로 X 버튼 간 이동 확인
  ✅ 스크린 리더 테스트
```

### Phase 5 테스트 시나리오
- ESC 키로 수정 취소
- Tab 키로 네비게이션
- 스크린 리더 호환성 확인

---

## 📝 전체 구현 체크리스트

### Phase별 완료 상태
- [x] Phase 1: Store 확장 완료
- [x] Phase 2: MediaFilterTabs 수정 완료
- [x] Phase 3: MediaCard 컴포넌트 생성 완료
- [x] Phase 4: 컴포넌트 통합 완료
- [x] Phase 5: 키보드 네비게이션 및 접근성 완료

### 핵심 기능 체크리스트
- [x] Store에 수정 모드 상태 추가
- [x] 수정하기/수정 완료 버튼 토글
- [x] MediaCard 컴포넌트 분리
- [x] X 버튼 추가 및 삭제 기능
- [x] 최소 1개 매체 유지 검증
- [x] 삭제 애니메이션 (0.3s fade out)
- [x] 총액 실시간 재계산
- [x] CTA 버튼 비활성화
- [x] 지도 확대 버튼 비활성화
- [x] 지도 마커 실시간 동기화
- [x] ESC 키 취소 기능
- [x] 원본 데이터 복원 기능

### 접근성 체크리스트
- [x] 키보드 네비게이션 (Tab, Enter, ESC)
- [x] 스크린 리더 지원 (aria-label)
- [x] 포커스 관리
- [x] 색상 대비 WCAG AA 준수

---

## 🚀 배포 전 확인사항

1. **브라우저 호환성**
   - Chrome, Safari, Firefox, Edge 테스트
   - 모바일 반응형 테스트

2. **성능 지표**
   - 삭제 애니메이션 < 0.3s
   - 총액 계산 < 100ms
   - 메모리 누수 체크

3. **에러 처리**
   - 네트워크 오류 시 fallback
   - 잘못된 데이터 처리
   - Toast 메시지 표시

---

## 📚 참고 문서

- [캠페인 AI 리포트 수정 요구사항](../campaign-ai-report-edit-needs.md)
- [UI 디자인 가이드]([2-1]%20캠페인%20생성_AI%20리포트-수정하기.png)
- [Zustand 상태 관리](https://github.com/pmndrs/zustand)
- [Next.js App Router](https://nextjs.org/docs/app)