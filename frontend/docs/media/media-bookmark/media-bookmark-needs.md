### 2.16 관심 매체 페이지

#### 2.16.1 페이지 개요
- **목적**: 사용자가 북마크한 관심 매체들을 카테고리별로 관리하고 확인
- **접근 경로**: 상단 GNB > "관심 매체" 메뉴 클릭

#### 2.16.2 페이지 구조

##### 헤더 (GNB)
- **로고**: "adrover" (좌측, 클릭 시 홈으로 이동)
- **메인 메뉴** (중앙):
  - 캠페인 생성
  - 매체 찾기
  - 캠페인
  - 관심 매체 (현재 페이지 - 굵은 글씨로 강조)
- **프로필 아이콘** (우측): 원형 프로필 버튼

##### 카테고리 탭
- **위치**: GNB 아래 고정
- **탭 구성**:
  - 전광판 광고 (기본 선택)
  - 지하철 광고
  - 버스정류장 광고
  - 아파트 엘리베이터 광고
- **스타일**:
  - 선택된 탭: 검정색 텍스트(#111111) + 하단 2px 검정 밑줄
  - 비선택 탭: 회색 텍스트(#767676)
  - 탭 간격: padding 15px

#### 2.16.3 매체 카드 그리드

##### 레이아웃
- **그리드 구성**: 4열 x n행
- **카드 간격**: 37px (가로), 20px (세로)
- **좌우 여백**: 80px
- **카드 크기**: 333px (너비)

##### 카드 구성 요소
1. **이미지 영역**:
   - 크기: 333x333px (1:1 비율)
   - 모서리: 24px radius
   - 북마크 아이콘: 우측 상단 20px 여백
   - 북마크 상태: 선택됨 (채워진 아이콘)

2. **정보 영역**:
   - **매체명**: Pretendard SemiBold, 14px, #111111
   - **위치**: Pretendard Regular, 14px, #555555
   - **가격**: Pretendard SemiBold, 18px, #111111
   - 형식: "3백만 원/월"

#### 2.16.4 인터랙션

##### 매체 유형 필터 버튼
- **동작 방식**: 단일 선택 방식 (라디오 버튼 형태)
- **클릭 시**:
  - 해당 유형에 해당하는 매체 카드만 리스트에 표시
  - 다른 필터 클릭 시 기존 필터 해제 후 새 필터 적용
- **선택 상태**:
  - 선택된 버튼: Pretendard SemiBold, #111111, 하단 2px 밑줄
  - 비선택 버튼: Pretendard Regular, #767676, 밑줄 없음
- **트랜지션**: 부드러운 전환 효과 적용

##### 북마크 토글
- **초기 상태**: 관심 매체 페이지는 기본적으로 모든 북마크가 Selected 상태
- **클릭 동작**:
  1. Selected → Default 상태로 전환
  2. 해당 세션 내에서는 선택 해제 상태 유지
  3. 페이지 새로고침 또는 재진입 시 선택 해제된 매체 카드 자동 삭제
- **상태 관리**:
  - 선택 해제 시: 즉시 삭제하지 않고 세션 내 유지
  - 새로고침/재진입 시: 선택 해제된 항목들 일괄 삭제
- **시각적 피드백**:
  - 북마크 아이콘 상태 변경 (채워진 → 빈 아이콘)
  - 그림자 효과 적용 (shadow: 0px 4px 10px rgba(0,0,0,0.16))

##### 매체 카드 클릭
- **클릭 영역**: 이미지 영역 클릭 시
- **동작**: [3-3] 매체 상세 페이지로 이동
- **경로**: `/media/{mediaId}`
- **트랜지션**: 페이지 전환 애니메이션

##### 카드 호버
- **효과**: 그림자 효과 추가
- **커서**: pointer
- **트랜지션**: 0.3s ease

##### 탭 전환
- **동작**: 선택한 카테고리의 관심 매체만 표시
- **로딩**: 스켈레톤 UI 표시
- **빈 상태**: "아직 관심 매체가 없습니다" 메시지

#### 2.16.5 상태별 화면

##### 빈 상태
- **메시지**: "아직 관심 매체가 없습니다"
- **서브 메시지**: "매체 찾기에서 관심있는 매체를 북마크해보세요"
- **CTA 버튼**: "매체 찾기" (클릭 시 매체 찾기 페이지로 이동)

##### 로딩 상태
- 스켈레톤 UI (카드 모양 그레이 박스)
- 4개씩 2줄 표시

#### 2.16.6 페이지네이션
- **표시 개수**: 페이지당 12개
- **스크롤**: 무한 스크롤 방식
- **로딩 인디케이터**: 하단 스피너

#### 2.16.7 필터 및 정렬
- **정렬 옵션** (우측 상단):
  - 최근 추가순 (기본)
  - 가격 낮은순
  - 가격 높은순
  - 이름순

#### 2.16.8 디자인 토큰
```css
/* 색상 */
--color-main: #111111;
--color-sub-01: #555555;
--color-sub-02: #767676;
--color-line-01: #111111;
--color-line-02: #e5e5ec;
--color-line-03: #f1f1f5;
--color-bg-white: #ffffff;
--color-bg-01: #f1f1f5;
--color-bg-02: #f7f7fb;
--color-primary: #098200;

/* 타이포그래피 */
--font-body-regular: Pretendard Regular, 16px;
--font-body-semibold: Pretendard SemiBold, 16px;
--font-small-regular: Pretendard Regular, 14px;
--font-small-semibold: Pretendard SemiBold, 14px;
--font-title-semibold: Pretendard SemiBold, 18px;
```

#### 2.16.9 API 엔드포인트

##### 관심 매체 목록 조회
```
GET /api/bookmarks?category={category}&page={page}&sort={sort}

Response:
{
  items: [{
    id: number,
    name: string,
    location: string,
    price: number,
    priceUnit: string,
    imageUrl: string,
    isBookmarked: boolean,
    category: string
  }],
  totalCount: number,
  hasMore: boolean
}
```

##### 북마크 제거
```
DELETE /api/bookmarks/{mediaId}

Response:
{
  success: boolean,
  message: string
}
```