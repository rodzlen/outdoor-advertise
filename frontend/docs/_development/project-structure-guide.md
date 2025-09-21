# 프로젝트 구조 정리 가이드

## 현재 구조 분석

### 🔍 현재 상태
프로젝트에 여러 컴포넌트 관리 방식이 혼재되어 있어 일관성이 부족한 상태입니다.

```
frontend/src/
├── components/           # 전역 공용 컴포넌트
│   ├── ui/              # 기본 UI 컴포넌트
│   ├── admin/           # 관리자 공용 컴포넌트
│   ├── features/        # (중복) 기능별 컴포넌트
│   ├── layouts/         # 레이아웃 컴포넌트
│   └── shared/          # 공통 컴포넌트
├── features/            # 도메인 기반 모듈
│   └── campaign/        # 캠페인 도메인
│       ├── components/
│       ├── hooks/
│       ├── types/
│       └── utils/
└── app/                 # Next.js App Router
    └── [page]/
        └── _components/ # 페이지 전용 컴포넌트
```

### ❌ 현재 구조의 문제점

1. **중복된 폴더 구조**
   - `src/components/features/`와 `src/features/` 역할 중복
   - 같은 기능이 여러 위치에 분산

2. **불명확한 경계**
   - 어떤 컴포넌트를 어디에 둘지 기준이 모호
   - 전역/도메인/페이지 컴포넌트 구분 기준 부재

3. **일관성 부족**
   - 일부는 도메인 기반, 일부는 기능 기반 구조
   - 네이밍 규칙 불일치

## 📋 권장 구조

### 🎯 제안하는 구조

```
frontend/src/
├── components/          # 전역 공용 컴포넌트만
│   ├── ui/             # 기본 UI 컴포넌트 (Button, Card, Modal 등)
│   └── layouts/        # 전역 레이아웃 (Header, Footer, Sidebar 등)
│
├── features/           # 도메인 기반 모듈 (핵심 비즈니스 로직)
│   ├── campaign/       # 캠페인 도메인
│   │   ├── components/ # 캠페인 관련 컴포넌트
│   │   ├── hooks/      # 캠페인 관련 커스텀 훅
│   │   ├── api/        # API 호출 함수
│   │   ├── types/      # 타입 정의
│   │   ├── utils/      # 유틸리티 함수
│   │   └── constants/  # 상수
│   ├── media/          # 매체 도메인
│   ├── user/           # 사용자 도메인
│   └── admin/          # 관리자 도메인
│
└── app/                # Next.js App Router
    └── [page]/
        └── _components/ # 해당 페이지에서만 사용하는 컴포넌트
```

### 📏 컴포넌트 위치 결정 기준

#### 1. **전역 공용 컴포넌트** → `components/ui/`
- 프로젝트 전체에서 재사용
- 비즈니스 로직과 무관한 순수 UI
- 예: Button, Input, Modal, Card, Table

#### 2. **도메인 컴포넌트** → `features/[domain]/components/`
- 특정 도메인의 비즈니스 로직 포함
- 여러 페이지에서 재사용 가능
- 예: CampaignCard, MediaSelector, UserProfile

#### 3. **페이지 전용 컴포넌트** → `app/[page]/_components/`
- 단일 페이지에서만 사용
- 재사용 가능성이 없음
- 예: CampaignListFilter, DashboardSummary

## 🔄 리팩토링 계획

### Phase 1: 중복 제거 (1주차) ✅
1. `components/features/` 폴더 내용을 `features/`로 이동
2. 빈 폴더들 삭제
3. import 경로 업데이트

### Phase 2: 도메인 구조화 (2주차) ✅
1. 도메인별 features 폴더 생성
   - `features/media/`
   - `features/user/`
   - `features/admin/`
2. 관련 컴포넌트/훅/유틸 이동
3. 도메인별 index.ts로 export 정리

### Phase 3: 컴포넌트 재분류 (3주차)
1. 각 컴포넌트 사용처 분석
2. 위치 결정 기준에 따라 재배치
3. 네이밍 규칙 통일

## 📝 실행 체크리스트

### 즉시 실행 가능한 작업
- [ ] `components/features/` 내용을 `features/`로 이동
- [ ] `components/admin/`를 `features/admin/components/`로 이동
- [ ] 빈 폴더 정리

### 단계적 개선 작업
- [ ] 도메인별 features 폴더 생성
- [ ] 컴포넌트 의존성 분석
- [ ] import 경로 정리 스크립트 작성
- [ ] 팀 내 컨벤션 문서화

## 🚀 예상 효과

1. **개발 생산성 향상**
   - 컴포넌트 위치를 쉽게 예측 가능
   - 코드 네비게이션 개선

2. **유지보수성 개선**
   - 도메인별로 관련 코드 집중
   - 변경 영향 범위 명확

3. **팀 협업 개선**
   - 명확한 구조로 충돌 감소
   - 신규 개발자 온보딩 용이

## 💡 추가 권장사항

### 네이밍 컨벤션
```typescript
// 컴포넌트
CampaignCard.tsx         // 도메인 컴포넌트
Button.tsx              // UI 컴포넌트
campaign-list-filter.tsx // 페이지 전용 (kebab-case)

// 훅
useCampaignData.ts      // use 접두사
useMediaManagement.ts

// 유틸
formatCurrency.ts       // 동사로 시작
validateCampaign.ts
```

### Export 패턴
```typescript
// features/campaign/index.ts
export * from './components'
export * from './hooks'
export * from './types'
// utils와 constants는 필요시만 export
```

### 도메인 경계 원칙
- 도메인 간 직접 import 지양
- 공통 기능은 shared 도메인으로 분리
- 순환 참조 방지

## 📊 마이그레이션 우선순위

1. **High Priority**
   - `components/features/` → `features/` 이동
   - `components/admin/` → `features/admin/`

2. **Medium Priority**
   - 도메인별 features 폴더 구조화
   - 컴포넌트 재분류

3. **Low Priority**
   - 네이밍 컨벤션 통일
   - 문서화 개선

---

> 이 가이드는 점진적 개선을 목표로 합니다. 한번에 모든 것을 바꾸기보다 단계적으로 진행하여 리스크를 최소화하세요.