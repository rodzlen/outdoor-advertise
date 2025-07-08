## FEATURE:

AI 기반 맞춤 옥외광고 캠페인 플랫폼 - 간단한 정보 입력으로 사용자의 비즈니스에 맞는 AI 기반 옥외광고 플랜을 제공하는 Next.js 15 기반 플랫폼

### 주요 기능:
- **캠페인 위자드**: 광고 범위/장소 중심 두 가지 시작 방식
- **AI 기반 매체 추천**: 사용자 입력에 따른 최적 광고 매체 탐색
- **다양한 광고 매체**: 전광판, 지하철, 버스정류장, 아파트 엘리베이터 등
- **실시간 캠페인 관리**: DRAFT → INQUIRY → ACTIVE → COMPLETED 상태 관리
- **OAuth 로그인**: 네이버, 구글 로그인 지원
- **지도 기반 검색**: Kakao Map API 활용한 매체 위치 검색
- **관심 매체 저장** 및 **캠페인 추가** 기능

## EXAMPLES:

### 1. 캠페인 위자드 - 광고 범위 중심
```
스텝1: 지역 선택 (서울/광역시 칩 프리셋 + 검색)
스텝2: 광고 기간 선택 (슬라이더, 월 단위)
스텝3: 예산 선택 (만원 단위, 천단위 구분자 표시)
```

### 2. 캠페인 위자드 - 장소 중심
```
스텝1: 사업장 주소 입력 (Daum 주소 API)
스텝2: 월 예산 입력 (금액 포매팅)
```

### 3. 매체별 필터링 시스템
```
전광판: 지역 필터 (탭 → 지역칩)
아파트: 지역 필터 (탭 → 셀렉트)
지하철: 매체 선택 (체크리스트, 중복 선택)
```

### 4. 기술 스택 구조
```
Next.js 15 (App Router) + React 19
├── Supabase (PostgreSQL, Auth, Storage, Realtime)
├── Kakao Map API (지도 표시)
├── Daum Address API (주소 검색)
└── Row Level Security (RLS) 기반 권한 관리
```

## DOCUMENTATION:

### API 문서:
- **Kakao Map API**: https://apis.map.kakao.com/web/guide/
- **Daum 우편번호 서비스**: https://postcode.map.daum.net/guide
- **Supabase 공식 문서**: https://supabase.com/docs
- **Next.js 15 문서**: https://nextjs.org/docs

### 프로젝트 문서:
- `docs/PRD.md`: 상세 기능 명세 (38일 개발 계획)
- `docs/requirements.md`: 원본 요구사항
- `docs/database_schema.sql`: 데이터베이스 스키마
- `docs/database_erd.md`: ERD 다이어그램
- `CLAUDE.md`: 개발 가이드라인

### 참고 라이브러리:
- **UI 컴포넌트**: Radix UI + Tailwind CSS
- **아이콘**: Lucide React
- **상태관리**: Zustand 또는 Context API
- **인증**: Supabase Auth (OAuth 포함)

## OTHER CONSIDERATIONS:

### 보안 및 권한:
- **RLS (Row Level Security)**: 사용자별 데이터 접근 제어 필수
- **JWT 토큰**: Supabase Auth를 통한 자동 관리
- **환경 변수**: API 키 등 민감 정보 분리 (.env.local)

### 성능 최적화:
- **지도 클러스터링**: 많은 매체 핀 표시 시 성능 고려
- **이미지 최적화**: Next.js Image 컴포넌트 활용
- **코드 분할**: 페이지별 lazy loading

### 개발 시 주의사항:
- **반응형 디자인**: 768px 이하 햄버거 메뉴 전환
- **접근성**: aria-current, 키보드 네비게이션 지원
- **에러 처리**: API 호출 실패, 네트워크 오류 대응
- **로딩 상태**: Suspense 활용한 로딩 UI
- **SEO**: 동적 메타 태그 설정 (공유 기능)

### 데이터 구조:
- **PostgreSQL + PostGIS**: 지리적 기능 활용
- **Full-text Search**: 매체 검색 기능
- **Realtime**: 캠페인 상태 실시간 업데이트

### 통합 고려사항:
- **Google Analytics**: 사용자 이벤트 로깅
- **소셜 공유**: 페이스북, 네이버 공유 API
- **결제 시스템**: 토스페이먼츠 API (선택사항)
- **쿠폰/초대코드**: 프로모션 및 할인 시스템

### 개발 우선순위:
1. 기본 레이아웃 및 인증 (OAuth 포함)
2. 캠페인 위자드 및 AI 추천 시스템
3. 매체 목록 및 상세 페이지
4. 캠페인 관리 시스템
5. 어드민 시스템 및 고도화 기능