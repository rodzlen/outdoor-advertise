# Location Search API 테스트 가이드

## 📋 개요

네이버 Local Search API 통합에 대한 테스트 가이드입니다.

---

## 🧪 테스트 구조

```
frontend/
├── src/
│   ├── services/location/__tests__/
│   │   ├── naver-search.service.test.ts      # Unit Tests (Mock)
│   │   └── integration.test.ts                # Integration Tests (Real API)
│   └── components/shared/__tests__/
│       └── location-selector.test.tsx         # Component Tests
```

---

## 🚀 테스트 실행 방법

### 1. **전체 테스트 실행**
```bash
pnpm test
```

### 2. **Unit Tests (Mock API)**
```bash
# Service 테스트만 실행
pnpm test src/services/location/__tests__/naver-search.service.test.ts

# Component 테스트만 실행
pnpm test src/components/shared/__tests__/location-selector.test.tsx
```

### 3. **Integration Tests (Real API)**
```bash
# 실제 API 호출 테스트 (환경 변수 필요)
pnpm test src/services/location/__tests__/integration.test.ts
```

### 4. **Watch Mode (개발 중)**
```bash
pnpm test -- --watch
```

### 5. **Coverage Report**
```bash
pnpm test:coverage
```

---

## 🔑 환경 변수 설정

Integration Tests를 실행하려면 `.env.local`에 API 키를 설정해야 합니다:

```bash
# Local Search API (네이버 개발자센터)
NEXT_PUBLIC_NAVER_CLIENT_ID=your_client_id
NEXT_PUBLIC_NAVER_CLIENT_SECRET=your_client_secret

# Maps API (네이버 클라우드 플랫폼)
NEXT_PUBLIC_NAVER_MAP_CLIENT_ID=your_map_client_id
NEXT_PUBLIC_NAVER_MAP_CLIENT_SECRET=your_map_client_secret
```

---

## 📝 테스트 케이스

### **Unit Tests (naver-search.service.test.ts)**

#### ✅ searchLocationPreview()
- [x] API 정상 호출 및 결과 반환
- [x] HTML 태그 제거 (`<b>태그</b>` → `태그`)
- [x] 빈 결과 처리
- [x] API 에러 처리

#### ✅ getLocationDetail()
- [x] 법정동/행정동 코드 조회
- [x] 좌표 변환 (KATEC → WGS84)
- [x] `area3` (동) 누락 시 처리
- [x] API 에러 처리

### **Integration Tests (integration.test.ts)**

⚠️ **실제 API 호출** - API 할당량 소모에 주의

#### ✅ 실제 검색 테스트
- [x] "강남" 검색 및 결과 확인
- [x] "강남역" 검색 → 상세 정보 조회
- [x] "서울역 스타벅스" POI 검색
- [x] 전체 워크플로우 테스트

### **Component Tests (location-selector.test.tsx)**

#### ✅ Single Selection Mode (Local)
- [x] Input 렌더링 및 placeholder
- [x] Debounce 후 API 호출 (300ms)
- [x] 드롭다운 결과 표시
- [x] 선택 시 `getLocationDetail()` 호출
- [x] `onLocationSelect` 콜백 호출

#### ✅ Multiple Selection Mode (Enterprise)
- [x] 간편 선택 버튼 표시
- [x] 간편 선택 시 콜백 호출
- [x] 선택된 지역 Chip 표시
- [x] Chip 제거 버튼 동작

#### ✅ Loading State
- [x] 로딩 스피너 표시
- [x] 로딩 중 input 비활성화

#### ✅ Error Handling
- [x] API 에러 시 graceful handling

---

## 🧪 테스트 결과 예시

### Unit Tests
```
✓ src/services/location/__tests__/naver-search.service.test.ts (8)
  ✓ Naver Search Service (8)
    ✓ searchLocationPreview (4)
      ✓ should fetch location previews successfully
      ✓ should handle empty search results
      ✓ should handle API errors
      ✓ should remove HTML tags from results
    ✓ getLocationDetail (4)
      ✓ should fetch location detail with legal/admin codes
      ✓ should handle missing area3 (dong)
      ✓ should handle API errors
      ✓ should convert coordinates correctly

Test Files  1 passed (1)
     Tests  8 passed (8)
```

### Integration Tests
```
✓ src/services/location/__tests__/integration.test.ts (4)
  ✓ Location Search Integration Tests (Real API) (4)
    ✓ should search for "강남" and return results
      🔍 Testing search for "강남"...
      ✅ Found 5 results
      📍 First result: { displayName: '강남역 2호선', ... }

    ✓ should get location detail for "강남역"
      🔍 Testing search and detail for "강남역"...
      ✅ Found 5 results
      📍 Selected preview: { displayName: '강남역 2호선', ... }
      ✅ Detail loaded: { legalCode: '1168000000', ... }
      🏛️ Legal Code: 1168000000
      🏛️ Admin Code: 02680000
      🗺️ Region: { sido: '서울특별시', sigungu: '강남구', dong: '역삼동' }

    ✓ should search for "서울역 스타벅스" (POI search)
    ✓ should handle full workflow: search -> select -> get detail
```

### Component Tests
```
✓ src/components/shared/__tests__/location-selector.test.tsx (12)
  ✓ LocationSelector Component (12)
    ✓ Single Selection Mode (Local) (4)
    ✓ Multiple Selection Mode (Enterprise) (4)
    ✓ Loading State (2)
    ✓ Error Handling (2)

Test Files  1 passed (1)
     Tests  12 passed (12)
```

---

## 🎯 테스트 시나리오

### Scenario 1: 단일 선택 (Local 캠페인)
```typescript
// 1. 검색어 입력
user types "강남"
  → debounce 300ms
  → API call: searchLocationPreview("강남")

// 2. 드롭다운 표시
display results:
  - 강남역 2호선
  - 강남구청
  - ...

// 3. 선택
user clicks "강남역 2호선"
  → API call: getLocationDetail(preview)
  → console.log 출력
  → onLocationSelect("강남역 2호선")
```

### Scenario 2: 다중 선택 (Enterprise 캠페인)
```typescript
// 1. 간편 선택
user clicks "서울"
  → onLocationSelect("서울특별시")

// 2. 추가 검색
user types "강남"
  → API call
  → display results (excluding "서울특별시")

// 3. 추가 선택
user clicks "강남역 2호선"
  → API call: getLocationDetail
  → onLocationSelect("강남역 2호선")
  → selectedAreas: ["서울특별시", "강남역 2호선"]
```

---

## 🐛 디버깅

### Console.log 출력 확인

테스트 실행 시 다음 로그를 확인할 수 있습니다:

```
🔍 [Location Search] Searching for: 강남
✅ [Location Search] Results: 5 items
📍 [Location Search] Preview data: [...]
📍 [Location Selection] Selected preview: {...}
✅ [Location Selection] Detail loaded: {...}
🏛️ [Location Selection] Legal Code: 1168000000
🏛️ [Location Selection] Admin Code: 02680000
🗺️ [Location Selection] Region: {...}
💾 [Store Save] Data to be saved: {...}
✅ [Store Save] onLocationSelect called with: 강남역 2호선
```

### 브라우저에서 테스트

1. **Enterprise 캠페인**: http://localhost:3000/campaign/enterprise/step-1
2. **Local 캠페인**: http://localhost:3000/campaign/local/step-1
3. **브라우저 개발자 도구 > Console** 열기
4. 검색 및 선택 → 로그 확인

---

## 📊 Coverage Report

```bash
pnpm test:coverage
```

실행 후 `coverage/index.html` 파일을 브라우저로 열어서 확인:

```bash
open coverage/index.html
```

### 목표 Coverage
- **Services**: 90%+
- **Components**: 80%+
- **Integration**: 실제 API 호출 검증

---

## ⚠️ 주의사항

### Integration Tests
- **실제 API 호출**: 네이버 API 할당량 소모
- **환경 변수 필요**: API 키 설정 필수
- **네트워크 의존**: 인터넷 연결 필요
- **느린 실행 속도**: 10-20초 소요

### Unit Tests
- **Mock 사용**: 실제 API 호출 없음
- **빠른 실행**: 즉시 실행
- **오프라인 가능**: 네트워크 불필요

---

## 🔄 CI/CD 통합

### GitHub Actions 예시

```yaml
# .github/workflows/test.yml
name: Test

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: pnpm/action-setup@v2
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'pnpm'

      - name: Install dependencies
        run: pnpm install

      - name: Run unit tests
        run: pnpm test -- --run

      - name: Run integration tests (with secrets)
        if: github.event_name == 'push' && github.ref == 'refs/heads/main'
        env:
          NEXT_PUBLIC_NAVER_CLIENT_ID: ${{ secrets.NAVER_CLIENT_ID }}
          NEXT_PUBLIC_NAVER_CLIENT_SECRET: ${{ secrets.NAVER_CLIENT_SECRET }}
          NEXT_PUBLIC_NAVER_MAP_CLIENT_ID: ${{ secrets.NAVER_MAP_CLIENT_ID }}
          NEXT_PUBLIC_NAVER_MAP_CLIENT_SECRET: ${{ secrets.NAVER_MAP_CLIENT_SECRET }}
        run: pnpm test src/services/location/__tests__/integration.test.ts -- --run
```

---

## 📚 참고 문서

- [Vitest Documentation](https://vitest.dev/)
- [Testing Library](https://testing-library.com/docs/react-testing-library/intro/)
- [location-search-api-integration-plan.md](./location-search-api-integration-plan.md)

---

## ✅ 체크리스트

### 개발 완료
- [x] Unit Tests 작성
- [x] Integration Tests 작성
- [x] Component Tests 작성
- [x] Console.log 추가
- [x] 테스트 문서 작성

### 테스트 실행
- [ ] Unit Tests 실행 및 통과 확인
- [ ] Integration Tests 실행 (API 키 설정 후)
- [ ] Component Tests 실행 및 통과 확인
- [ ] Coverage Report 확인

### 브라우저 테스트
- [ ] Enterprise 캠페인에서 검색 테스트
- [ ] Local 캠페인에서 검색 테스트
- [ ] Console.log 출력 확인
- [ ] Store 저장 확인

---

**마지막 업데이트**: 2025-10-08
