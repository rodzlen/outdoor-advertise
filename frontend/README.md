# Adrover - AI 기반 옥외광고 캠페인 플랫폼

> **똑똑한개발자 Next.js Starter 기반 프로젝트**

AI 기술을 활용한 최적화된 옥외광고 캠페인 추천 플랫폼입니다.

---

## 📌 프로젝트 개요

### 핵심 기능
- 🤖 **AI 캠페인 추천** - 데이터 기반 최적화된 옥외광고 캠페인 제안
- 🗺️ **네이버 지도 연동** - 매체 위치 시각화 및 지역 기반 검색
- 🏢 **멀티 타겟 UX** - 기업/로컬 광고주별 맞춤 인터페이스
- 🔖 **관심 매체 관리** - 북마크 시스템으로 편리한 매체 관리
- 📊 **실시간 데이터** - 매체 정보 및 가격 실시간 업데이트

### 사용자 타입
- **기업 광고주** - 대규모 캠페인, 복합 매체 관리
- **로컬 광고주** - 지역 기반 소규모 캠페인
- **관리자** - 매체 및 사용자 관리

---

## 🚀 Quick Start

### 환경 설정

```bash
# 1. 환경변수 설정
cp .env.txt .env.local
# .env.local 파일을 열어 필요한 값 입력

# 2. 패키지 설치
pnpm install

# 3. 개발 서버 실행
pnpm dev
```

개발 서버: http://localhost:3000

---

## 📁 프로젝트 구조

이 프로젝트는 **똑똑한개발자 Next.js Starter** 기반으로 제작되었습니다.

### 핵심 디렉토리

```
src/
├── app/                    # Next.js 15 App Router (페이지)
│   ├── _source/           # 앱 전역 소스
│   ├── media-search/      # 매체 검색
│   ├── media-detail/      # 매체 상세
│   ├── media-bookmark/    # 관심 매체
│   ├── campaign/          # 캠페인 관리
│   └── profile/           # 프로필
│
├── components/             # 공용 컴포넌트
│   ├── ui/                # shadcn/ui 컴포넌트
│   ├── @layout/           # 레이아웃
│   └── @modal/            # 모달
│
├── generated/             # ⚠️ 자동 생성 (수정 금지)
│   └── swagger/          # API 자동 생성
│
├── hooks/                 # 커스텀 훅
├── stores/                # Zustand 전역 상태
├── lib/                   # 유틸리티
└── types/                 # 타입 정의
```

**자세한 구조는 [`PLANNING.md`](./PLANNING.md) 참고**

---

## 💻 Scripts

### 개발

```bash
# 개발 서버 시작
pnpm dev

# 프로덕션 빌드
pnpm build

# 프로덕션 서버 실행
pnpm start
```

### 코드 품질

```bash
# 타입 체크
pnpm type-check

# 린트
pnpm lint

# 테스트
pnpm test              # Watch 모드
pnpm test:run          # 단일 실행
pnpm test:coverage     # 커버리지

# E2E 테스트
pnpm test:e2e
pnpm test:e2e:ui       # Playwright UI
```

### 자동 생성 (tokript2)

```bash
# API 자동 생성 (Swagger → TypeScript + React Query)
pnpm gen:api

# 아이콘 컴포넌트 생성 (SVG → React)
pnpm tokript gen:icon

# 이미지 경로 객체 생성
pnpm tokript gen:img

# 테마 타입 생성
pnpm tokript gen:theme
```

---

## 🏗️ 기술 스택

### 프레임워크
- **Next.js 15** - App Router, React 19, Turbopack
- **React 19** - 최신 React 기능
- **TypeScript 5** - strict mode

### 데이터 & 상태
- **@tanstack/react-query 5** - 서버 상태 관리
- **Zustand 5** - 클라이언트 상태 관리
- **axios** - HTTP 클라이언트

### UI & 스타일
- **Tailwind CSS 4** - Utility-first CSS
- **shadcn/ui** - 컴포넌트 시스템
- **Radix UI** - 헤드리스 접근성 컴포넌트
- **Framer Motion** - 애니메이션

### 폼 & 검증
- **React Hook Form 7** - 폼 관리
- **Zod 4** - 스키마 검증

### 개발 도구
- **@toktokhan-dev/cli** - tokript2 CLI
- **swagger-typescript-api** - API 자동 생성
- **ESLint 9** - 린팅
- **Prettier 3** - 포매팅

### 테스팅
- **Vitest 3** - 유닛 테스트
- **@testing-library/react 16** - 컴포넌트 테스트
- **Playwright 1.55** - E2E 테스트

### 지도
- **네이버 지도 API** - Web Dynamic Map
- **@types/navermaps** - TypeScript 타입

---

## 📝 주요 페이지

### 사용자 플로우

1. **홈** (`/`) - 프로젝트 소개 및 주요 기능
2. **매체 검색** (`/media-search`) - 조건별 매체 검색 및 필터링
3. **매체 상세** (`/media-detail/[id]`) - 매체 상세 정보 및 옵션 선택
4. **관심 매체** (`/media-bookmark`) - 북마크한 매체 관리
5. **캠페인 생성** (`/campaign/enterprise` | `/campaign/local`) - 캠페인 생성 및 관리
6. **AI 리포트** (`/campaign/ai-report`) - AI 기반 캠페인 분석
7. **프로필** (`/profile`) - 사용자 프로필 관리

### 관리자 페이지

- **관리자 대시보드** (`/admin`) - 매체 및 사용자 관리

---

## 🔧 환경 변수

`.env.local` 파일을 생성하고 아래 값들을 설정하세요.

```bash
# 앱 기본 설정
NEXT_PUBLIC_API_BASE_URL=https://api.adrover.com
NEXT_PUBLIC_APP_NAME=Adrover
NEXT_PUBLIC_DOMAIN=https://adrover.com

# 네이버 지도 API
NEXT_PUBLIC_NAVER_MAP_CLIENT_ID=your_naver_map_client_id

# 소셜 로그인 (선택)
NEXT_PUBLIC_GOOGLE_CLIENT_ID=
NEXT_PUBLIC_KAKAO_CLIENT_ID=
NEXT_PUBLIC_NAVER_CLIENT_ID=

# 분석 도구 (선택)
NEXT_PUBLIC_GA_KEY=
```

**전체 환경 변수 목록은 `.env.txt` 파일 참고**

---

## 📖 개발 가이드

### `_source` 패턴 (회사 표준)

페이지별 전용 소스를 체계적으로 관리하는 패턴입니다.

```
app/media-search/
├── _source/
│   ├── components/    # 이 페이지 전용 컴포넌트
│   ├── hooks/         # 이 페이지 전용 훅
│   └── types/         # 이 페이지 전용 타입
└── page.tsx
```

**상세 가이드:** [`CLAUDE.md`](./CLAUDE.md#-source-패턴-회사-표준)

### API 자동 생성

Swagger 스펙에서 TypeScript + React Query 자동 생성

```bash
# 1. 백엔드 Swagger 스펙 확인
# 2. API 자동 생성
pnpm gen:api

# 3. 타입 체크
pnpm type-check
```

**생성 위치:** `src/generated/swagger/`

**⚠️ 중요:** `generated/` 폴더는 **절대 수정/삭제 금지**

**사용 예시:**
```tsx
import { useMediaCategoryGetMediaCategoriesQuery } from '@/generated/swagger/media-categories/MediaCategory.query'

export function MediaList() {
  const { data, isLoading } = useMediaCategoryGetMediaCategoriesQuery()
  // ...
}
```

### 컴포넌트 배치 전략

```
1. 특정 페이지 전용?
   → app/<페이지>/_source/components/

2. 여러 페이지에서 재사용?
   → components/@<카테고리>/ 또는 components/ui/

3. 범용 UI 컴포넌트?
   → components/ui/
```

---

## 🧪 테스트

### 단위 테스트 (Vitest)

```bash
pnpm test           # Watch 모드
pnpm test:run       # 단일 실행
pnpm test:ui        # Vitest UI
pnpm test:coverage  # 커버리지
```

### E2E 테스트 (Playwright)

```bash
pnpm test:e2e          # 테스트 실행
pnpm test:e2e:ui       # Playwright UI
pnpm test:e2e:debug    # 디버그 모드
```

### 테스트 작성 우선순위

1. **핵심 비즈니스 로직** - 유틸리티 함수, 커스텀 훅
2. **중요 사용자 플로우** - 매체 검색, 캠페인 생성, 결제 프로세스
3. **UI 컴포넌트** - 필요시에만 (과도한 UI 테스트 지양)

---

## 🚀 배포

### Vercel 배포 (권장)

```bash
# Vercel CLI 설치
npm i -g vercel

# 배포
vercel
```

### 환경별 배포 URL

- **개발**: https://dev-adrover.vercel.app
- **스테이징**: https://staging-adrover.vercel.app
- **프로덕션**: https://adrover.com

---

## 📚 문서

### 주요 문서

- **[CLAUDE.md](./CLAUDE.md)** - AI 작업 가이드 및 코딩 규칙
- **[PLANNING.md](./PLANNING.md)** - 프로젝트 아키텍처 계획서
- **[PRD.md](./PRD.md)** - 제품 요구사항 문서

### 회사 표준

- **[회사 README](/README.md)** - 똑똑한개발자 Next.js Starter 표준
- **tokript2 가이드** - `pnpm tokript --help`

---

## 🔗 참고 자료

### 공식 문서
- [Next.js 공식 문서](https://nextjs.org/docs)
- [React 공식 문서](https://react.dev)
- [Tailwind CSS](https://tailwindcss.com)
- [shadcn/ui](https://ui.shadcn.com)
- [TanStack Query](https://tanstack.com/query)
- [Zustand](https://zustand-demo.pmnd.rs)

### API 문서
- [네이버 지도 API](https://www.ncloud.com/product/applicationService/maps)
- Adrover Backend API - Swagger UI

---

## 🛠️ 문제 해결

### 자주 발생하는 이슈

#### 1. API 자동 생성 오류
```bash
# 해결: 백엔드 Swagger 스펙 확인 후 재생성
pnpm gen:api
```

#### 2. 타입 에러
```bash
# 해결: 타입 체크 실행
pnpm type-check
```

#### 3. 빌드 실패
```bash
# 해결: 캐시 삭제 후 재빌드
rm -rf .next
pnpm build
```

#### 4. 하이드레이션 불일치
- Server/Client Components 구분 확인
- `'use client'` 지시자 올바른 위치에 배치

### 도움이 필요할 때

- **프로젝트 문서**: `CLAUDE.md`, `PLANNING.md` 참고
- **회사 표준**: `/README.md` (똑똑한개발자 템플릿) 참고
- **Issue 등록**: GitHub Issues 활용

---

## 📋 개발 체크리스트

### 새 기능 개발 시

- [ ] PLANNING.md 확인하여 폴더 구조 준수
- [ ] `_source` 패턴 적용 (3개 이상 파일 시)
- [ ] 절대 경로 import (`@/`) 사용
- [ ] TypeScript strict mode 준수
- [ ] 테스트 작성
- [ ] 타입 체크 통과 (`pnpm type-check`)
- [ ] 린트 통과 (`pnpm lint`)
- [ ] 커밋 전 테스트 실행

### PR 생성 시

- [ ] 기능 정상 동작 확인
- [ ] 빌드 성공 (`pnpm build`)
- [ ] 테스트 통과
- [ ] 타입 에러 없음
- [ ] 코드 리뷰 요청

---

## ⚠️ 중요 규칙

### 절대 금지

- ❌ `generated/` 폴더 수정/삭제
- ❌ 상대 경로 import
- ❌ Barrel exports (`index.ts`)
- ❌ 500줄 이상 파일
- ❌ 인라인 스타일 남용
- ❌ 테스트 없이 배포

### 필수 준수

- ✅ 회사 표준 폴더 구조
- ✅ `_source` 패턴 활용
- ✅ tokript2 자동 생성 도구 사용
- ✅ 절대 경로 import
- ✅ TypeScript strict mode
- ✅ 테스트 작성

---

## 👥 팀

- **프론트엔드**: Next.js 15 기반 웹 애플리케이션
- **백엔드**: Swagger 기반 RESTful API
- **디자인**: Figma 협업

---

## 📜 라이선스

Proprietary - Adrover Project

---

**마지막 업데이트**: 2025-01-10
**프로젝트 버전**: 1.0.0
