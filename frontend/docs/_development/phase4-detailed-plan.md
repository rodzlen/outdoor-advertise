# Phase 4: 네이밍 컨벤션 통일 및 Header-Auth 의존성 해결 상세 계획

## 📅 작성일: 2025-09-20

## 🎯 목표
1. 프로젝트 전체의 파일 네이밍 컨벤션 통일
2. Header-Auth 도메인 간 의존성 문제 해결

## 📊 현재 상태 분석

### 1. 네이밍 컨벤션 불일치 현황

#### 🔴 **발견된 불일치 패턴**

| 도메인 | PascalCase | kebab-case | 혼재 |
|--------|------------|------------|------|
| **home** | HeroSection.tsx, AdvertiserCard.tsx, AlternativeLink.tsx | - | ❌ |
| **auth** | - | login-modal.tsx, signup-modal.tsx | ❌ |
| **admin** | - | data-table.tsx, form-fields.tsx | ❌ |
| **campaign** | - | 대부분 kebab-case | ✅ |
| **map** | - | naver-map.tsx, naver-map-script.tsx | ✅ |
| **media** | LocationFilter.tsx | - | ❌ |
| **ui** | - | 모두 kebab-case | ✅ |

#### 📝 **상세 불일치 파일 목록**

**PascalCase 파일들 (변경 필요):**
```
features/home/components/
├── HeroSection.tsx        → hero-section.tsx
├── AdvertiserCard.tsx     → advertiser-card.tsx
└── AlternativeLink.tsx    → alternative-link.tsx

features/media/components/
└── LocationFilter.tsx     → location-filter.tsx
```

**Import 영향 범위:**
- HeroSection: 1개 파일 (app/page.tsx)
- AdvertiserCard: 1개 파일 (app/page.tsx)
- AlternativeLink: 1개 파일 (app/page.tsx)
- LocationFilter: 1개 파일 (app/media-list/media-list-client.tsx)

### 2. Header-Auth 의존성 구조

#### 🔴 **현재 의존성 문제**

```mermaid
graph TD
    A[components/layouts/Header.tsx] --> B[features/auth/components/login-modal.tsx]
    A --> C[features/auth/components/signup-modal.tsx]
    D[app/layout.tsx] --> E[components/layouts/ConditionalHeader.tsx]
    E --> A
```

**문제점:**
- 전역 레이아웃(Header)이 특정 도메인(auth)에 의존
- 도메인 경계 원칙 위반
- 순환 참조 가능성

**Auth 모달 사용처:**
1. `components/layouts/Header.tsx` (전역)
2. `app/campaign/local/step-3/page.tsx` (페이지)
3. `app/campaign/enterprise/step-4/page.tsx` (페이지)

## 🚀 실행 계획

### Part A: 네이밍 컨벤션 통일

#### Step 1: Home 도메인 파일명 변경
```bash
# 1. 파일명 변경
mv src/features/home/components/HeroSection.tsx \
   src/features/home/components/hero-section.tsx

mv src/features/home/components/AdvertiserCard.tsx \
   src/features/home/components/advertiser-card.tsx

mv src/features/home/components/AlternativeLink.tsx \
   src/features/home/components/alternative-link.tsx

# 2. Import 경로 업데이트
# app/page.tsx
```

**변경 코드:**
```typescript
// Before (app/page.tsx)
import HeroSection from '@/features/home/components/HeroSection'
import AdvertiserCard from '@/features/home/components/AdvertiserCard'
import AlternativeLink from '@/features/home/components/AlternativeLink'

// After
import HeroSection from '@/features/home/components/hero-section'
import AdvertiserCard from '@/features/home/components/advertiser-card'
import AlternativeLink from '@/features/home/components/alternative-link'
```

#### Step 2: Media 도메인 파일명 변경
```bash
# 1. 파일명 변경
mv src/features/media/components/LocationFilter.tsx \
   src/features/media/components/location-filter.tsx

# 2. Import 경로 업데이트
# app/media-list/media-list-client.tsx
```

**변경 코드:**
```typescript
// Before
import { LocationFilter } from '@/features/media/components/LocationFilter'

// After
import { LocationFilter } from '@/features/media/components/location-filter'
```

#### Step 3: Index.ts 파일 업데이트
```typescript
// features/home/index.ts 수정
export { default as HeroSection } from './components/hero-section'
export { default as AdvertiserCard } from './components/advertiser-card'
export { default as AlternativeLink } from './components/alternative-link'

// features/media/index.ts 수정
export * from './components/location-filter'
```

### Part B: Header-Auth 의존성 해결

#### 🔄 **해결 방안 선택**

**Option 1: Auth 모달을 shared로 이동** ⭐ (권장)
```
components/shared/
├── auth/
│   ├── login-modal.tsx
│   └── signup-modal.tsx
└── location-selector.tsx
```

**Option 2: 전역 모달 시스템 구축**
```
components/modals/
├── auth/
│   ├── login-modal.tsx
│   └── signup-modal.tsx
└── modal-provider.tsx
```

**Option 3: 현재 구조 유지 + 문서화**
- 실용적 타협안
- 의존성을 명시적으로 문서화

#### Step 4: Auth 모달 이동 (Option 1 선택 시)
```bash
# 1. 폴더 생성
mkdir -p src/components/shared/auth

# 2. 파일 이동
mv src/features/auth/components/login-modal.tsx \
   src/components/shared/auth/

mv src/features/auth/components/signup-modal.tsx \
   src/components/shared/auth/

# 3. Import 경로 업데이트 (4개 파일)
```

**영향받는 파일들:**
1. `components/layouts/Header.tsx`
2. `app/campaign/local/step-3/page.tsx`
3. `app/campaign/enterprise/step-4/page.tsx`
4. `features/auth/index.ts`

**변경 코드:**
```typescript
// Before
import LoginModal from '@/features/auth/components/login-modal'
import SignupModal from '@/features/auth/components/signup-modal'

// After
import LoginModal from '@/components/shared/auth/login-modal'
import SignupModal from '@/components/shared/auth/signup-modal'
```

## 📋 실행 체크리스트

### 네이밍 컨벤션 통일
- [ ] HeroSection.tsx → hero-section.tsx
- [ ] AdvertiserCard.tsx → advertiser-card.tsx
- [ ] AlternativeLink.tsx → alternative-link.tsx
- [ ] LocationFilter.tsx → location-filter.tsx
- [ ] app/page.tsx import 업데이트
- [ ] app/media-list/media-list-client.tsx import 업데이트
- [ ] features/home/index.ts 업데이트
- [ ] features/media/index.ts 업데이트

### Header-Auth 의존성 해결
- [ ] components/shared/auth 폴더 생성
- [ ] login-modal.tsx 이동
- [ ] signup-modal.tsx 이동
- [ ] Header.tsx import 업데이트
- [ ] campaign/local/step-3/page.tsx import 업데이트
- [ ] campaign/enterprise/step-4/page.tsx import 업데이트
- [ ] features/auth/index.ts 업데이트

### 검증
- [ ] TypeScript 타입 체크
- [ ] ESLint 검사
- [ ] 개발 서버 테스트
- [ ] 영향받은 페이지 동작 확인

## 📊 영향도 분석

### 네이밍 컨벤션 변경
| 파일 | 영향 범위 | 위험도 |
|-----|-----------|--------|
| HeroSection | 1개 파일 | 낮음 |
| AdvertiserCard | 1개 파일 | 낮음 |
| AlternativeLink | 1개 파일 | 낮음 |
| LocationFilter | 1개 파일 | 낮음 |

### Auth 모달 이동
| 작업 | 영향 범위 | 위험도 |
|-----|-----------|--------|
| 모달 이동 | 4개 파일 | 중간 |
| Import 업데이트 | 3개 페이지 | 낮음 |

## 🎯 예상 결과

### 최종 구조
```
src/
├── components/
│   ├── ui/              # ✅ 모두 kebab-case
│   ├── layouts/         # ✅ 도메인 독립적
│   └── shared/          # ✅ 진정한 공유 컴포넌트
│       ├── auth/        # ✨ Auth 모달 (공유)
│       └── location-selector.tsx
│
├── features/
│   ├── home/            # ✅ 모두 kebab-case로 통일
│   ├── auth/            # ✅ 도메인 전용 로직만
│   ├── media/           # ✅ 모두 kebab-case로 통일
│   └── ...
```

### 달성 목표
1. **일관된 네이밍**: 모든 컴포넌트 파일 kebab-case로 통일
2. **명확한 도메인 경계**: 전역 레이아웃이 특정 도메인에 의존하지 않음
3. **유지보수성 향상**: 파일명 규칙이 명확하여 새 파일 생성 시 혼란 없음

## ⚠️ 주의사항

1. **Git 전략**
   - 파일 이동은 `git mv` 사용하여 히스토리 보존
   - 각 Step별로 별도 커밋

2. **테스트 중요성**
   - 각 변경 후 즉시 테스트
   - 로그인/회원가입 플로우 특별 주의

3. **롤백 계획**
   - 각 단계별 커밋으로 부분 롤백 가능
   - Auth 모달 이동은 별도 브랜치에서 작업 고려

## 📝 결정 필요 사항

### Q1: Auth 모달 처리 방안
- **Option 1**: shared/auth로 이동 ⭐ (권장)
- **Option 2**: 전역 모달 시스템 구축
- **Option 3**: 현재 구조 유지

### Q2: 네이밍 컨벤션 예외 허용
- UI 라이브러리 래퍼 컴포넌트는 PascalCase 허용?
- 페이지 컴포넌트는 별도 규칙?

## 🔄 Phase 5 예고

Phase 4 완료 후:
1. 컴포넌트 문서화 (Storybook)
2. 테스트 코드 작성
3. 성능 최적화
4. 접근성 개선