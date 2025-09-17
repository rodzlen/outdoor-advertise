# 매체 리스트 검색 기능 구현

## 개요
매체 리스트 페이지(`/media-list`)에 검색 기능을 구현하여 사용자가 매체를 효율적으로 찾을 수 있도록 합니다.

## 구현 일자
- 2025년 9월 17일

## 주요 기능

### 1. 검색 UI
- **위치**: 필터 섹션 우측
- **디자인**:
  - 둥근 모양 (rounded-full)
  - 흰색 배경, 회색 테두리
  - 돋보기 아이콘
  - 최소 너비 360px
- **placeholder**: 현재 매체 타입에 따라 동적 변경
  - 예: "전광판 광고 검색", "지하철 광고 검색"
- **반응형**: 대화면(lg)에서만 표시

### 2. 검색 동작
- **검색 실행**: Enter 키 입력 시
- **검색 대상**:
  - 매체 이름
  - 주소
  - 태그
- **대소문자 구분**: 없음 (case-insensitive)

### 3. 검색 상태 관리
- **URL 쿼리 파라미터**: `?q=검색어`
- **상태 유지**:
  - 페이지네이션 시 검색어 유지
  - 필터 변경 시 검색어 유지
  - 새로고침 시 검색 상태 유지

## 기술 구현

### 1. 클라이언트 컴포넌트 (`media-list-client.tsx`)

#### 상태 관리
```typescript
const [searchInput, setSearchInput] = useState(searchQuery)
```

#### 검색 처리 함수
```typescript
const handleSearch = () => {
  const params = new URLSearchParams()
  params.set('type', mediaType)
  if (selectedCity) params.set('city', selectedCity)
  if (selectedDistrict) params.set('district', selectedDistrict)
  if (selectedDong) params.set('dong', selectedDong)
  if (searchInput.trim()) {
    params.set('q', searchInput.trim())
  }
  router.push(`/media-list?${params.toString()}`)
}
```

#### 검색 입력 UI
```typescript
<input
  type="text"
  value={searchInput}
  onChange={(e) => setSearchInput(e.target.value)}
  onKeyDown={(e) => {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }}
  placeholder={`${getMediaTitle()} 광고 검색`}
  className="flex-1 outline-none text-gray-700 placeholder-gray-400"
/>
```

### 2. 서버 컴포넌트 (`page.tsx`)

#### 검색 쿼리 파라미터 처리
```typescript
interface PageProps {
  searchParams: Promise<{
    type?: MediaCategory
    page?: string
    city?: string
    district?: string
    dong?: string
    q?: string  // 검색 쿼리
  }>
}

const searchQuery = params.q
```

### 3. API 서비스 (`mediaService.ts`)

#### MediaFilters 인터페이스 확장
```typescript
export interface MediaFilters {
  category?: MediaCategory
  city?: string
  district?: string
  dong?: string
  searchQuery?: string  // 추가
  page?: number
  limit?: number
}
```

#### 쿼리 파라미터 전달
```typescript
if (filters?.searchQuery) params.set('q', filters.searchQuery)
```

### 4. API Route (`/api/media/route.ts`)

#### 검색 쿼리 파라미터 추출
```typescript
const searchQuery = searchParams.get('q') || undefined
```

### 5. Repository (`media.ts`)

#### 검색 필터링 로직
```typescript
if (filters?.searchQuery) {
  const query = filters.searchQuery.toLowerCase()
  media = media.filter(m =>
    m.name.toLowerCase().includes(query) ||
    m.location.address.toLowerCase().includes(query) ||
    m.tags?.some(tag => tag.toLowerCase().includes(query))
  )
}
```

## 데이터 흐름

1. **사용자 입력** → 검색어 입력 후 Enter 키
2. **URL 업데이트** → `/media-list?q=검색어&type=billboard...`
3. **서버 요청** → API로 검색 쿼리 전달
4. **필터링** → Repository에서 매체 데이터 필터링
5. **결과 표시** → 필터링된 매체 리스트 렌더링

## 사용 예시

### 검색어 입력
- "강남" 검색 → 강남 관련 매체 표시
- "전광판" 검색 → 전광판이 포함된 매체 표시
- "프리미엄" 검색 → 프리미엄 태그가 있는 매체 표시

### URL 예시
```
/media-list?type=billboard&q=강남
/media-list?type=subway&city=seoul&q=디지털
/media-list?type=busStop&city=seoul&district=gangnam&q=버스
```

## 향후 개선 사항

1. **검색 옵션 추가**
   - 가격 범위 필터
   - 노출 횟수 필터
   - 평점 필터

2. **검색 UX 개선**
   - 검색어 자동완성
   - 최근 검색어 저장
   - 검색 결과 하이라이팅
   - 실시간 검색 (debouncing)

3. **검색 성능 최적화**
   - 검색 결과 캐싱
   - 검색 인덱싱
   - 페이지네이션 최적화

4. **모바일 대응**
   - 모바일 검색 UI 구현
   - 터치 친화적 인터페이스

## 관련 파일
- `/src/app/media-list/media-list-client.tsx`
- `/src/app/media-list/page.tsx`
- `/src/app/api/media/route.ts`
- `/src/lib/api/services/mediaService.ts`
- `/src/lib/server/repositories/media.ts`