# 위치 검색 API 통합 계획서

## 📋 문서 정보
- **작성일**: 2025-10-05
- **버전**: 1.0
- **담당**: Frontend Team
- **상태**: 계획 수립 완료

---

## 🎯 프로젝트 목표

### 현재 상황
- LocationSelector 컴포넌트가 Mock 데이터 기반으로 동작
- 약 108개의 하드코딩된 지역 데이터로 제한적인 검색 제공
- 실제 API 연동 준비 필요

### 목표
1. **의미론적 검색 지원**: "서울역 스타벅스" 같은 POI(관심지점) 검색 가능
2. **화면 표시 개선**: 검색 결과를 "동자동 43-205" 형태의 지번 주소로 표시
3. **백엔드 연동**: 법정동/행정동 코드를 백엔드에 전달하여 AI 매체 추천 지원

---

## 🔍 요구사항 분석

### 기능 요구사항
| 단계 | 사용자 입력 | 화면 표시 | 백엔드 전달 |
|------|------------|----------|------------|
| 검색 | "서울역 스타벅스" | "서울특별시 용산구 동자동 43-205" | 법정동코드: "1117010800" |
| 검색 | "강남구" | "서울특별시 강남구" | 법정동코드: "1168000000" |
| 검색 | "경복궁" | "서울특별시 종로구 청운동" | 법정동코드: "1111010100" |

### 기술 요구사항
- **검색 범위**: POI(상호명) + 주소(지번/도로명) + 랜드마크
- **응답 속도**: 300ms 이내 (Debounce 적용)
- **정확도**: 법정동/행정동 코드 100% 정확성
- **안정성**: API 장애 시 Fallback 전략 필요

---

## 🛠 기술 스택 및 API 선정

### 선정된 API

#### 1. Naver Local Search API
- **발급처**: 네이버 개발자센터 (developers.naver.com)
- **용도**: POI 검색 (상호명, 장소, 랜드마크)
- **엔드포인트**: `https://openapi.naver.com/v1/search/local.json`
- **인증**: X-Naver-Client-Id, X-Naver-Client-Secret
- **제약사항**: 최대 5개 결과 반환

**응답 예시**:
```json
{
  "items": [{
    "title": "스타벅스 서울역점",
    "address": "서울특별시 용산구 동자동 43-205",
    "roadAddress": "서울특별시 용산구 한강대로 405",
    "mapx": "1269634",
    "mapy": "375394",
    "category": "카페,디저트>카페",
    "telephone": "02-123-4567"
  }]
}
```

#### 2. Naver Cloud Reverse Geocoding API
- **발급처**: 네이버 클라우드 플랫폼 (ncloud.com)
- **용도**: 좌표 → 법정동/행정동 코드 변환
- **엔드포인트**: `https://naveropenapi.apigw.ntruss.com/map-reversegeocode/v2/gc`
- **인증**: X-NCP-APIGW-API-KEY-ID, X-NCP-APIGW-API-KEY
- **파라미터**: `coords`, `orders=legalcode,admcode`

**응답 예시**:
```json
{
  "status": { "code": 0, "name": "ok" },
  "results": [{
    "name": "legalcode",
    "code": {
      "id": "1117010800",        // 법정동코드
      "type": "L",
      "mappingId": "03170108"    // 행정동코드
    },
    "region": {
      "area0": { "name": "kr" },
      "area1": { "name": "서울특별시" },
      "area2": { "name": "용산구" },
      "area3": { "name": "동자동" }
    }
  }]
}
```

### API 비교 분석

| API | 검색 기능 | 법정동코드 | 행정동코드 | 비용 | 제한사항 |
|-----|---------|-----------|-----------|------|---------|
| **Geocoding API** | 주소 → 좌표 | ❌ | ❌ | 유료 | 주소만 검색 |
| **Local Search API** | POI + 주소 | ❌ | ❌ | 무료* | 5개 결과 제한 |
| **Reverse Geocoding API** | 좌표 → 주소 | ✅ | ✅ | 유료 | 좌표 필수 |

> *무료 할당량 내에서 사용 가능

---

## 🏗 시스템 아키텍처

### 데이터 플로우

```
사용자 입력
    ↓
"서울역 스타벅스"
    ↓
┌─────────────────────────────────┐
│  Step 1: Local Search API       │
│  - 장소 검색                     │
│  - 주소 + 좌표 획득              │
└─────────────────────────────────┘
    ↓
{
  address: "서울특별시 용산구 동자동 43-205",
  mapx: "1269634",
  mapy: "375394"
}
    ↓
┌─────────────────────────────────┐
│  Step 2: Reverse Geocoding API  │
│  - 좌표 → 법정동/행정동 코드     │
└─────────────────────────────────┘
    ↓
{
  legalCode: "1117010800",
  adminCode: "03170108",
  region: { area1: "서울특별시", area2: "용산구", area3: "동자동" }
}
    ↓
┌─────────────────────────────────┐
│  Step 3: 데이터 통합             │
│  - 화면 표시용 데이터            │
│  - 백엔드 전송용 데이터          │
└─────────────────────────────────┘
    ↓
┌──────────────────┬──────────────────┐
│   화면 표시       │   백엔드 전송     │
│                  │                  │
│  "동자동 43-205"  │  legalCode:      │
│  "스타벅스        │  "1117010800"    │
│   서울역점"       │                  │
└──────────────────┴──────────────────┘
```

### 컴포넌트 구조

```
LocationSelector (기존)
    ├── API Service Layer (신규)
    │   ├── searchPlace() - Local Search API
    │   ├── reverseGeocode() - Reverse Geocoding API
    │   └── searchLocationWithCode() - 통합 함수
    │
    ├── Hook Layer (신규)
    │   ├── useLocationSearch() - 검색 로직
    │   └── useDebounce() - 성능 최적화
    │
    └── UI Layer (기존 개선)
        ├── 검색 입력
        ├── 결과 드롭다운
        └── 선택된 지역 표시
```

---

## 📊 실제 동작 예시

### "강남" 검색 시 워크플로우

#### **Step 1: 사용자 입력**
```
사용자 입력: "강남"
↓ (300ms debounce)
```

#### **Step 2: Local Search API 호출**
```typescript
GET https://openapi.naver.com/v1/search/local.json?query=강남&display=5

// 응답
{
  "items": [
    {
      "title": "강남역 2호선",
      "address": "서울특별시 강남구 강남대로 396",
      "roadAddress": "서울특별시 강남구 강남대로 396",
      "mapx": "1270475020",
      "mapy": "375173050",
      "category": "교통,지하철>2호선"
    },
    {
      "title": "강남역 신분당선",
      "address": "서울특별시 강남구 강남대로 지하 396",
      "roadAddress": "서울특별시 강남구 강남대로 지하 396",
      "mapx": "1270476000",
      "mapy": "375174000",
      "category": "교통,지하철>신분당선"
    },
    {
      "title": "강남구청",
      "address": "서울특별시 강남구 학동로 426",
      "roadAddress": "서울특별시 강남구 학동로 426",
      "mapx": "1270480000",
      "mapy": "375175000",
      "category": "공공,사회기관>구청"
    }
  ]
}
```

#### **Step 3: 드롭다운 표시 (미리보기)**
```
┌─────────────────────────────────────────┐
│ 🔍 강남                                  │
└─────────────────────────────────────────┘
  ┌───────────────────────────────────────┐
  │ 강남역 2호선                           │ ← 클릭 가능
  │ 서울특별시 강남구 강남대로 396         │
  ├───────────────────────────────────────┤
  │ 강남역 신분당선                        │ ← 클릭 가능
  │ 서울특별시 강남구 강남대로 지하 396    │
  ├───────────────────────────────────────┤
  │ 강남구청                               │ ← 클릭 가능
  │ 서울특별시 강남구 학동로 426           │
  └───────────────────────────────────────┘
```

#### **Step 4: 사용자 선택 - "강남역 2호선" 클릭**
```typescript
// Reverse Geocoding API 호출
GET https://naveropenapi.apigw.ntruss.com/map-reversegeocode/v2/gc?
    coords=1270475020,375173050&orders=legalcode,admcode&output=json

// 응답
{
  "status": { "code": 0, "name": "ok" },
  "results": [{
    "name": "legalcode",
    "code": {
      "id": "1168000000",        // 법정동코드
      "type": "L",
      "mappingId": "02680000"    // 행정동코드
    },
    "region": {
      "area0": { "name": "kr" },
      "area1": { "name": "서울특별시" },
      "area2": { "name": "강남구" },
      "area3": { "name": "역삼동" }
    }
  }]
}
```

#### **Step 5: 최종 데이터**
```typescript
// 화면 표시
displayName: "강남역 2호선"
displayAddress: "서울특별시 강남구 강남대로 396"

// 백엔드 전송
{
  legalCode: "1168000000",     // 법정동코드
  adminCode: "02680000",       // 행정동코드
  region: {
    sido: "서울특별시",
    sigungu: "강남구",
    dong: "역삼동"
  }
}
```

#### **API 호출 횟수**
- **검색 시**: Local Search API 1회
- **선택 시**: Reverse Geocoding API 1회
- **총**: 2회 (최적화됨 ✅)

---

## 💻 구현 계획

### Phase 1: API Service 구현

#### 1.1 환경 변수 설정
```typescript
// frontend/src/configs/env.ts
export const NAVER_CONFIG = {
  // Local Search API (개발자센터)
  SEARCH_CLIENT_ID: process.env.NEXT_PUBLIC_NAVER_CLIENT_ID!,
  SEARCH_CLIENT_SECRET: process.env.NEXT_PUBLIC_NAVER_CLIENT_SECRET!,

  // Reverse Geocoding API (클라우드)
  CLOUD_CLIENT_ID: process.env.NEXT_PUBLIC_NCP_CLIENT_ID!,
  CLOUD_CLIENT_SECRET: process.env.NEXT_PUBLIC_NCP_CLIENT_SECRET!,
};
```

```bash
# .env.local
NEXT_PUBLIC_NAVER_CLIENT_ID=your_client_id
NEXT_PUBLIC_NAVER_CLIENT_SECRET=your_client_secret
NEXT_PUBLIC_NCP_CLIENT_ID=your_ncp_client_id
NEXT_PUBLIC_NCP_CLIENT_SECRET=your_ncp_client_secret
```

#### 1.2 API Service 구현
```typescript
// frontend/src/services/location/naver-search.service.ts

import { NAVER_CONFIG } from '@/configs/env';

// 타입 정의
export interface LocalSearchResult {
  title: string;
  address: string;
  roadAddress: string;
  mapx: string;
  mapy: string;
  category: string;
  telephone?: string;
}

export interface ReverseGeocodeResult {
  legalCode: string;      // 법정동코드
  adminCode: string;      // 행정동코드
  region: {
    sido: string;         // 시/도
    sigungu: string;      // 시/군/구
    dong: string;         // 동
  };
}

export interface LocationData {
  // 화면 표시용
  displayAddress: string;
  displayName: string;

  // 백엔드 전송용
  legalCode: string;
  adminCode: string;
  region: ReverseGeocodeResult['region'];

  // 추가 정보
  coordinates: { x: string; y: string };
  category?: string;
}

/**
 * Step 1: 네이버 Local Search API 호출
 */
export async function searchPlace(query: string): Promise<LocalSearchResult[]> {
  const response = await fetch(
    `https://openapi.naver.com/v1/search/local.json?query=${encodeURIComponent(query)}&display=5`,
    {
      headers: {
        'X-Naver-Client-Id': NAVER_CONFIG.SEARCH_CLIENT_ID,
        'X-Naver-Client-Secret': NAVER_CONFIG.SEARCH_CLIENT_SECRET,
      },
    }
  );

  if (!response.ok) {
    throw new Error('Local Search API 호출 실패');
  }

  const data = await response.json();
  return data.items || [];
}

/**
 * Step 2: 네이버 Reverse Geocoding API 호출
 */
export async function reverseGeocode(
  coords: string
): Promise<ReverseGeocodeResult> {
  const response = await fetch(
    `https://naveropenapi.apigw.ntruss.com/map-reversegeocode/v2/gc?coords=${coords}&orders=legalcode,admcode&output=json`,
    {
      headers: {
        'X-NCP-APIGW-API-KEY-ID': NAVER_CONFIG.CLOUD_CLIENT_ID,
        'X-NCP-APIGW-API-KEY': NAVER_CONFIG.CLOUD_CLIENT_SECRET,
      },
    }
  );

  if (!response.ok) {
    throw new Error('Reverse Geocoding API 호출 실패');
  }

  const data = await response.json();
  const result = data.results?.[0];

  if (!result) {
    throw new Error('Reverse Geocoding 결과 없음');
  }

  return {
    legalCode: result.code.id,
    adminCode: result.code.mappingId,
    region: {
      sido: result.region.area1.name,
      sigungu: result.region.area2.name,
      dong: result.region.area3?.name || '',
    },
  };
}

/**
 * Step 3: 통합 검색 함수 (다중 결과 반환)
 * "강남" 검색 시 여러 결과를 드롭다운으로 표시하기 위해 배열 반환
 */
export async function searchLocationWithCode(
  query: string
): Promise<LocationData[]> {
  try {
    // 1. Local Search로 장소 검색
    const searchResults = await searchPlace(query);

    if (searchResults.length === 0) {
      return [];
    }

    // 2. 모든 결과에 대해 Reverse Geocoding 수행 (병렬 처리)
    const locationDataPromises = searchResults.map(async (place) => {
      const coords = `${place.mapx},${place.mapy}`;
      const geocodeResult = await reverseGeocode(coords);

      return {
        displayAddress: place.address,
        displayName: place.title.replace(/<\/?b>/g, ''), // HTML 태그 제거
        legalCode: geocodeResult.legalCode,
        adminCode: geocodeResult.adminCode,
        region: geocodeResult.region,
        coordinates: {
          x: place.mapx,
          y: place.mapy,
        },
        category: place.category,
      };
    });

    // 3. 병렬 처리로 성능 최적화
    return await Promise.all(locationDataPromises);
  } catch (error) {
    console.error('Location search failed:', error);
    return [];
  }
}

/**
 * Step 3-1: 최적화된 검색 함수 (선택 시 상세 조회 방식)
 * 드롭다운에는 간단한 미리보기만 표시하고, 선택 시 법정동 코드 조회
 */
export interface LocationPreview {
  displayName: string;
  displayAddress: string;
  coordinates: { x: string; y: string };
  category?: string;
}

export async function searchLocationPreview(
  query: string
): Promise<LocationPreview[]> {
  try {
    const searchResults = await searchPlace(query);

    return searchResults.map(place => ({
      displayName: place.title.replace(/<\/?b>/g, ''),
      displayAddress: place.address,
      coordinates: { x: place.mapx, y: place.mapy },
      category: place.category,
    }));
  } catch (error) {
    console.error('Location preview search failed:', error);
    return [];
  }
}

export async function getLocationDetail(
  coords: string
): Promise<ReverseGeocodeResult> {
  return await reverseGeocode(coords);
}
```

### Phase 2: Custom Hook 구현

```typescript
// frontend/src/hooks/useLocationSearch.ts

import { useState, useCallback, useMemo } from 'react';
import { searchLocationWithCode, LocationData } from '@/services/location/naver-search.service';
import { debounce } from 'lodash';

export function useLocationSearch() {
  const [results, setResults] = useState<LocationData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const searchLocation = useCallback(async (query: string) => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const locationResults = await searchLocationWithCode(query);
      setResults(locationResults); // 배열 그대로 설정
    } catch (err) {
      setError('검색 중 오류가 발생했습니다.');
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Debounce 적용 (300ms)
  const debouncedSearch = useMemo(
    () => debounce(searchLocation, 300),
    [searchLocation]
  );

  return {
    results,
    isLoading,
    error,
    search: debouncedSearch,
  };
}
```

### Phase 3: LocationSelector 개선

```typescript
// frontend/src/components/shared/location-selector.tsx

'use client';

import { useState, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import { useLocationSearch } from '@/hooks/useLocationSearch';
import { LocationData } from '@/services/location/naver-search.service';

export interface LocationSelectorProps {
  onLocationSelect?: (location: LocationData) => void;
  selectedLocation?: LocationData | null;
  searchPlaceholder?: string;
}

export function LocationSelector({
  onLocationSelect,
  selectedLocation,
  searchPlaceholder = '장소 또는 지역을 검색해보세요 (예: 서울역 스타벅스)',
}: LocationSelectorProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const { results, isLoading, error, search } = useLocationSearch();

  // 검색어 변경 시 API 호출
  useEffect(() => {
    search(searchQuery);
  }, [searchQuery, search]);

  // 검색 결과 선택
  const handleSelectLocation = (location: LocationData) => {
    if (onLocationSelect) {
      onLocationSelect(location);
    }
    setSearchQuery('');
    setIsDropdownOpen(false);
  };

  // 선택 해제
  const handleClearSelection = () => {
    if (onLocationSelect) {
      onLocationSelect(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* 검색 입력 */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onFocus={() => setIsDropdownOpen(true)}
          placeholder={searchPlaceholder}
          className="w-full pl-12 pr-4 py-4 border border-neutral-200 rounded-full focus:ring-2 focus:ring-black focus:border-transparent outline-none"
        />
        {isLoading && (
          <div className="absolute right-4 top-1/2 -translate-y-1/2">
            <div className="w-5 h-5 border-2 border-neutral-300 border-t-black rounded-full animate-spin" />
          </div>
        )}
      </div>

      {/* 검색 결과 드롭다운 */}
      {isDropdownOpen && !error && results.length > 0 && (
        <div className="absolute z-10 left-0 right-0 mt-2 bg-white border border-neutral-200 rounded-2xl shadow-lg overflow-hidden">
          {results.map((location, index) => (
            <button
              key={index}
              onClick={() => handleSelectLocation(location)}
              className="w-full text-left px-6 py-4 hover:bg-gray-50 border-b border-neutral-100 last:border-b-0"
            >
              <div className="font-medium text-neutral-800">
                {location.displayName}
              </div>
              <div className="text-sm text-neutral-500 mt-1">
                {location.displayAddress}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* 에러 표시 */}
      {error && (
        <div className="text-sm text-red-500 mt-2">{error}</div>
      )}

      {/* 선택된 위치 표시 */}
      {selectedLocation && (
        <div className="flex items-center justify-between px-5 py-3 bg-neutral-50 rounded-full">
          <div>
            <div className="font-medium text-neutral-800">
              {selectedLocation.displayName}
            </div>
            <div className="text-sm text-neutral-500">
              {selectedLocation.displayAddress}
            </div>
          </div>
          <button
            onClick={handleClearSelection}
            className="p-1 hover:bg-neutral-200 rounded-full"
          >
            <X className="w-5 h-5 text-neutral-500" />
          </button>
        </div>
      )}
    </div>
  );
}
```

### Phase 4: 백엔드 연동

```typescript
// 캠페인 생성 시 위치 정보 전송
async function createCampaign(formData: CampaignFormData) {
  const response = await fetch('/api/campaigns', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...formData,
      location: {
        legalCode: selectedLocation.legalCode,     // "1117010800"
        adminCode: selectedLocation.adminCode,     // "03170108"
        displayAddress: selectedLocation.displayAddress,
        region: selectedLocation.region,
      },
    }),
  });

  return response.json();
}
```

---

## ⚙️ 성능 최적화

### 1. Debounce 적용
- 사용자 입력 300ms 대기 후 API 호출
- 불필요한 API 호출 최소화

### 2. 다중 결과 처리 최적화

#### 문제점 분석
"강남" 검색 시 여러 결과를 드롭다운으로 표시할 때:
- Local Search API: 1회 호출 (최대 5개 결과)
- Reverse Geocoding API: **5회 호출** (각 결과마다)
- **총 6회 API 호출** → 비용 및 성능 문제

#### 해결 방법 A: 병렬 처리 (기본 방식)
```typescript
// 모든 결과에 법정동 코드 포함
const locationDataPromises = searchResults.map(async (place) => {
  const coords = `${place.mapx},${place.mapy}`;
  const geocodeResult = await reverseGeocode(coords);
  return { ...place, ...geocodeResult };
});

// 병렬 처리로 응답 시간 단축
return await Promise.all(locationDataPromises);
```

**장점:**
- 드롭다운에서 바로 법정동 코드 확인 가능
- 선택 시 추가 API 호출 불필요

**단점:**
- API 호출 횟수 많음 (최대 6회)
- 초기 로딩 시간 증가 가능

#### 해결 방법 B: 지연 로딩 (추천)
```typescript
// Step 1: 드롭다운에는 미리보기만 표시
const previews = await searchLocationPreview(query);
// → Local Search만 호출 (1회)

// Step 2: 사용자가 선택한 항목만 상세 조회
const handleSelectLocation = async (preview: LocationPreview) => {
  const coords = `${preview.coordinates.x},${preview.coordinates.y}`;
  const detail = await getLocationDetail(coords);
  // → Reverse Geocoding 1회만 호출

  onLocationSelect({
    ...preview,
    legalCode: detail.legalCode,
    adminCode: detail.adminCode,
    region: detail.region,
  });
};
```

**장점:**
- API 호출 최소화 (검색 1회 + 선택 시 1회 = 총 2회)
- 빠른 드롭다운 표시

**단점:**
- 선택 시 약간의 지연 발생 가능 (로딩 인디케이터로 해결)

#### 구현 예시: LocationSelector with 지연 로딩

```typescript
export function LocationSelector({
  onLocationSelect,
  selectedLocation,
}: LocationSelectorProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [previews, setPreviews] = useState<LocationPreview[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSelecting, setIsSelecting] = useState(false);

  // 1. 검색: 미리보기만 로드
  const debouncedSearch = useMemo(
    () => debounce(async (query: string) => {
      if (!query.trim()) {
        setPreviews([]);
        return;
      }

      setIsLoading(true);
      try {
        const results = await searchLocationPreview(query);
        setPreviews(results);
      } finally {
        setIsLoading(false);
      }
    }, 300),
    []
  );

  useEffect(() => {
    debouncedSearch(searchQuery);
  }, [searchQuery, debouncedSearch]);

  // 2. 선택: 상세 정보 조회
  const handleSelectLocation = async (preview: LocationPreview) => {
    setIsSelecting(true);
    try {
      const coords = `${preview.coordinates.x},${preview.coordinates.y}`;
      const detail = await getLocationDetail(coords);

      const locationData: LocationData = {
        displayName: preview.displayName,
        displayAddress: preview.displayAddress,
        legalCode: detail.legalCode,
        adminCode: detail.adminCode,
        region: detail.region,
        coordinates: preview.coordinates,
        category: preview.category,
      };

      onLocationSelect(locationData);
      setSearchQuery('');
      setPreviews([]);
    } catch (error) {
      console.error('Failed to get location detail:', error);
    } finally {
      setIsSelecting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* 검색 입력 */}
      <div className="relative">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="장소 또는 지역을 검색해보세요 (예: 강남)"
          className="w-full pl-12 pr-4 py-4 border rounded-full"
        />
        {isLoading && <LoadingSpinner />}
      </div>

      {/* 드롭다운 - 미리보기 */}
      {previews.length > 0 && (
        <div className="absolute z-10 w-full bg-white border rounded-2xl shadow-lg">
          {previews.map((preview, index) => (
            <button
              key={index}
              onClick={() => handleSelectLocation(preview)}
              disabled={isSelecting}
              className="w-full text-left px-6 py-4 hover:bg-gray-50 border-b last:border-b-0"
            >
              <div className="font-medium">{preview.displayName}</div>
              <div className="text-sm text-gray-500">{preview.displayAddress}</div>
            </button>
          ))}
        </div>
      )}

      {/* 선택 로딩 */}
      {isSelecting && (
        <div className="text-sm text-gray-500">위치 정보를 가져오는 중...</div>
      )}
    </div>
  );
}
```

### 3. 캐싱 전략
```typescript
// 검색 결과 캐싱 (메모리)
const searchCache = new Map<string, LocationData[]>();

export async function searchLocationWithCode(query: string) {
  const cacheKey = query.toLowerCase().trim();

  if (searchCache.has(cacheKey)) {
    return searchCache.get(cacheKey)!;
  }

  const results = await fetchLocationData(query);
  searchCache.set(cacheKey, results);

  return results;
}
```

### 4. API 호출 횟수 비교

**시나리오: "강남" 검색 → 5개 결과 → 사용자가 1개만 선택**

| 방식 | 검색 시 | 선택 시 | 총 호출 | 비고 |
|-----|--------|--------|---------|------|
| **방법 A: 전체 로드** | Local 1회 + Reverse 5회 | 0회 | **6회** | 모든 항목 즉시 준비 |
| **방법 B: 지연 로딩** ⭐ | Local 1회 | Reverse 1회 | **2회** | 선택한 항목만 조회 |

**사용자가 5개 모두 선택하는 경우:**
- 방법 A: 6회 (동일)
- 방법 B: 1 + 5 = 6회 (동일)

**✅ 권장: 방법 B (지연 로딩)**
- 일반적으로 사용자는 1~2개만 선택 → **2~3회로 감소**
- 최악의 경우에도 6회로 동일
- API 비용 절감 및 초기 로딩 속도 개선

---

## 🛡 에러 처리 및 Fallback

### 에러 시나리오

| 에러 케이스 | 처리 방법 |
|-----------|---------|
| Local Search API 실패 | Mock 데이터 Fallback |
| Reverse Geocoding API 실패 | 주소만 표시, 법정동 코드 null |
| 네트워크 오류 | 재시도 로직 (최대 3회) |
| 검색 결과 없음 | 안내 메시지 표시 |

### Fallback 구현
```typescript
export async function searchLocationWithCode(query: string) {
  try {
    // API 호출 로직
  } catch (error) {
    // Fallback: Mock 데이터 사용
    return searchFromMockData(query);
  }
}

function searchFromMockData(query: string) {
  const matches = MOCK_LOCATIONS.filter(loc =>
    loc.toLowerCase().includes(query.toLowerCase())
  );

  return matches.map(address => ({
    displayAddress: address,
    displayName: address,
    legalCode: null,  // 백엔드에서 주소 파싱 필요
    adminCode: null,
    region: { sido: '', sigungu: '', dong: '' },
    coordinates: { x: '', y: '' },
  }));
}
```

---

## 📊 테스트 계획

### 단위 테스트
```typescript
describe('Location Search Service', () => {
  it('should search place successfully', async () => {
    const results = await searchPlace('서울역 스타벅스');
    expect(results).toHaveLength(5);
    expect(results[0]).toHaveProperty('address');
  });

  it('should get legal/admin code from coordinates', async () => {
    const result = await reverseGeocode('1269634,375394');
    expect(result.legalCode).toBe('1117010800');
    expect(result.adminCode).toBe('03170108');
  });

  it('should handle API errors gracefully', async () => {
    const result = await searchLocationWithCode('invalid-query');
    expect(result).toBeNull();
  });
});
```

### 통합 테스트
- [ ] "서울역 스타벅스" 검색 시 올바른 주소 표시
- [ ] 법정동/행정동 코드가 정확히 추출되는지 확인
- [ ] API 에러 시 Fallback 동작 확인
- [ ] 성능: 검색 응답 시간 300ms 이내

### E2E 테스트
- [ ] 사용자가 장소 검색 → 결과 선택 → 캠페인 생성 플로우
- [ ] 백엔드에 올바른 법정동 코드가 전달되는지 확인

---

## 📅 일정 및 마일스톤

### Sprint 1 (1주차)
- [x] API 조사 및 선정
- [x] 계획서 작성
- [ ] API 키 발급 (네이버 개발자센터 + 클라우드)
- [ ] 환경 변수 설정

### Sprint 2 (2주차)
- [ ] API Service Layer 구현
- [ ] Custom Hook 구현
- [ ] 단위 테스트 작성

### Sprint 3 (3주차)
- [ ] LocationSelector 개선
- [ ] UI/UX 개선
- [ ] 통합 테스트

### Sprint 4 (4주차)
- [ ] 백엔드 연동
- [ ] E2E 테스트
- [ ] 성능 최적화
- [ ] 프로덕션 배포

---

## 💰 비용 예측

### API 비용
| API | 무료 할당량 | 초과 비용 | 예상 사용량 |
|-----|-----------|----------|------------|
| Local Search API | 25,000건/일 | 개발자센터 약관 참고 | 1,000건/일 |
| Reverse Geocoding API | 100,000건/월 | 초과분 유료 | 1,000건/월 |

### 예상 월간 비용
- **무료 범위 내 사용 가능** (초기 단계)
- 사용량 증가 시 유료 전환 검토 필요

---

## 🚀 배포 전략

### 단계별 배포
1. **개발 환경**: Mock 데이터 + API 동시 지원
2. **스테이징**: API 우선, Mock Fallback
3. **프로덕션**: API 전용 (Mock 제거)

### Feature Flag
```typescript
const USE_REAL_API = process.env.NEXT_PUBLIC_USE_LOCATION_API === 'true';

export function LocationSelector() {
  if (USE_REAL_API) {
    return <LocationSelectorWithAPI />;
  }
  return <LocationSelectorWithMock />;
}
```

---

## 📚 참고 문서

### API 문서
- [네이버 Local Search API](https://developers.naver.com/docs/serviceapi/search/local/local.md)
- [네이버 Reverse Geocoding API](https://api.ncloud-docs.com/docs/ai-naver-mapsreversegeocoding-gc)
- [네이버 지도 API v3](https://navermaps.github.io/maps.js.ncp/)

### 관련 문서
- [frontend-restructuring-plan.md](./frontend-restructuring-plan.md)
- [design-system-implementation-plan.md](./design-system-implementation-plan.md)

---

## ✅ 체크리스트

### API 준비
- [ ] 네이버 개발자센터 계정 생성
- [ ] Local Search API 키 발급
- [ ] 네이버 클라우드 플랫폼 계정 생성
- [ ] Reverse Geocoding API 키 발급
- [ ] 환경 변수 설정 완료

### 개발
- [ ] API Service 구현
- [ ] Custom Hook 구현
- [ ] LocationSelector 개선
- [ ] 에러 처리 구현
- [ ] 테스트 코드 작성

### 배포
- [ ] 개발 환경 배포
- [ ] 스테이징 테스트
- [ ] 프로덕션 배포
- [ ] 모니터링 설정

---

## ✅ 구현 완료 사항

### 구현 날짜: 2025-10-05

### 1. API 통합 완료

#### 1.1 환경 변수 설정 ✅
```bash
# .env.local
NEXT_PUBLIC_NAVER_CLIENT_ID=Wzo7qZOnxnxhh3nUEOEz
NEXT_PUBLIC_NAVER_CLIENT_SECRET=AoySkuexTk
NEXT_PUBLIC_NAVER_MAP_CLIENT_ID=gpox4rf4zw
NEXT_PUBLIC_NAVER_MAP_CLIENT_SECRET=f30MXuuyPeG38SW3KBk6LGnTZzmlsT8QgbfVPbRI
```

#### 1.2 Next.js API Routes (CORS 우회) ✅
- **`/api/location/search/route.ts`**: Local Search API 프록시
- **`/api/location/geocode/route.ts`**: Reverse Geocoding API 프록시

**주요 해결 사항:**
- ❌ 브라우저에서 직접 호출 시 CORS 에러 발생
- ✅ Next.js API Route를 통한 서버사이드 프록시로 해결

#### 1.3 좌표 변환 구현 ✅
```typescript
// 네이버 지도 좌표(KATEC) → 경위도(WGS84) 변환
function convertToLatLng(mapx: string, mapy: string): string {
  const lng = Number(mapx) / 10000000;
  const lat = Number(mapy) / 10000000;
  return `${lng},${lat}`;
}
```

**발견한 문제:**
- Local Search API는 KATEC 좌표계 반환
- Reverse Geocoding API는 WGS84 경위도 필요
- 10,000,000으로 나누어 변환 적용

### 2. 서비스 레이어 구현 ✅

#### 파일: `frontend/src/services/location/naver-search.service.ts`

**핵심 함수 (방법 B - 지연 로딩):**

1. **`searchLocationPreview(query: string)`**
   - Local Search API만 호출 (1회)
   - 미리보기 목록 반환
   - 드롭다운 표시용

2. **`getLocationDetail(preview: LocationPreview)`**
   - 선택된 항목에 대해서만 Reverse Geocoding API 호출 (1회)
   - 법정동/행정동 코드 포함한 상세 정보 반환
   - 백엔드 전송용

### 3. API 테스트 결과 ✅

#### 테스트 1: Local Search API
```json
// 검색: "강남"
// 결과: 5개 성공
[
  {
    "title": "강남구청",
    "address": "서울특별시 강남구 삼성동 16-1",
    "coordinates": { "x": "1270475020", "y": "375173050" }
  },
  {
    "title": "코엑스",
    "address": "서울특별시 강남구 삼성동 159",
    "coordinates": { "x": "1270594274", "y": "375116620" }
  }
]
```

#### 테스트 2: Reverse Geocoding API
```json
// 입력: 강남구청 좌표 (127.047502, 37.517305)
// 결과: 성공
{
  "legalCode": "1168010500",
  "adminCode": "09680105",
  "region": {
    "sido": "서울특별시",
    "sigungu": "강남구",
    "dong": "삼성동"
  }
}
```

### 4. 트러블슈팅 기록

#### 문제 1: CORS 에러
- **증상**: 브라우저에서 직접 Naver API 호출 시 CORS 차단
- **해결**: Next.js API Routes로 서버사이드 프록시 구현

#### 문제 2: 401 Authentication Failed
- **증상**: Reverse Geocoding API 호출 시 401 에러
- **원인**: 잘못된 엔드포인트 및 헤더 사용
  - ❌ `https://naveropenapi.apigw.ntruss.com/...` (AI·NAVER API)
  - ❌ `X-NCP-APIGW-API-KEY-ID` (대문자)
- **해결**:
  - ✅ `https://maps.apigw.ntruss.com/...` (Maps API)
  - ✅ `x-ncp-apigw-api-key-id` (소문자)

#### 문제 3: 400 좌표검색 실패
- **증상**: Reverse Geocoding API 호출 시 400 에러
- **원인**: 좌표 형식 불일치 (KATEC vs WGS84)
- **해결**: `convertToLatLng()` 함수로 좌표 변환 (÷ 10,000,000)

### 5. 성능 최적화 적용 ✅

#### 방법 B (지연 로딩) 적용
- **검색 시**: Local Search API 1회만 호출
- **선택 시**: Reverse Geocoding API 1회만 호출
- **총 API 호출**: 2회 (방법 A 대비 67% 감소)

### 6. 다음 단계 (Pending)

#### Phase 2: LocationSelector 통합
- [ ] `searchLocationPreview()` 함수를 LocationSelector에 연결
- [ ] 드롭다운 선택 시 `getLocationDetail()` 호출
- [ ] debounce 적용 (300ms)
- [ ] 로딩 상태 UI 추가

#### Phase 3: 백엔드 연동
- [ ] 선택된 LocationDetail을 백엔드로 전송
- [ ] legalCode, adminCode 활용한 AI 매체 추천 테스트

### 7. 파일 구조

```
frontend/
├── src/
│   ├── app/
│   │   └── api/
│   │       └── location/
│   │           ├── search/route.ts          # Local Search 프록시
│   │           └── geocode/route.ts         # Reverse Geocoding 프록시
│   │
│   └── services/
│       └── location/
│           └── naver-search.service.ts      # 핵심 로직 (지연 로딩)
│
└── .env.local                               # API 키 설정
```

### 8. 사용 예시

```typescript
// 1. 검색: 미리보기 목록
const previews = await searchLocationPreview("강남");

// 2. 드롭다운 표시
{previews.map(preview => (
  <button onClick={() => handleSelect(preview)}>
    {preview.displayName} - {preview.displayAddress}
  </button>
))}

// 3. 선택: 상세 정보 조회
const handleSelect = async (preview: LocationPreview) => {
  const detail = await getLocationDetail(preview);

  // 백엔드 전송
  await createCampaign({
    location: {
      legalCode: detail.legalCode,
      adminCode: detail.adminCode,
      displayAddress: detail.displayAddress,
    }
  });
};
```

---

## 📝 변경 이력

| 버전 | 날짜 | 변경 내용 | 작성자 |
|-----|------|---------|--------|
| 1.0 | 2025-10-05 | 최초 작성 | Frontend Team |
| 1.1 | 2025-10-05 | 다중 결과 처리 및 성능 최적화 반영<br/>- 단일 결과 → 다중 결과 배열 반환<br/>- 지연 로딩 방식 추가 (검색 1회 + 선택 1회)<br/>- "강남" 검색 시 드롭다운 표시 예시 추가<br/>- API 호출 최적화 방안 상세 설명 | Frontend Team |
| 1.2 | 2025-10-05 | **구현 완료 사항 추가**<br/>- API 통합 완료 (Local Search + Reverse Geocoding)<br/>- Next.js API Routes로 CORS 해결<br/>- 좌표 변환 로직 구현 (KATEC → WGS84)<br/>- 방법 B(지연 로딩) 서비스 레이어 구현<br/>- API 테스트 성공 및 트러블슈팅 기록 | Frontend Team |

---

## 🤝 기여자

- Frontend Team
- Backend Team (API 연동 협의)
- QA Team (테스트 지원)
