# 프로젝트 아키텍처 계획 - Adrover 옥외광고 플랫폼

## 프로젝트 개요
**Adrover** - AI 기반 옥외광고 캠페인 플랫폼
- AI 기술을 활용한 최적화된 옥외광고 캠페인 추천
- 기업 광고주와 로컬 광고주를 위한 맞춤형 UX
- 네이버 지도 기반 매체 위치 관리

## 아키텍처 패턴: Next.js 15 App Router (단순화된 구조)

### 핵심 원칙
- **src 일원화**: 모든 소스 코드는 `src/` 하위에 배치
- **app은 라우팅만**: 비즈니스 로직은 외부로 분리
- **코로케이션 허용**: 페이지 전용 컴포넌트는 해당 라우트 폴더에 함께 배치
- **Server Components 우선**: Client Components는 꼭 필요한 경우만 사용
- **점진적 복잡도**: 필요할 때만 추상화, 너무 이른 모듈화 회피

## 📁 폴더 구조

```
outsourcing_helloooh_frontend/
├── 📄 CLAUDE.md                      # 프로젝트 AI 개발 지침서
├── 📄 MOCK-API-STRATEGY.md           # Mock API 전체 구현 가이드
├── 📄 PLANNING.md                    # 프로젝트 아키텍처 계획서
├── 📄 PRD.md                         # 제품 요구사항 문서
├── 🔧 components.json                # shadcn/ui 설정 파일
├── 🔧 next.config.ts                 # Next.js 설정
├── 🔧 package.json                   # 패키지 의존성
├── 🔧 playwright.config.ts           # Playwright E2E 테스트 설정
├── 🔧 postcss.config.js              # PostCSS 설정
├── 🔧 tailwind.config.ts             # Tailwind CSS 설정
├── 🔧 tsconfig.json                  # TypeScript 설정
├── 🔧 vitest.config.ts               # Vitest 테스트 설정
│
├── 📁 docs/                          # 프로젝트 문서 및 요구사항
│   ├── 📁 admin/
│   │   └── admin-needs.md
│   ├── 📁 campaign/
│   │   ├── 📁 campaign-create-ai/
│   │   │   ├── 📁 campaign-create-edit/
│   │   │   │   ├── 📁 feature/         # 새로운 개발 중 기능
│   │   │   │   └── 📁 image/
│   │   │   ├── campaign-ai-report-needs.md
│   │   │   └── 📁 image/
│   │   ├── 📁 campaign-detail/
│   │   │   ├── 📁 campaign-detail-edit/
│   │   │   ├── 📁 campaign-detail-more/
│   │   │   ├── campaign-detail-edit-needs.md
│   │   │   ├── campaign-detail-map-needs.md
│   │   │   └── 📁 image/
│   │   └── 📁 campaign-list/
│   │       ├── campaign-list-needs.md
│   │       └── 📁 image/
│   ├── 📁 GNB/                       # 글로벌 네비게이션 바
│   │   └── 📁 image/
│   ├── 📁 home/
│   │   ├── 📁 feature/
│   │   ├── home-page-needs.md
│   │   └── 📁 image/
│   ├── 📁 login/
│   │   └── 📁 image/
│   ├── 📁 media/
│   │   ├── 📁 media-bookmark/
│   │   ├── 📁 media-detail/
│   │   ├── 📁 media-list/
│   │   └── 📁 media-search/
│   ├── 📁 MockServer/               # Mock 서버 관련 문서
│   │   ├── architecture-flowchart.md
│   │   ├── data-management-strategy.md
│   │   └── implementation-guide.md
│   ├── 📁 profile/
│   │   ├── 📁 image/
│   │   └── profile-needs.md
│   ├── 📁 signup/
│   │   └── 📁 image/
│   ├── 📁 troubleshooting/          # 개발 중 발생한 이슈 분석
│   │   ├── final-test-report-playwright.md
│   │   └── infinite-loop-root-cause-analysis.md
│   └── 📁 wizard/
│       ├── 📁 enterprise/           # 기업 위자드 단계별 문서
│       └── 📁 local/                # 로컬 위자드 단계별 문서
│
├── 📁 public/                        # 정적 파일
│   └── 📁 image/
│       └── 광고예제-1.png
│
├── 📁 src/                           # 소스 코드 루트
│   ├── 📁 app/                       # Next.js App Router (라우팅 전용)
│   │   ├── 📁 api/                   # API 라우트
│   │   │   ├── 📁 ai-reports/        # AI 리포트 API
│   │   │   │   ├── 📁 [id]/
│   │   │   │   │   └── route.ts
│   │   │   │   └── route.ts
│   │   │   ├── 📁 campaigns/         # 캠페인 API
│   │   │   │   ├── 📁 [id]/
│   │   │   │   │   └── route.ts
│   │   │   │   ├── 📁 enterprise/
│   │   │   │   │   ├── 📁 [id]/
│   │   │   │   │   │   └── route.ts
│   │   │   │   │   └── route.ts
│   │   │   │   └── route.ts
│   │   │   └── 📁 media/             # 매체 API
│   │   │       └── route.ts
│   │   │
│   │   ├── 📁 campaign/              # 캠페인 관련 라우트
│   │   │   ├── 📁 ai-report/         # 🆕 AI 리포트 페이지
│   │   │   │   ├── 📁 _components/
│   │   │   │   │   ├── ai-analysis-report.tsx
│   │   │   │   │   ├── ai-report-content.tsx
│   │   │   │   │   ├── floating-action-bar.tsx
│   │   │   │   │   ├── map-view-section.tsx
│   │   │   │   │   ├── media-filter-tabs.tsx
│   │   │   │   │   ├── media-list-section.tsx
│   │   │   │   │   └── page-header.tsx
│   │   │   │   └── page.tsx
│   │   │   ├── 📁 enterprise/        # 기업 광고주 위자드
│   │   │   │   ├── layout.tsx
│   │   │   │   ├── page.tsx          # 위자드 시작 페이지
│   │   │   │   ├── 📁 step-1/
│   │   │   │   │   └── page.tsx      # 광고 범위 선택
│   │   │   │   ├── 📁 step-2/
│   │   │   │   │   └── page.tsx      # 광고 집행 기간
│   │   │   │   ├── 📁 step-3/
│   │   │   │   │   └── page.tsx      # 총 광고 예산
│   │   │   │   └── 📁 step-4/
│   │   │   │       └── page.tsx      # AI 프롬프트 입력
│   │   │   └── 📁 local/             # 로컬 광고주 위자드
│   │   │       ├── page.tsx          # 위자드 시작 페이지
│   │   │       ├── 📁 step-1/
│   │   │       │   └── page.tsx      # 광고 주소
│   │   │       ├── 📁 step-2/
│   │   │       │   └── page.tsx      # 월 광고 예산
│   │   │       └── 📁 step-3/
│   │   │           └── page.tsx      # AI 프롬프트 입력
│   │   │
│   │   ├── layout.tsx                # 루트 레이아웃
│   │   └── page.tsx                  # 홈페이지
│   │
│   ├── 📁 components/                # 공유 컴포넌트
│   │   ├── 📁 campaign/              # 캠페인 관련 컴포넌트
│   │   │   ├── 📁 enterprise/        # 기업 캠페인 컴포넌트
│   │   │   │   ├── campaign-submit-handler.tsx
│   │   │   │   ├── step-indicator.tsx
│   │   │   │   ├── wizard-header.tsx
│   │   │   │   ├── wizard-navigation.tsx
│   │   │   │   └── 📁 steps/
│   │   │   │       ├── ai-prompt-input.tsx
│   │   │   │       ├── budget-input.tsx
│   │   │   │       ├── duration-selector.tsx
│   │   │   │       └── location-selector.tsx
│   │   │   └── 📁 local/             # 로컬 캠페인 컴포넌트
│   │   │       ├── wizard-header.tsx
│   │   │       └── wizard-navigation.tsx
│   │   │
│   │   ├── 📁 features/              # 도메인별 공유 컴포넌트
│   │   │   └── 📁 home/              # 홈 관련 기능 컴포넌트
│   │   │       ├── AdvertiserCard.tsx
│   │   │       ├── AlternativeLink.tsx
│   │   │       └── HeroSection.tsx
│   │   │
│   │   ├── 📁 layouts/               # 레이아웃 컴포넌트
│   │   │   ├── ConditionalHeader.tsx
│   │   │   └── Header.tsx
│   │   │
│   │   ├── 📁 naver-map/             # 네이버 지도 컴포넌트
│   │   │   ├── index.ts
│   │   │   ├── naver-map-script.tsx
│   │   │   └── naver-map.tsx
│   │   │
│   │   ├── 📁 shared/                # 공유 컴포넌트
│   │   │   └── location-selector.tsx
│   │   │
│   │   └── 📁 ui/                    # shadcn/ui 기본 컴포넌트
│   │       ├── alert.tsx
│   │       ├── button.tsx
│   │       ├── card.tsx
│   │       ├── dialog.tsx
│   │       ├── form.tsx
│   │       ├── input.tsx
│   │       ├── label.tsx
│   │       ├── progress.tsx
│   │       ├── select.tsx
│   │       ├── sheet.tsx
│   │       ├── tabs.tsx
│   │       ├── textarea.tsx
│   │       └── tooltip.tsx
│   │
│   ├── 📁 constants/                 # 상수 정의
│   │   └── locations.ts              # 지역/위치 상수
│   │
│   ├── 📁 hooks/                     # 커스텀 훅
│   │   └── 📁 campaign/              # 캠페인 관련 훅
│   │       ├── use-ai-prompt-validation.ts
│   │       └── use-budget-formatter.ts
│   │
│   ├── 📁 lib/                       # 라이브러리 및 유틸리티
│   │   ├── 📁 api/                   # 클라이언트 API
│   │   │   ├── client.ts             # Axios 인스턴스
│   │   │   └── 📁 services/          # API 서비스 레이어
│   │   │       ├── ai-campaign-report-service.ts
│   │   │       └── enterprise-campaign-service.ts
│   │   │
│   │   ├── 📁 server/                # 서버 전용 코드 (server-only)
│   │   │   ├── mockDb.ts             # Mock 데이터베이스
│   │   │   └── 📁 repositories/      # 데이터 접근 레이어
│   │   │       ├── ai-campaign-report.ts
│   │   │       ├── campaign.ts
│   │   │       ├── enterprise-campaign.ts
│   │   │       └── media.ts
│   │   │
│   │   └── 📁 utils/                 # 유틸리티 함수
│   │       ├── cn.ts                 # clsx + tailwind-merge
│   │       └── utils.ts              # 기타 유틸리티
│   │
│   ├── 📁 providers/                 # 전역 Provider (아직 미구현)
│   │
│   ├── 📁 stores/                    # 전역 상태 관리 (Zustand)
│   │   ├── ai-campaign-report-store.ts
│   │   ├── local-campaign-store.ts
│   │   └── 📁 campaign/
│   │       └── enterprise-wizard-store.ts
│   │
│   ├── 📁 styles/                    # 글로벌 스타일
│   │   └── globals.css               # Tailwind 포함
│   │
│   └── 📁 types/                     # TypeScript 타입 정의
│       ├── advertiser.ts             # 광고주 관련 타입
│       └── 📁 campaign/
│           └── enterprise.ts         # 기업 캠페인 타입
│
└── 📁 tests/                         # 테스트 파일
    ├── 📁 api/                       # API 테스트
    │   └── enterprise-campaign.test.ts
    ├── 📁 e2e/                       # E2E 테스트 (Playwright)
    │   ├── enterprise-wizard-phase1.spec.ts
    │   ├── enterprise-wizard-step4.spec.ts
    │   └── homepage.spec.ts
    ├── 📁 unit/                      # 유닛 테스트 (Vitest)
    │   ├── 📁 components/
    │   ├── 📁 stores/
    │   └── example.test.ts
    └── setup.ts                      # 테스트 설정
```

## 🚀 단순화된 아키텍처 전략

### 1. **폴더 구조 원칙**
- **src 일원화**: 모든 소스는 `src/` 하위에 통일
- **라우팅 분리**: `src/app`은 라우팅만, 로직은 외부로
- **코로케이션**: 페이지 전용은 `_components` 폴더에
- **공용/전용 구분**: 재사용은 `src/components`, 전용은 해당 라우트에

### 2. **데이터 페칭 전략**
```tsx
// Server Component (기본)
export default async function Page() {
  const data = await fetch('...', {
    cache: 'no-store'  // 동적 데이터
  })
  return <div>...</div>
}

// Server Action (폼 처리)
async function createCampaign(formData: FormData) {
  'use server'
  // DB 작업 직접 수행
  const result = await db.campaign.create(...)
  revalidatePath('/campaigns')
  redirect(`/campaigns/${result.id}`)
}
```

### 3. **상태 관리 위치**
- **전역 상태**: `src/stores/` (Zustand)
- **도메인 상태**: `src/components/features/<domain>/`
- **페이지 상태**: 해당 라우트의 `_components/`

### 4. **Server Actions 우선**
- 폼 처리와 뮤테이션은 Server Actions 사용
- 클라이언트 API 호출 최소화
- 직접 DB 작업으로 성능 향상

### 5. **점진적 복잡도 증가**
- 처음엔 단순하게 시작
- 필요할 때만 `features/` 폴더로 추출
- 너무 이른 추상화와 모듈화 피하기

## 📝 기술 스택

### 프레임워크 & 빌드
- **Next.js 15**: React 19 지원, App Router, Turbopack
- **TypeScript 5**: 타입 안정성
- **pnpm**: 빠른 패키지 관리

### 스타일링
- **Tailwind CSS 4**: Utility-first CSS
- **tailwindcss-animate**: 애니메이션
- **clsx + tailwind-merge**: 조건부 클래스

### 상태 관리
- **Zustand 5**: 간단한 글로벌 상태 관리

### 폼 & 유효성 검사
- **React Hook Form 7**: 폼 관리
- **Zod**: 스키마 검증

### UI 컴포넌트
- **Radix UI**: 헤드리스 컴포넌트
- **shadcn/ui**: 커스터마이징 가능한 컴포넌트

### 지도
- **네이버 지도 API**: Web Dynamic Map
- **@types/navermaps**: TypeScript 타입

### 개발 도구
- **ESLint**: 코드 품질
- **Prettier**: 코드 포매팅
- **Husky**: Git hooks

### 테스팅 (선택적)
- **Vitest**: 유닛 테스트
- **Testing Library**: 컴포넌트 테스트
- **Playwright**: E2E 테스트

## 📝 tsconfig.json 경로 별칭 설정

```json
{
  "compilerOptions": {
    "baseUrl": "src",
    "paths": {
      "@/*": ["./*"]
    },
    // 기타 설정...
  }
}
```

사용 예시:
```typescript
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api/client'
import { useAuth } from '@/hooks/useAuth'
```

## 🔄 Import 규칙 (단순화)

```typescript
// ✅ 올바른 import
import { Button } from '@/components/ui/button'
import { CampaignCard } from '@/components/features/campaign/CampaignCard'
import { useAuth } from '@/hooks/useAuth'
import { api } from '@/lib/api/client'

// ❌ 피해야 할 import
import { Button } from '../../../components/ui/button'  // 상대 경로
import { privateFunction } from '@/lib/server/db'       // 클라이언트에서 서버 코드
```

## 🔌 백엔드 없이 개발 전략

> ### ⚠️ **필수 참조 문서**
> **AI는 이 섹션을 읽을 때 반드시 아래 문서를 함께 읽어야 합니다:**
>
> 📖 **[`@MOCK-API-STRATEGY.md`](./MOCK-API-STRATEGY.md)** - Mock API 전체 구현 가이드
>
> 백엔드 개발이 준비되지 않은 상황에서 프론트엔드 개발을 진행하기 위한 상세한 Mock API 전략이 포함되어 있습니다.
> **API 관련 작업 시 반드시 이 문서의 패턴과 구조를 따라야 합니다.**

### Mock API 핵심 전략
- Next.js Route Handler + 서버 메모리 Mock DB 사용
- HMR에도 데이터 유지되는 글로벌 메모리 구조
- 실제 API와 동일한 인터페이스로 쉬운 마이그레이션
- 자세한 구현은 `@MOCK-API-STRATEGY.md` 참조

## 🚀 구현 순서

### Phase 1: 기초 설정 (Day 1-2)
1. Next.js 15 프로젝트 초기화
2. src 폴더 구조 생성
3. 기술 스택 설치 및 설정
   - Tailwind CSS 설정
   - shadcn/ui 설정
   - Zustand 설정
4. 기본 레이아웃 구성

### Phase 2: 공통 컴포넌트 (Day 3-4)
1. shadcn/ui 컴포넌트 설치
2. Header, Footer 구현
3. 공통 Provider 설정
4. API 클라이언트 설정

### Phase 3: 인증 시스템 (Day 5-6)
1. 로그인/회원가입 페이지
2. Server Actions로 인증 처리
3. AuthProvider 구현
4. 보호된 라우트 설정

### Phase 4: 핵심 기능 - 홈페이지 (Day 7-8)
1. 홈페이지 레이아웃
2. 광고주 유형 선택 카드
3. 반응형 디자인

### Phase 5: 캠페인 생성 위자드 (Week 2)
1. 기업 광고주 위자드
2. 로컬 광고주 위자드
3. 폼 검증 및 저장
4. 위자드 네비게이션

### Phase 6: 매체 관리 (Week 3)
1. 매체 검색 페이지
2. 매체 리스트 페이지
3. 매체 상세 페이지
4. 네이버 지도 통합

### Phase 7: 캠페인 관리 (Week 4)
1. 캠페인 리스트
2. 캠페인 상세
3. 캠페인 수정

### Phase 8: 최적화 (Week 5)
1. 성능 최적화
2. SEO 최적화
3. 에러 핸들링
4. 배포 준비

## 📋 체크리스트

### 구조적 요구사항
- [ ] src 폴더 일원화
- [ ] 절대 경로 import (@/) 사용
- [ ] 코로케이션 패턴 적용
- [ ] Server/Client 컴포넌트 적절히 구분

### PRD 요구사항
- [ ] 기업/로컬 광고주 구분
- [ ] AI 리포트 기능
- [ ] 매체 검색 및 관리
- [ ] 네이버 지도 통합
- [ ] 관심 매체 북마크

### Next.js 15 활용
- [ ] App Router 사용
- [ ] Server Components 기본
- [ ] Server Actions 활용
- [ ] Metadata API 사용
- [ ] Turbopack 활용

### 기술 스택
- [ ] Next.js 15 설정
- [ ] TypeScript 5 strict mode
- [ ] Tailwind CSS 4 설정
- [ ] Zustand 스토어
- [ ] React Hook Form + Zod
- [ ] shadcn/ui 컴포넌트
- [ ] 네이버 지도 API

### 코드 품질
- [ ] ESLint 규칙 준수
- [ ] Prettier 포매팅
- [ ] 일관된 네이밍 컨벤션
- [ ] 타입 안정성

### 성능
- [ ] 코드 스플리팅
- [ ] 이미지 최적화
- [ ] 폰트 최적화
- [ ] 번들 사이즈 최적화

## 🔗 참고 자료

- [Next.js 15 App Router 문서](https://nextjs.org/docs/app)
- [shadcn/ui 컴포넌트](https://ui.shadcn.com/)
- [Zustand 문서](https://zustand-demo.pmnd.rs/)
- [네이버 지도 API 문서](https://www.ncloud.com/product/applicationService/maps)
- [React Hook Form](https://react-hook-form.com/)
- [Zod](https://zod.dev/)

---

*이 문서는 PRD.md를 기반으로 작성되었으며 지속적으로 업데이트됩니다.*