# PRD (Product Requirements Document) - Adrover 옥외광고 플랫폼

## 1. 제품 개요

### 1.1 제품명
Adrover - AI 기반 옥외광고 캠페인 플랫폼

### 1.2 제품 목적
AI 기술을 활용하여 광고주에게 최적화된 옥외광고 캠페인을 추천하고, 효과적인 광고 집행을 지원하는 플랫폼

### 1.3 타겟 사용자
- **기업 광고주**: 브랜드 인지도 향상과 제품 홍보를 위한 대규모 캠페인 운영
- **로컬 광고주**: 지역 기반 소규모 비즈니스의 효과적인 홍보

### 1.4 핵심 가치
- AI 기반 맞춤형 광고 캠페인 추천
- 사용자 유형별 최적화된 UX
- 직관적인 캠페인 생성 프로세스

---

## 2. 페이지별 상세 요구사항

> ### ⚠️ **필수 참조 지시**
> **AI는 각 페이지 작업 시 반드시 해당 상세 요구사항 문서를 읽어야 합니다.**
>
> 아래 링크된 문서들은 각 페이지의 상세 스펙을 포함하고 있으므로,
> **해당 페이지 개발 시 반드시 링크된 문서를 먼저 읽고 작업을 진행하세요.**

### 2.1 홈페이지 (/)
📄 **필수 참조**: [홈페이지 요구사항](docs/home/home-page-needs.md)

### 2.2 기업 광고주 캠페인 생성 위자드
📄 **필수 참조**: [기업 광고주 캠페인 생성 위자드 요구사항](docs/wizard/enterprise/enterprise-campaign.md)

### 2.3 로컬 광고주 캠페인 생성 위자드
📄 **필수 참조**: [로컬 광고주 캠페인 생성 위자드 요구사항](docs/wizard/local/local-campaign-needs.md)

### 2.4 캠페인 리스트 (/campaigns)
📄 **필수 참조**: [캠페인 리스트 요구사항](docs/campaign/campaign-list/campaign-list-needs.md)

### 2.5 캠페인 상세 (/campaigns/{campaign-id})
📄 **필수 참조**: [캠페인 상세 요구사항](docs/campaign/campaign-detail/campaign-detail-needs.md)

### 2.6 캠페인 상세 수정 모드 (/campaigns/{campaign-id}/edit)
📄 **필수 참조**: [캠페인 상세 수정 모드 요구사항](docs/campaign/campaign-detail/campaign-detail-edit/campaign-detail-edit-needs.md)

### 2.7 캠페인 상세 지도 확대 뷰 (/campaigns/{campaign-id}/map)
📄 **필수 참조**: [캠페인 상세 지도 확대 뷰 요구사항](docs/campaign/campaign-detail/campaign-detail-map-needs.md)

### 2.8 캠페인 생성 - AI 리포트 (/campaign/ai-report)
📄 **필수 참조**: [캠페인 생성 - AI 리포트 요구사항](docs/campaign/campaign-create-ai/campaign-ai-report-needs.md)

### 2.9 캠페인 생성 - AI 리포트 수정 모드 (/campaign/ai-report/edit)
📄 **필수 참조**: [캠페인 생성 - AI 리포트 수정 모드 요구사항](docs/campaign/campaign-create-ai/campaign-create-edit/campaign-ai-report-edit-needs.md)

### 2.10 매체 찾기 (/media/search)
📄 **필수 참조**: [매체 찾기 요구사항](docs/media/media-search/media-search-needs.md)

### 2.11 매체 리스트 (/media/list)
📄 **필수 참조**: [매체 리스트 요구사항](docs/media/media-list/media-list-needs.md)

### 2.12 매체 리스트 - 검색 결과 (/media/list/search)
📄 **필수 참조**: [매체리스트 검색 결과 요구사항](docs/media/media-search/media-list-search-needs.md)

### 2.13 매체 리스트 - 지도 뷰 (/media/list/map)
📄 **필수 참조**: [매체 리스트 지도 뷰 요구사항](docs/media/media-list/media-list-map/media-list-map-needs.md)

### 2.14 매체 상세페이지 - 단일선택 (/media/{id})
📄 **필수 참조**: [매체 상세페이지 단일선택 요구사항](docs/media/media-detail/media-detail-single/media-detail-single-needs.md)

### 2.15 매체 상세페이지 - 다중선택 (/media/{id}/multi)
📄 **필수 참조**: [매체 상세페이지 다중선택 요구사항](docs/media/media-detail/media-detail-multiple/media-detail-multiple-needs.md)

### 2.16 관심 매체 페이지
📄 **필수 참조**: [관심 매체 페이지](docs/media/media-bookmark/media-bookmark-needs.md)

### 3. 프로필 관리
📄 **필수 참조**: [프로필 관리 요구사항](docs/profile/profile-needs.md)

## 3. 기술 스택

### 3.1 프레임워크 & 빌드 도구
- **Next.js 15+**: React 기반 풀스택 프레임워크 (App Router) - React 19 지원
- **TypeScript 5+**: 타입 안정성과 개발 생산성 향상
- **pnpm**: 효율적인 패키지 관리와 디스크 공간 절약

### 3.2 스타일링
- **Tailwind CSS 4+**: 유틸리티 기반 CSS 프레임워크 - CSS-first 설정, 성능 최적화
- **tailwindcss-animate**: 애니메이션 유틸리티
- **clsx + tailwind-merge**: 조건부 클래스 관리

### 3.3 상태 관리
- **Zustand 5+**: 가벼운 글로벌 상태 관리 - React 18+ 지원, TypeScript 4.5+ 필요

### 3.4 폼 & 유효성 검사
- **React Hook Form 7+**: 성능 최적화된 폼 관리 - TypeScript 지원, 유연한 유효성 검사

### 3.5 UI 컴포넌트
- **Radix UI**: 접근성이 보장된 헤드리스 UI 컴포넌트 - WAI-ARIA 준수
- **shadcn/ui**: Radix UI 기반 커스터마이징 가능한 컴포넌트 - TypeScript, Tailwind CSS 통합

### 3.6 개발 도구
- **ESLint**: 코드 품질 관리
- **Prettier**: 코드 포매팅
- **Husky**: Git hooks 관리
- **lint-staged**: 스테이징된 파일 린팅

### 3.7 테스팅
- **Vitest**: Vite 기반 빠른 유닛 테스트 프레임워크 - Jest 호환, ES 모듈 네이티브 지원
- **Testing Library**: React 컴포넌트 테스트
- **Playwright**: 크로스 브라우저 E2E 테스트

### 3.8 지도 관련
- **네이버 지도 API**: 지도 표시 및 마커 기능
  - Web Dynamic Map (월 10,000,000건 무료)
  - @types/navermaps: TypeScript 타입 정의
  - 선택 옵션: react-naver-maps (비공식 React 바인딩) 또는 직접 구현

### 3.9 추가 라이브러리
- **date-fns**: 모듈형 날짜 처리 라이브러리
- **react-intersection-observer**: 스크롤 기반 인터랙션 - Intersection Observer API 활용
- **axios**: Promise 기반 HTTP 클라이언트

---

## 4. 공통 컴포넌트

### 4.1 헤더 (GNB)
- 모든 페이지 상단 고정
- 로고 클릭 시 메인 페이지 이동
- 현재 페이지 네비게이션 하이라이트

### 4.2 버튼 컴포넌트
- **Primary Button**: 보라색 배경, 흰색 텍스트
- **Secondary Button**: 회색 배경, 검정 텍스트
- **Text Button**: 배경 없음, 밑줄 텍스트

### 4.3 카드 컴포넌트
- 테두리: 1px solid #999999
- 모서리: 16px 라운드
- 패딩: 32px
- 호버 효과 포함

### 4.4 태그 컴포넌트
- 배경: #F7F7FB
- 텍스트: #111111
- 패딩: 3px 12px
- 모서리: 100px (완전 둥근)

---

## 5. 개발 로드맵

### Phase 1: 기초 설정 (Week 1)
- [ ] 프로젝트 초기 설정
- [ ] 디자인 시스템 구축
- [ ] 공통 컴포넌트 개발

### Phase 2: 메인 페이지 (Week 2)
- [ ] 메인 페이지 레이아웃 구현
- [ ] 반응형 디자인 적용
- [ ] 인터랙션 구현

### Phase 3: 사용자 플로우 (Week 3-4)
- [ ] 캠페인 생성 플로우
- [ ] 매체 검색 기능
- [ ] 인증 시스템

### Phase 4: 최적화 및 테스트 (Week 5)
- [ ] 성능 최적화
- [ ] 접근성 검증
- [ ] A/B 테스트 설정

---

## 6. 추가 고려사항

### 6.1 확장성
- 추가 광고주 유형 카드 확장 가능한 구조
- 다국어 지원을 위한 i18n 준비
- 모바일 앱 전환 고려한 API 설계

### 6.2 보안
- HTTPS 필수
- XSS, CSRF 방어
- 안전한 인증 토큰 관리

### 6.3 모니터링
- GA(google analictics)

---

## 7. 업데이트 로그

### 2025-01-13
- 초기 PRD 작성
- 매체 상세페이지 - 단일선택 섹션 추가 (2.14)
- 광고 상세 정보 모달 추가 (2.14.8)
- 개발 가이드 기반 인터랙션 상세 스펙 고도화
- 메인 페이지 요구사항 정의
- 기업 광고주 캠페인 생성 위자드 추가
- 매체 리스트 지도 뷰 페이지 추가 (2.13 섹션)
- 지도 뷰 상세 스펙 고도화 (개발 가이드 반영)
- 캠페인 추가 모달 추가 (2.15.9)
- 관심 매체 페이지 추가 (2.16)
- 기술 스택 섹션 추가 (섹션 3)
  - Next.js, TypeScript, pnpm 기반 프레임워크 정의
  - Tailwind CSS, Zustand, React Hook Form 등 주요 라이브러리 명세
  - 개발 도구 및 테스팅 환경 구성
  - 네이버 지도 API 및 관련 라이브러리 추가 (3.8)
- 기술 스택 최신 버전 업데이트
  - Next.js 15+ (React 19 지원)
  - TypeScript 5+
  - Tailwind CSS 4+ (CSS-first 설정)
  - Zustand 5+ (React 18+ 필요)
  - React Hook Form 7+
  - Vitest (Vite 기반 테스트)

---

*이 문서는 지속적으로 업데이트됩니다.*
