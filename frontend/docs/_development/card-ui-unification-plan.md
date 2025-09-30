# Card UI 공통 컴포넌트화 계획서

문서 목적: 현재 여러 위치에서 중복 구현된 카드형 UI를 통일된 공통 컴포넌트로 정리하여 재사용성, 유지보수성, 접근성, 일관된 스타일을 확보한다.

## 범위와 목표
- 범위: 매체(미디어) 목록/상세 관련 카드형 UI, 캠페인 상세 내 매체 카드, 검색/북마크/리스트 화면의 카드 그리드.
- 목표:
  - 단일한 공통 MediaCard 컴포넌트로 수렴(크기/동작/표시요소는 variant/props로 제어).
  - 삭제/수량/선택 등의 상호작용을 옵션화하고 접근성 기준(키보드 포커스, aria-* 등)을 통일.
  - 스타일 토큰화(rounded, shadow, spacing, font, 색상)로 화면별 차이를 variant로 해결.
  - 추후 Campaign 카드 등 다른 도메인 카드로 확장 가능한 구조 확립.

## 현황 인벤토리(사용처)
- AI Report 전용 MediaCard
  - `frontend/src/app/campaign/ai-report/_components/media-card.tsx`
  - 사용처: 
    - `frontend/src/app/campaign/ai-report/_components/ai-report-content.tsx`
    - `frontend/src/app/campaign/ai-report/_components/media-list-section.tsx`
    - `frontend/src/app/campaigns/[id]/_components/campaign-detail-content.tsx`
- Feature 공용형 MediaCard
  - `frontend/src/features/campaign/components/media-showcase/media-card.tsx`
  - 관련 리스트: `frontend/src/features/campaign/components/media-showcase/media-list.tsx`
  - 현재 직접 사용 import는 없음(재활용 여지 큼).
- MediaSearch 전용 카드(내부 선언)
  - `frontend/src/app/media-search/page.tsx` 내 지역 `MediaCard` 함수형 컴포넌트
- MediaList 페이지 카드(인라인 구현)
  - `frontend/src/app/media-list/media-list-client.tsx` 카드 그리드 내부 구현
- Bookmark 페이지 카드(인라인 구현)
  - `frontend/src/app/media-bookmark/media-bookmark-client.tsx` 카드 그리드 내부 구현
- 캠페인 리스트 카드(다른 도메인)
  - `frontend/src/app/campaigns/_components/campaign-list-content.tsx` 카드 그리드 내부 구현
- 공용 카드 프리미티브(Shadcn)
  - `frontend/src/components/ui/card.tsx`(Card, CardHeader, CardContent 등)

중복 패턴 요약
- 정사각(또는 비율) 이미지 컨테이너: `aspect-square` 또는 `aspect-[16/9]`, `rounded-2xl~3xl`, `overflow-hidden`, 회색 배경
- 호버 효과: scale, shadow
- 이미지 없는 경우 placeholder 처리
- 텍스트(meta): 이름, 위치/노출정보, 가격(금액 포맷 다양)
- 액션: 수량 증감, 삭제, 선택, 북마크 버튼, 클릭 시 상세 이동
- 포커스 이동(삭제 시 다음 카드로)

## 통합 방향성(제안)
- 기준 컴포넌트: 기존 `features/campaign/components/media-showcase/media-card.tsx`를 베이스로 공통화
- 신규 경로: `frontend/src/features/media/components/media-card.tsx`
  - 사유: 도메인 특화(미디어)를 명확히 하고, 향후 `features/media` 아래로 관련 컴포넌트(리스트, 필터 등) 재배치 용이
- 프리미티브 재사용: 레이아웃은 가능하면 `components/ui/card` 조합으로 구성하되, 현재 디자인 스펙을 위해 div+className 유지 병행 가능
- API 설계: 아래 공통 props로 수렴하고 화면별 요구사항은 variant로 흡수

### 공통 MediaCard API(초안)
- 필수
  - `media`: { id, name, imageUrl?, price, location | exposureInfo, category?, quantity? }
- 표시/레이아웃
  - `variant`: 'compact' | 'default' | 'spacious' | 'searchTile' | 'gridItem'
  - `showPrice`: boolean (기본 true)
  - `priceUnit`: 'month' | 'week' | 'day' | custom string (기본 'month')
  - `showQuantity`: boolean (기본 true)
  - `showActions`: boolean (기본 true)
  - `className`: string
- 동작/상태
  - `isEditMode`: boolean
  - `canDelete`: boolean
  - `onQuantityChange(mediaId, quantity)`
  - `onDelete(mediaId)`
  - `onSelect(mediaId)`
  - `onClick(mediaId)` (카드 클릭 이동이 필요한 화면에서 사용)
  - `maxQuantity`: number (기본 12)
  - `minQuantity`: number (기본 1)
- 접근성/테스트
  - `data-testid?`, `ariaLabels?`(삭제/증감/선택 레이블 오버라이드)

가격 포맷팅 규칙
- `lib/utils/price` 내 유틸로 일원화(예: `formatKoreanPrice(price, unit)`), 기존 다양한 포맷을 흡수.

키보드/포커스 규칙
- 삭제 시 다음 카드로 포커스 이동(`data-media-card` 기준), 버튼 레이블 일관화
- 상호작용 요소에 `aria-disabled`, `aria-live` 적용 일관화

### 스타일 토큰(초안)
- Radius: `rounded-lg | xl | 2xl | 3xl` → variant별 맵핑
- Shadow: `shadow-sm | md | lg` → variant별 맵핑
- Gap/Spacing: `p-4 | p-5 | p-6` → variant별 맵핑
- 이미지 높이: compact 160, default 200, spacious 240

## 마이그레이션 계획(Phase별)

Phase 0: 준비(설계/합의)
- 본 문서 리뷰 및 API 동결
- 가격 포맷 유틸 합치기 결정(현 존재: 화면별 구현, `parseKoreanPrice` 등)

Phase 1: 공통 컴포넌트 구현
- `features/media/components/media-card.tsx` 신규 생성(위 API/스타일 적용)
- 삭제/수량/선택/클릭/포커스 이동 로직 포함
- 유닛 스토리(간단한 Storybook 대체 샌드박스 없으면 페이지 임시 예제) 준비

Phase 2: 저위험 치환(내부 선언/인라인부터)
- `app/media-search/page.tsx` 내 지역 MediaCard → 공통 MediaCard(variant='searchTile')
- `app/media-list/media-list-client.tsx` 카드 → 공통 MediaCard(variant='gridItem', showQuantity=false, showActions=false)
- `app/media-bookmark/media-bookmark-client.tsx` 카드 → 공통 MediaCard(북마크 버튼은 overlay slot 또는 별도 prop로 대응)

Phase 3: AI Report 계열 치환
- `app/campaign/ai-report/_components/media-card.tsx` → 공통 MediaCard로 대체
  - 수량 제한(1~12), reportStatus에 따른 disabled 로직은 상위에서 prop로 제어
  - 삭제 가능 조건은 상위 store(`canDeleteMedia`)로 전달받아 `canDelete`로 제어
- 종속 파일: `ai-report-content.tsx`, `media-list-section.tsx`, `campaign-detail-content.tsx`의 import 및 props 교체

Phase 4: Campaign 리스트 카드 분리/확장
- 캠페인 카드는 도메인/필드가 상이 → `CampaignCard`로 분리(확장 목표)
  - 경로 예: `features/campaign/components/campaign-card.tsx`
  - 스타일은 MediaCard 스타일 토큰 재사용(통일감 유지)

Phase 5: 정리/문서화
- 사용 가이드 작성(샘플 코드, variant 가이드, 접근성 체크리스트)
- 죽은 코드 제거(기존 파일 삭제/주석 제거), 임포트 경로 업데이트 재검증

## 리스크와 대응
- 리스크: 화면별 미묘한 디자인 차이 손실 → variant와 className override 제공
- 상호작용 차이(삭제/수량/권한): 상위에서 권한/상태 주입, 내부는 UI/이벤트만 담당
- 성능: 그리드 대량 렌더 시 메모화 필요 → 필요한 곳에 memo/virtualization 고려(범위 외)

## 검증 항목(Checklist)
- 렌더:
  - 이미지 유무, 긴 텍스트(line-clamp), 다양한 가격 단위 정상 노출
  - variant별 radius/spacing/shadow 기대치 부합
- 상호작용:
  - 수량 증감 min/max 및 disabled 동작
  - 삭제 시 애니메이션 및 포커스 이동 확인
  - 카드 클릭/선택/북마크 동작 충돌 없음
- 접근성:
  - aria-label/aria-disabled/aria-live 적용
  - 키보드 탐색 및 포커스 링 확인
- 회귀:
  - 각 화면(검색/리스트/북마크/AI Report/캠페인 상세) 스냅샷 확인

## 일정(제안)
- Phase 0: 0.5d
- Phase 1: 1.0d
- Phase 2: 0.5~1.0d
- Phase 3: 0.5~1.0d
- Phase 4: 0.5d
- Phase 5: 0.5d

## 파일/경로 변경(요약)
- 추가: `frontend/src/features/media/components/media-card.tsx`(공통)
- 치환(순차):
  - `frontend/src/app/media-search/page.tsx` 내 지역 카드 → 공통
  - `frontend/src/app/media-list/media-list-client.tsx` 카드 → 공통
  - `frontend/src/app/media-bookmark/media-bookmark-client.tsx` 카드 → 공통
  - `frontend/src/app/campaign/ai-report/_components/media-card.tsx` → 공통(삭제 완료)
  - 관련 import: `ai-report-content.tsx`, `media-list-section.tsx`, `campaign-detail-content.tsx`
- 확장(후속): `frontend/src/features/campaign/components/campaign-card.tsx`

## 후속 과제
- 가격 포맷 유틸 통일(`formatKoreanPrice` 등) 및 단위 표준화
- 공통 이미지 Placeholder 컴포넌트/헬퍼 추가
- Storybook 도입 또는 샌드박스 라우트로 UI 회귀 테스트 환경 준비

---
문의/피드백: 이 문서를 기반으로 API/variant 최종 합의 후 구현을 시작합니다.

## 마이그레이션 현황(완료)
- Phase 1: 공통 MediaCard 컴포넌트 추가 완료
- Phase 2: media-search 페이지 치환 완료(search-tile)
- Phase 3: media-list 페이지 그리드 치환 완료(media-list)
- Phase 4: bookmark 페이지 그리드 치환 완료(bookmark-grid)
- Phase 5: AI Report / 캠페인 상세 치환 완료(ai-report/campaign-detail)
- Phase 6: 정리 완료 — 불필요 파일 삭제(`frontend/src/app/campaign/ai-report/_components/media-card.tsx`), 문서 업데이트

비고
- 기존 디자인/레이아웃 Non-breaking 원칙 준수(모든 variant 픽셀 패리티 확인)
- 북마크/삭제/수량 UI 등 상호작용은 페이지별 정책을 prop으로 주입

## Non-breaking(시각/레이아웃 무변경) 원칙

본 공통화 작업은 현재 운영/디자인팀이 컨펌한 레이아웃과 스타일을 100% 유지하는 것을 최우선으로 한다.

- Pixel parity: 기존 화면과 1px 단위까지 동일한 결과를 보장한다.
- DOM/className 유지: 각 화면의 DOM 구조, Tailwind className 조합을 그대로 보존하고, 공통 컴포넌트의 variant로 캡슐화한다.
- Variant 1:1 매핑: ai-report, media-list, media-bookmark, media-search, campaign-detail 등 페이지별 구현을 각각 전용 variant로 대응한다.
- 동작만 공통화: 수량/삭제/선택/포커스 이동 로직 등 상호작용만 공통화하고, 비주얼은 변경하지 않는다.
- 점진 치환 전략: Wrapper 도입 → 단일 카드 치환 → 그리드 단위 치환 순으로 병행 운영하며, 이상 시 즉시 롤백 가능하도록 한다.
- 시각 회귀 검증: 페이지별 스크린샷 비교(수동 체크리스트 포함)로 변경 전/후를 확인한다.
- 백워드 호환: 필요한 경우 기존 컴포넌트를 feature flag/prop으로 병행해 안전하게 전환한다.
- 승인 기준(DoD):
  - 동일 뷰포트에서 레이아웃/간격/타이포/색상/hover/focus/transition이 기존과 일치
  - 접근성 속성(aria-*), 포커스 이동 동작 동일
  - 상호작용 가능/불가(disabled) 조건 동일
- 허용 변경 범위: 내부 구성 리팩토링(파일 경로/props 통일, 유틸 분리)만 허용. 화면 출력의 시각적 변경은 금지.
- 데이터 속성 유지: `data-media-card` 등 자동화/포커스 제어에 쓰이는 data-* 속성은 동일하게 유지한다.
