# 홈페이지 개발 계획

## 📋 개요
Adrover 플랫폼의 메인 홈페이지를 개발하여 사용자가 서비스에 진입하고 광고주 유형에 따라 적절한 캠페인 생성 경로로 안내하는 기능을 구현합니다.

## 🎯 개발 목표
- 직관적인 사용자 유형 선택 인터페이스 구현
- 반응형 디자인으로 다양한 디바이스 지원
- 접근성 표준(WCAG 2.1 Level AA) 준수
- 성능 최적화 (FCP < 1.5s, TTI < 3.5s)

## 참고 이미지
[홈페이지 이미지](/docs/home/image/[1]%20홈.png)
[홈페이지 설명](/docs/home/image/[1]%20홈_description.png)

## 🏗️ 작업 구조

### Phase 1: 기반 구축 (2시간)
- [x] 헤더(GNB) 컴포넌트 구현
- [x] 레이아웃 구조 설정
- [x] 라우팅 설정

### Phase 2: 메인 콘텐츠 구현 (3시간)
- [x] 히어로 섹션 구현
- [x] 광고주 유형 선택 카드 컴포넌트
- [x] 대체 경로 링크 구현

### Phase 3: 스타일링 및 인터랙션 (2시간)
- [ ] 디자인 시스템 적용
- [ ] 호버 효과 및 트랜지션
- [ ] 반응형 디자인 구현

### Phase 4: 최적화 및 테스트 (1시간)
- [ ] 접근성 검증
- [ ] 성능 최적화
- [ ] 크로스 브라우저 테스트

## 📁 파일 구조

```
src/
├── app/
│   ├── page.tsx                    # 홈페이지 메인
│   └── layout.tsx                  # 루트 레이아웃 (기존)
├── components/
│   ├── layouts/
│   │   ├── Header.tsx              # GNB 헤더
│   │   └── Footer.tsx              # 푸터 (선택적)
│   └── features/
│       └── home/
│           ├── HeroSection.tsx     # 히어로 섹션
│           ├── AdvertiserCard.tsx  # 광고주 유형 카드
│           └── AlternativeLink.tsx # 대체 경로 링크
└── types/
    └── advertiser.ts               # 광고주 관련 타입
```

## 🔧 구현 상세

### 1. 헤더(GNB) 컴포넌트

**컴포넌트 경로**: `src/components/layouts/Header.tsx`

**주요 기능**:
- 로고 (좌측)
- 중앙 네비게이션 (캠페인 생성, 매체 찾기)
- 우측 사용자 메뉴 (로그인/회원가입)
- 모바일 반응형 메뉴

**구현 포인트**:
```typescript
interface HeaderProps {
  isAuthenticated?: boolean
  userName?: string
}
```

### 2. 히어로 섹션

**컴포넌트 경로**: `src/components/features/home/HeroSection.tsx`

**주요 내용**:
- 메인 타이틀: "AI 추천 옥외광고 캠페인" (64px, SemiBold)
- 서브 타이틀: "어떤 유형의 광고주 이신가요?" (24px, Regular)

### 3. 광고주 유형 선택 카드

**컴포넌트 경로**: `src/components/features/home/AdvertiserCard.tsx`

**카드 구성**:
```typescript
interface AdvertiserCardProps {
  number: string          // ①, ②
  title: string          // "기업 광고주", "로컬 광고주"
  description: string    // 설명 텍스트
  tags: string[]        // 관련 태그
  href: string          // 이동 경로
  variant: 'enterprise' | 'local'
}
```

**카드 데이터**:
1. **기업 광고주**
   - 경로: `/campaigns/create/enterprise`
   - 태그: [기업, 브랜드, 대형 매장]

2. **로컬 광고주**
   - 경로: `/campaigns/create/local`
   - 태그: [병원, 학원, 음식점, 카페]

### 4. 스타일 시스템

**색상 팔레트**:
```css
--primary: #6040B0      /* 보라색 - CTA */
--success: #098200      /* 초록색 - 번호 뱃지 */
--text-main: #111111    /* 메인 텍스트 */
--text-sub: #767676     /* 보조 설명 */
--bg-secondary: #F7F7FB /* 태그 배경 */
--border: #999999       /* 카드 테두리 */
```

**컴포넌트 크기**:
- 카드: 571px × 267px
- 그리드: 2열, gap 24px
- 컨테이너: max-width 1920px

## 🎨 디자인 요구사항

### 인터랙션
- **카드 호버**: 그림자 효과, 테두리 강조
- **버튼 호버**: 배경색 변화, 0.3s ease 트랜지션
- **포커스 상태**: 명확한 outline 표시

### 반응형 브레이크포인트
- Desktop: 1920px (기준)
- Laptop: 1440px
- Tablet: 768px (카드 1열 변경)
- Mobile: 375px

## 🚀 구현 순서

### Step 1: 타입 및 상수 정의
```typescript
// src/types/advertiser.ts
export type AdvertiserType = 'enterprise' | 'local'

export const ADVERTISER_DATA = {
  enterprise: {
    title: '기업 광고주',
    description: '브랜드 인지도 향상과 제품 홍보를 위해...',
    tags: ['기업', '브랜드', '대형 매장'],
    href: '/campaigns/create/enterprise'
  },
  local: {
    title: '로컬 광고주',
    description: '우리 매장 주변 고객들에게...',
    tags: ['병원', '학원', '음식점', '카페'],
    href: '/campaigns/create/local'
  }
}
```

### Step 2: 컴포넌트 구현
1. Header 컴포넌트
2. HeroSection 컴포넌트
3. AdvertiserCard 컴포넌트
4. AlternativeLink 컴포넌트

### Step 3: 페이지 조합
```typescript
// src/app/page.tsx
export default function HomePage() {
  return (
    <main>
      <HeroSection />
      <AdvertiserSelection />
      <AlternativeLink />
    </main>
  )
}
```

### Step 4: 스타일링 적용
- Tailwind CSS 클래스 적용
- 커스텀 CSS 변수 설정
- 반응형 스타일 구현

### Step 5: 테스트 및 최적화
- 접근성 테스트 (키보드 네비게이션)
- 성능 측정 (Lighthouse)
- 크로스 브라우저 테스트

## 📊 성능 목표

| 지표 | 목표값 | 측정 방법 |
|-----|--------|----------|
| FCP | < 1.5s | Lighthouse |
| TTI | < 3.5s | Lighthouse |
| CLS | < 0.1 | Lighthouse |
| Bundle Size | < 500KB | Build 분석 |

## ✅ 완료 기준

### 기능적 요구사항
- [ ] 광고주 유형 선택 가능
- [ ] 올바른 경로로 라우팅
- [ ] 매체 직접 찾기 링크 동작

### 비기능적 요구사항
- [ ] WCAG 2.1 Level AA 준수
- [ ] 모든 주요 브라우저 지원
- [ ] 반응형 디자인 구현
- [ ] 성능 목표 달성

## 🔗 참고 문서
- [홈페이지 요구사항](../home-page-needs.md)
- [PRD 문서](../../../PRD.md)
- [아키텍처 계획](../../../PLANNING.md)

## 📅 예상 소요 시간
- 총 소요 시간: 약 8시간
- Phase 1: 2시간
- Phase 2: 3시간
- Phase 3: 2시간
- Phase 4: 1시간

## 🚨 주의사항
1. **절대 경로 import 사용** (`@/components`)
2. **500줄 초과 파일 금지** - 컴포넌트 분리
3. **Server Component 우선** 사용
4. **Mock API 전략** 준수 (MOCK-API-STRATEGY.md 참조)
5. **커밋 가능한 단위**로 작업 진행

---

*이 문서는 홈페이지 개발의 전체 계획을 담고 있으며, 실제 구현 시 단계별로 진행됩니다.*