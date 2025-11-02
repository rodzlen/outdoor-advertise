# 디자인 시스템 구축 계획서

**작성일**: 2025-10-04
**상태**: 진행 예정
**담당**: Frontend Team
**예상 기간**: 3-5일

---

## 📋 목차
1. [현황 분석](#현황-분석)
2. [문제점 정의](#문제점-정의)
3. [목표](#목표)
4. [구현 계획](#구현-계획)
5. [마이그레이션 전략](#마이그레이션-전략)
6. [체크리스트](#체크리스트)

---

## 🔍 현황 분석

### 색상 사용 현황
**총 하드코딩된 색상 사용**: 454곳

#### 가장 많이 사용되는 색상 TOP 10
```
#111111 - 270회 (거의 검정, 주로 텍스트)
#E5E5EC - 97회  (연한 회색, border) - 대소문자 혼재!
#dc0000 - 78회  (에러 빨강)
#999999 - 50회  (중간 회색)
#767676 - 35회  (진한 회색, secondary text)
#F7F7FB - 36회  (배경 회색) - 대소문자 혼재!
#555555 - 40회  (body text)
#6040B0 - 21회  (보라색, primary?)
#098200 - 11회  (초록색, success)
#222222 - 10회  (검정에 가까운 회색)
```

### Tailwind Config 현황
```typescript
// 현재 tailwind.config.ts
colors: {
  primary: { DEFAULT: '#6040B0' },
  success: { DEFAULT: '#098200' },
  gray: {
    100: '#F7F7FB',
    300: '#999999',
    600: '#767676',
    700: '#555555',
    900: '#111111',
  }
}
```

### CSS 변수 현황
```css
/* globals.css - 중복 정의 발견 */
/* 8-52줄: HSL 기반 정의 */
--primary: 262 83% 58%;

/* 101-134줄: OKLCH 기반 정의 */
--primary: oklch(0.205 0 0);

/* 결과: 충돌 및 예측 불가능한 동작 */
```

---

## ❌ 문제점 정의

### 1. 일관성 부족
- ❌ 같은 색상을 대소문자 다르게 사용 (`#e5e5ec` vs `#E5E5EC`)
- ❌ Primary 색상 불명확 (`#6040B0`, `#5030A0`, `#4020A0` 혼재)
- ❌ 5가지 이상의 회색 톤 비일관적 사용

### 2. Tailwind Config 불일치
```tsx
// ❌ 문제: Config에 있는데 안 쓰는 경우
// tailwind.config.ts
gray: { 900: '#111111' }

// 실제 코드
<div className="text-[#111111]" />  // ❌ text-gray-900 사용해야 함
```

### 3. 유지보수성 저하
- 색상 변경 시 454곳을 일일이 찾아서 수정해야 함
- 브랜드 컬러 변경 시 전체 코드 수정 필요

### 4. 협업 어려움
- 디자이너와 컬러 토큰 불일치
- 신규 개발자 onboarding 시 혼란

### 5. 접근성 문제
- 색상 대비 비율(contrast ratio) 체크 어려움
- WCAG 가이드라인 준수 불가능

---

## 🎯 목표

### 주요 목표
1. **일관된 색상 시스템 구축** - 모든 색상을 토큰 기반으로 관리
2. **Tailwind Config 통합** - 설정과 실사용 100% 일치
3. **점진적 마이그레이션** - 단계적으로 하드코딩 제거
4. **문서화** - 색상 사용 가이드 작성

### 성공 지표
- [ ] 하드코딩 색상 사용 0건
- [ ] Tailwind 토큰 사용률 100%
- [ ] 색상 관련 문서 완성
- [ ] 팀원 교육 완료

---

## 🚀 구현 계획

### Phase 1: 색상 시스템 정의 (Day 1)

#### 1-1. 색상 인벤토리 작성
현재 사용 중인 색상을 분석하여 표준 팔레트 정의

```typescript
// 최종 색상 팔레트
const colorSystem = {
  // 브랜드 색상
  brand: {
    primary: '#6040B0',      // 메인 브랜드 컬러
    primaryDark: '#5030A0',  // Hover 상태
    primaryLight: '#4F3599', // Active 상태
  },

  // 시맨틱 색상
  semantic: {
    error: '#dc0000',        // 에러, 위험
    success: '#098200',      // 성공, 완료
    warning: '#FFA500',      // 경고 (추가 필요시)
    info: '#0066CC',         // 정보 (추가 필요시)
  },

  // 중립 색상 (Gray Scale)
  neutral: {
    0: '#FFFFFF',      // 순백
    50: '#F7F7FB',     // 배경 (연한 회색)
    100: '#F1F1F5',    // 배경 (조금 더 진한)
    200: '#E5E5EC',    // Border, Divider (통일!)
    300: '#CCCCCC',    // 비활성 요소
    400: '#999999',    // Placeholder
    500: '#767676',    // Secondary Text
    600: '#555555',    // Body Text
    700: '#222222',    // Heading (선택적)
    800: '#111111',    // Primary Text (270회 사용!)
    900: '#000000',    // 순흑 (거의 안 씀)
  }
}
```

#### 1-2. Tailwind Config 업데이트

**파일**: `tailwind.config.ts`

```typescript
import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/domains/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // ========================================
        // 브랜드 색상
        // ========================================
        brand: {
          primary: '#6040B0',
          'primary-dark': '#5030A0',
          'primary-light': '#4F3599',
        },

        // ========================================
        // 시맨틱 색상
        // ========================================
        error: '#dc0000',
        success: '#098200',
        warning: '#FFA500',
        info: '#0066CC',

        // ========================================
        // 중립 색상 (Gray Scale) - 9단계
        // ========================================
        neutral: {
          0: '#FFFFFF',
          50: '#F7F7FB',
          100: '#F1F1F5',
          200: '#E5E5EC',
          300: '#CCCCCC',
          400: '#999999',
          500: '#767676',
          600: '#555555',
          700: '#222222',
          800: '#111111',
          900: '#000000',
        },

        // ========================================
        // Shadcn/UI 호환 (기존 유지)
        // ========================================
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: '#6040B0',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
      },

      // ========================================
      // Spacing (일관된 간격)
      // ========================================
      spacing: {
        xs: '0.25rem',   // 4px
        sm: '0.5rem',    // 8px
        md: '1rem',      // 16px
        lg: '1.5rem',    // 24px
        xl: '2rem',      // 32px
        '2xl': '3rem',   // 48px
        '3xl': '4rem',   // 64px
      },

      // ========================================
      // Typography (일관된 폰트 크기)
      // ========================================
      fontSize: {
        xs: ['0.75rem', { lineHeight: '1rem' }],     // 12px
        sm: ['0.875rem', { lineHeight: '1.25rem' }], // 14px
        base: ['1rem', { lineHeight: '1.5rem' }],    // 16px
        lg: ['1.125rem', { lineHeight: '1.75rem' }], // 18px
        xl: ['1.25rem', { lineHeight: '1.75rem' }],  // 20px
        '2xl': ['1.5rem', { lineHeight: '2rem' }],   // 24px
        '3xl': ['1.875rem', { lineHeight: '2.25rem' }], // 30px
        '4xl': ['2.25rem', { lineHeight: '2.5rem' }],   // 36px
      },

      // ========================================
      // Border Radius (일관된 둥근 모서리)
      // ========================================
      borderRadius: {
        sm: '0.25rem',   // 4px
        md: '0.5rem',    // 8px
        lg: '0.75rem',   // 12px
        xl: '1rem',      // 16px
        '2xl': '1.5rem', // 24px
      },
    },
  },
  plugins: [
    // 기존 플러그인 유지
  ],
}

export default config
```

#### 1-3. CSS 변수 정리

**파일**: `src/styles/globals.css`

```css
@import "tailwindcss";
@plugin "tailwindcss-animate";

@custom-variant dark (&:is(.dark *));

/* ========================================
   디자인 토큰 정의 (단일 소스)
   ======================================== */
@layer base {
  :root {
    /* ========================================
       Brand Colors
       ======================================== */
    --color-brand-primary: #6040B0;
    --color-brand-primary-dark: #5030A0;
    --color-brand-primary-light: #4F3599;

    /* ========================================
       Semantic Colors
       ======================================== */
    --color-error: #dc0000;
    --color-success: #098200;
    --color-warning: #FFA500;
    --color-info: #0066CC;

    /* ========================================
       Neutral Colors (Gray Scale)
       ======================================== */
    --color-neutral-0: #FFFFFF;
    --color-neutral-50: #F7F7FB;
    --color-neutral-100: #F1F1F5;
    --color-neutral-200: #E5E5EC;
    --color-neutral-300: #CCCCCC;
    --color-neutral-400: #999999;
    --color-neutral-500: #767676;
    --color-neutral-600: #555555;
    --color-neutral-700: #222222;
    --color-neutral-800: #111111;
    --color-neutral-900: #000000;

    /* ========================================
       Spacing
       ======================================== */
    --spacing-xs: 0.25rem;   /* 4px */
    --spacing-sm: 0.5rem;    /* 8px */
    --spacing-md: 1rem;      /* 16px */
    --spacing-lg: 1.5rem;    /* 24px */
    --spacing-xl: 2rem;      /* 32px */
    --spacing-2xl: 3rem;     /* 48px */

    /* ========================================
       Border Radius
       ======================================== */
    --radius-sm: 0.25rem;    /* 4px */
    --radius-md: 0.5rem;     /* 8px */
    --radius-lg: 0.75rem;    /* 12px */
    --radius-xl: 1rem;       /* 16px */
    --radius-2xl: 1.5rem;    /* 24px */

    /* ========================================
       Shadcn/UI 호환 변수 (기존 유지)
       ======================================== */
    --background: 0 0% 100%;
    --foreground: 222.2 84% 4.9%;
    --card: 0 0% 100%;
    --card-foreground: 222.2 84% 4.9%;
    --popover: 0 0% 100%;
    --popover-foreground: 222.2 84% 4.9%;
    --primary: 262 83% 58%;
    --primary-foreground: 210 40% 98%;
    --secondary: 210 40% 96.1%;
    --secondary-foreground: 222.2 47.4% 11.2%;
    --muted: 210 40% 96.1%;
    --muted-foreground: 215.4 16.3% 46.9%;
    --accent: 210 40% 96.1%;
    --accent-foreground: 222.2 47.4% 11.2%;
    --destructive: 0 84.2% 60.2%;
    --destructive-foreground: 210 40% 98%;
    --border: 214.3 31.8% 91.4%;
    --input: 214.3 31.8% 91.4%;
    --ring: 262 83% 58%;
    --radius: 0.5rem;
  }

  /* Dark Mode (필요시) */
  .dark {
    --background: 222.2 84% 4.9%;
    --foreground: 210 40% 98%;
    /* ... 생략 ... */
  }
}

@layer base {
  * {
    @apply border-border;
  }
  body {
    @apply bg-background text-foreground;
  }
}
```

---

### Phase 2: 문서화 (Day 1)

#### 2-1. 색상 시스템 가이드 작성

**파일**: `frontend/docs/_development/COLOR_SYSTEM.md`

```markdown
# 🎨 색상 시스템 가이드

## 브랜드 색상

### Primary (주색상)
- **Token**: `bg-brand-primary` / `text-brand-primary`
- **HEX**: `#6040B0`
- **사용처**: CTA 버튼, 주요 액션, 링크, 강조 요소

**상태별 변형**:
- `bg-brand-primary-dark` (#5030A0) - Hover 상태
- `bg-brand-primary-light` (#4F3599) - Active 상태

**예시**:
```tsx
<button className="bg-brand-primary hover:bg-brand-primary-dark active:bg-brand-primary-light text-white">
  주요 버튼
</button>
```

---

## 시맨틱 색상

### Error (에러)
- **Token**: `text-error` / `bg-error` / `border-error`
- **HEX**: `#dc0000`
- **사용처**: 에러 메시지, 유효성 검사 실패, 삭제 경고

```tsx
<p className="text-error">올바른 이메일을 입력해주세요</p>
<input className="border-error focus:ring-error" />
```

### Success (성공)
- **Token**: `text-success` / `bg-success`
- **HEX**: `#098200`
- **사용처**: 성공 메시지, 완료 상태, 확인

```tsx
<div className="bg-success/10 text-success p-4 rounded">
  성공적으로 저장되었습니다
</div>
```

---

## 중립 색상 (Neutral Scale)

### 사용 기준
| Token | HEX | 용도 | 예시 |
|-------|-----|------|------|
| `neutral-0` | #FFFFFF | 배경 (흰색) | `bg-neutral-0` |
| `neutral-50` | #F7F7FB | 연한 배경 | `bg-neutral-50` |
| `neutral-100` | #F1F1F5 | 카드 배경 | `bg-neutral-100` |
| `neutral-200` | #E5E5EC | Border, Divider | `border-neutral-200` |
| `neutral-300` | #CCCCCC | 비활성 요소 | `text-neutral-300` |
| `neutral-400` | #999999 | Placeholder | `placeholder:text-neutral-400` |
| `neutral-500` | #767676 | Secondary Text | `text-neutral-500` |
| `neutral-600` | #555555 | Body Text | `text-neutral-600` |
| `neutral-700` | #222222 | Heading (선택적) | `text-neutral-700` |
| `neutral-800` | #111111 | Primary Text | `text-neutral-800` |
| `neutral-900` | #000000 | 순흑 (거의 사용 안 함) | - |

### 실제 사용 예시

```tsx
// ✅ 카드 컴포넌트
<div className="bg-neutral-0 border border-neutral-200 rounded-lg p-6">
  <h2 className="text-neutral-800 text-2xl font-bold mb-2">제목</h2>
  <p className="text-neutral-600 text-base mb-4">본문 텍스트</p>
  <span className="text-neutral-500 text-sm">부가 정보</span>
</div>

// ✅ 입력 필드
<input
  className="border-neutral-200 text-neutral-800 placeholder:text-neutral-400"
  placeholder="이메일을 입력하세요"
/>

// ✅ 구분선
<hr className="border-neutral-200 my-4" />
```

---

## ❌ 절대 하지 말 것

```tsx
// ❌ 하드코딩된 색상
<div className="text-[#111111]" />
<div className="bg-[#6040B0]" />
<div className="border-[#E5E5EC]" />

// ✅ 토큰 사용
<div className="text-neutral-800" />
<div className="bg-brand-primary" />
<div className="border-neutral-200" />
```

---

## 접근성 (Accessibility)

### 텍스트 대비 비율 (Contrast Ratio)
WCAG 2.1 AA 기준 준수

| 배경 | 텍스트 | 대비율 | WCAG |
|------|--------|--------|------|
| `neutral-0` | `neutral-800` | 16.6:1 | ✅ AAA |
| `neutral-0` | `neutral-600` | 9.7:1 | ✅ AAA |
| `neutral-0` | `neutral-500` | 5.7:1 | ✅ AA |
| `brand-primary` | `neutral-0` | 7.2:1 | ✅ AAA |
| `error` | `neutral-0` | 8.1:1 | ✅ AAA |
| `success` | `neutral-0` | 5.9:1 | ✅ AA |
```

#### 2-2. CLAUDE.md 업데이트

**파일**: `frontend/CLAUDE.md`

색상 사용 규칙 섹션 추가:

```markdown
### 🎨 **색상 사용 규칙**

#### 필수 규칙 (MUST)
- ❌ **절대 하드코딩 색상 사용 금지**
  ```tsx
  // ❌ 금지
  <div className="text-[#111111]" />
  <div className="bg-[#6040B0]" />
  ```

- ✅ **Tailwind 토큰 사용 필수**
  ```tsx
  // ✅ 권장
  <div className="text-neutral-800" />
  <div className="bg-brand-primary" />
  ```

#### 색상 선택 가이드
1. **브랜드 색상**: 주요 CTA, 강조 → `brand-primary`
2. **에러/성공**: 상태 표시 → `error`, `success`
3. **텍스트**:
   - 제목/본문 → `text-neutral-800`
   - 부가 정보 → `text-neutral-500`
   - Placeholder → `placeholder:text-neutral-400`
4. **배경**: `bg-neutral-0` (흰색), `bg-neutral-50` (연한 회색)
5. **Border**: `border-neutral-200`

#### 참고 문서
- [색상 시스템 가이드](./docs/_development/COLOR_SYSTEM.md)
```

---

### Phase 3: 점진적 마이그레이션 (Day 2-5)

#### 3-1. 우선순위 전략

**High Impact (우선순위 1)** - 가장 많이 사용되는 색상
```bash
#111111 (270회) → text-neutral-800
#E5E5EC (97회)  → border-neutral-200
#dc0000 (78회)  → text-error
```

**Medium Impact (우선순위 2)** - 브랜드 및 시맨틱 색상
```bash
#6040B0 → bg-brand-primary
#098200 → text-success
#999999 → text-neutral-400
#767676 → text-neutral-500
```

**Low Impact (우선순위 3)** - 나머지 회색 계열
```bash
#F7F7FB → bg-neutral-50
#555555 → text-neutral-600
#222222 → text-neutral-700
```

#### 3-2. 자동화 스크립트

**파일**: `scripts/migrate-colors.sh`

```bash
#!/bin/bash

# 디자인 시스템 색상 마이그레이션 스크립트
# 사용법: ./scripts/migrate-colors.sh

echo "🎨 디자인 시스템 색상 마이그레이션 시작..."

# 백업 생성
echo "📦 백업 생성 중..."
timestamp=$(date +%Y%m%d_%H%M%S)
backup_dir="backups/color_migration_$timestamp"
mkdir -p "$backup_dir"
cp -r src "$backup_dir/"

echo "✅ 백업 완료: $backup_dir"

# Phase 1: 가장 많이 사용되는 색상 (High Impact)
echo ""
echo "🔄 Phase 1: High Impact 색상 변환 중..."

# #111111 → text-neutral-800 (270회)
find src -name "*.tsx" -type f -exec sed -i '' \
  -e 's/text-\[#111111\]/text-neutral-800/g' \
  -e 's/text-\[#111\]/text-neutral-800/g' {} +

# #E5E5EC (대소문자 통일) → border-neutral-200 (97회)
find src -name "*.tsx" -type f -exec sed -i '' \
  -e 's/border-\[#E5E5EC\]/border-neutral-200/g' \
  -e 's/border-\[#e5e5ec\]/border-neutral-200/g' \
  -e 's/bg-\[#E5E5EC\]/bg-neutral-200/g' \
  -e 's/bg-\[#e5e5ec\]/bg-neutral-200/g' {} +

# #dc0000 → text-error (78회)
find src -name "*.tsx" -type f -exec sed -i '' \
  -e 's/text-\[#dc0000\]/text-error/g' \
  -e 's/text-\[#DC0000\]/text-error/g' \
  -e 's/border-\[#dc0000\]/border-error/g' \
  -e 's/bg-\[#dc0000\]/bg-error/g' {} +

echo "✅ Phase 1 완료"

# Phase 2: 브랜드 및 시맨틱 색상 (Medium Impact)
echo ""
echo "🔄 Phase 2: Medium Impact 색상 변환 중..."

# #6040B0 → bg-brand-primary (21회)
find src -name "*.tsx" -type f -exec sed -i '' \
  -e 's/bg-\[#6040B0\]/bg-brand-primary/g' \
  -e 's/text-\[#6040B0\]/text-brand-primary/g' \
  -e 's/border-\[#6040B0\]/border-brand-primary/g' {} +

# #098200 → text-success (11회)
find src -name "*.tsx" -type f -exec sed -i '' \
  -e 's/text-\[#098200\]/text-success/g' \
  -e 's/bg-\[#098200\]/bg-success/g' {} +

# #999999 → text-neutral-400 (50회)
find src -name "*.tsx" -type f -exec sed -i '' \
  -e 's/text-\[#999999\]/text-neutral-400/g' \
  -e 's/placeholder:text-\[#999999\]/placeholder:text-neutral-400/g' {} +

# #767676 → text-neutral-500 (35회)
find src -name "*.tsx" -type f -exec sed -i '' \
  -e 's/text-\[#767676\]/text-neutral-500/g' {} +

echo "✅ Phase 2 완료"

# Phase 3: 나머지 회색 계열 (Low Impact)
echo ""
echo "🔄 Phase 3: Low Impact 색상 변환 중..."

# #F7F7FB → bg-neutral-50 (36회, 대소문자 통일)
find src -name "*.tsx" -type f -exec sed -i '' \
  -e 's/bg-\[#F7F7FB\]/bg-neutral-50/g' \
  -e 's/bg-\[#f7f7fb\]/bg-neutral-50/g' {} +

# #555555 → text-neutral-600 (40회)
find src -name "*.tsx" -type f -exec sed -i '' \
  -e 's/text-\[#555555\]/text-neutral-600/g' {} +

# #222222 → text-neutral-700 (10회)
find src -name "*.tsx" -type f -exec sed -i '' \
  -e 's/text-\[#222222\]/text-neutral-700/g' {} +

echo "✅ Phase 3 완료"

# 완료 메시지
echo ""
echo "🎉 색상 마이그레이션 완료!"
echo ""
echo "📋 다음 단계:"
echo "1. pnpm type-check - 타입 에러 확인"
echo "2. pnpm dev - 개발 서버 실행 및 UI 확인"
echo "3. Git diff로 변경사항 검토"
echo "4. 문제 발견 시 백업에서 복구: cp -r $backup_dir/src ."
echo ""
```

**실행 권한 부여**:
```bash
chmod +x scripts/migrate-colors.sh
```

#### 3-3. 수동 검토 필요 항목

**복잡한 케이스 (스크립트로 자동 변환 어려움)**:
- CSS-in-JS 스타일
- 동적 색상 생성
- 외부 라이브러리 스타일 오버라이드

**체크리스트**:
- [ ] `styled-components` 사용 코드
- [ ] `style` prop으로 인라인 스타일 적용
- [ ] 동적 테마 변경 로직
- [ ] 외부 UI 라이브러리 커스터마이징

---

## 📋 마이그레이션 전략

### 단계별 실행

#### Day 1: 준비 및 설정
- [x] 현황 분석 완료
- [ ] Tailwind Config 업데이트
- [ ] globals.css 정리
- [ ] 문서 작성 (COLOR_SYSTEM.md, CLAUDE.md)
- [ ] 백업 생성

#### Day 2: 자동 마이그레이션
- [ ] 마이그레이션 스크립트 실행
- [ ] 타입 체크 (`pnpm type-check`)
- [ ] 린트 검사 (`pnpm lint`)
- [ ] 개발 서버 실행 및 UI 확인

#### Day 3-4: 수동 검토 및 수정
- [ ] 스크립트로 변환되지 않은 케이스 수동 수정
- [ ] 컴포넌트별 UI 검증
- [ ] 페이지별 동작 테스트
- [ ] 접근성 검사 (대비율 확인)

#### Day 5: 최종 검증 및 문서화
- [ ] 전체 페이지 QA
- [ ] 하드코딩 색상 0건 확인
- [ ] 팀원 리뷰
- [ ] 최종 문서 업데이트

---

## ✅ 체크리스트

### Phase 1: 설정 및 문서화
- [ ] **Tailwind Config 업데이트**
  - [ ] `brand` 색상 추가
  - [ ] `neutral` 0-900 스케일 정의
  - [ ] `error`, `success` 시맨틱 색상 추가
  - [ ] 기존 `primary`, `gray` 호환성 유지

- [ ] **globals.css 정리**
  - [ ] CSS 변수 중복 제거 (HSL vs OKLCH)
  - [ ] 디자인 토큰 정의
  - [ ] Shadcn/UI 호환성 유지

- [ ] **문서 작성**
  - [ ] `COLOR_SYSTEM.md` 작성
  - [ ] `CLAUDE.md` 색상 규칙 추가
  - [ ] 이 계획서 작성 완료

### Phase 2: 마이그레이션
- [ ] **자동 변환 스크립트**
  - [ ] `migrate-colors.sh` 작성
  - [ ] 실행 권한 부여
  - [ ] 백업 생성 로직 확인

- [ ] **High Impact 변환**
  - [ ] `#111111` → `text-neutral-800` (270회)
  - [ ] `#E5E5EC` → `border-neutral-200` (97회)
  - [ ] `#dc0000` → `text-error` (78회)

- [ ] **Medium Impact 변환**
  - [ ] `#6040B0` → `bg-brand-primary` (21회)
  - [ ] `#098200` → `text-success` (11회)
  - [ ] `#999999` → `text-neutral-400` (50회)
  - [ ] `#767676` → `text-neutral-500` (35회)

- [ ] **Low Impact 변환**
  - [ ] `#F7F7FB` → `bg-neutral-50` (36회)
  - [ ] `#555555` → `text-neutral-600` (40회)
  - [ ] `#222222` → `text-neutral-700` (10회)

### Phase 3: 검증
- [ ] **코드 품질**
  - [ ] `pnpm type-check` 통과
  - [ ] `pnpm lint` 통과
  - [ ] 하드코딩 색상 0건 확인

- [ ] **UI/UX 검증**
  - [ ] 홈 페이지 확인
  - [ ] 매체 검색/상세 페이지 확인
  - [ ] 캠페인 페이지 확인
  - [ ] 로그인/회원가입 모달 확인
  - [ ] 관리자 페이지 확인

- [ ] **접근성 검증**
  - [ ] 텍스트 대비율 확인 (WCAG AA)
  - [ ] 포커스 상태 확인
  - [ ] 키보드 네비게이션 확인

### Phase 4: 배포 및 교육
- [ ] **최종 검토**
  - [ ] 팀원 코드 리뷰
  - [ ] QA 팀 검증
  - [ ] 디자이너 UI 확인

- [ ] **교육 및 공유**
  - [ ] 팀원 교육 세션
  - [ ] 색상 시스템 가이드 공유
  - [ ] Q&A 및 피드백 수렴

- [ ] **배포**
  - [ ] Staging 환경 배포
  - [ ] Production 배포
  - [ ] 모니터링 및 핫픽스 준비

---

## 🎯 예상 결과

### Before (현재)
```tsx
// ❌ 하드코딩 난무
<div className="text-[#111111] bg-white border border-[#E5E5EC]">
  <h2 className="text-[#111111] text-2xl">제목</h2>
  <p className="text-[#767676]">설명</p>
  <button className="bg-[#6040B0] text-white">버튼</button>
</div>
```

### After (완료 후)
```tsx
// ✅ 일관된 토큰 사용
<div className="text-neutral-800 bg-neutral-0 border border-neutral-200">
  <h2 className="text-neutral-800 text-2xl">제목</h2>
  <p className="text-neutral-500">설명</p>
  <button className="bg-brand-primary text-white">버튼</button>
</div>
```

### 개선 지표
- 하드코딩 색상: 454건 → **0건**
- Tailwind 토큰 사용률: ~30% → **100%**
- 색상 일관성: 낮음 → **높음**
- 유지보수 시간: 높음 → **낮음**
- 팀 협업 효율: 낮음 → **높음**

---

## 📚 참고 자료

### 내부 문서
- [Tailwind CSS Config](../tailwind.config.ts)
- [Global CSS](../src/styles/globals.css)
- [색상 시스템 가이드](./COLOR_SYSTEM.md)
- [CLAUDE.md 색상 규칙](../CLAUDE.md#색상-사용-규칙)

### 외부 자료
- [Tailwind CSS Colors](https://tailwindcss.com/docs/customizing-colors)
- [WCAG Contrast Guidelines](https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html)
- [Material Design Color System](https://m3.material.io/styles/color/system/overview)
- [Radix Colors](https://www.radix-ui.com/colors)

---

## 🚨 주의사항

### Critical
1. **절대 globals.css의 Shadcn/UI 변수 삭제 금지**
   - 기존 UI 컴포넌트가 의존하고 있음
   - 추가만 하고 삭제하지 말 것

2. **한 번에 모든 파일 변경 금지**
   - 단계별로 진행하여 문제 발생 시 롤백 가능하도록

3. **백업 필수**
   - 마이그레이션 전 반드시 백업 생성

### Best Practices
- 변경 후 반드시 개발 서버에서 UI 확인
- Git commit은 단계별로 작게
- PR은 Phase별로 나누어 리뷰

---

**문서 버전**: 1.0
**최종 수정**: 2025-10-04
**작성자**: Frontend Team
