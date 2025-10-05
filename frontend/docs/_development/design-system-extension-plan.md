# 디자인 시스템 확장 계획서 (Typography & Visual System)

**작성일**: 2025-10-05
**상태**: 계획 단계
**담당**: Frontend Team
**예상 기간**: 4-6일
**선행 작업**: [색상 시스템 구축 완료](./design-system-implementation-plan.md)

---

## 📋 목차
1. [현황 분석](#현황-분석)
2. [확장 항목 정의](#확장-항목-정의)
3. [우선순위 및 로드맵](#우선순위-및-로드맵)
4. [상세 구현 계획](#상세-구현-계획)
5. [실전 마이그레이션 가이드](#실전-마이그레이션-가이드)
6. [CVA 기반 컴포넌트 마이그레이션](#cva-기반-컴포넌트-마이그레이션)
7. [반응형 Typography 전략](#반응형-typography-전략)
8. [테스트 및 검증](#테스트-및-검증)
9. [체크리스트](#체크리스트)

---

## 🔍 현황 분석

### 전반적 상황
✅ **완료**: 색상 시스템 (Color System)
🔲 **미완료**: Typography, Shadow, Border Radius, Transition, Z-index, Icon Size

### 사용 현황 통계
```
Typography (font-size, line-height, tracking): 84개 파일, 319건
Shadow & Border Radius: 75개 파일, 233건
```

### 문제점 식별

#### 1. Typography 문제
```tsx
// ❌ 현재: 하드코딩된 픽셀값 + letter-spacing
<h1 className="text-[32px] tracking-[-0.8px]">제목</h1>
<p className="text-[14px] tracking-[-0.35px]">본문</p>
<span className="text-[12px]">캡션</span>

// ❌ 복잡한 반응형
<h1 className="text-[20px] sm:text-[24px] md:text-[28px] lg:text-[32px] tracking-[-0.8px]">

// 문제점:
// - 일관성 없는 크기 사용 (12, 13, 14, 16, 18, 20, 24, 28, 30, 32px 등)
// - line-height 누락으로 가독성 저하
// - letter-spacing (tracking) 하드코딩 (-0.35px, -0.4px, -0.5px, -0.8px)
// - 반응형 대응 시 매우 복잡한 코드
```

#### 2. Shadow 문제
```tsx
// ❌ 현재: 인라인 스타일
<div style={{ boxShadow: '0px 2px 8px 0px rgba(0,0,0,0.08)' }}>

// 문제점:
// - 인라인 스타일로 Tailwind 이점 상실
// - 동일한 그림자를 각 파일에서 재정의
// - 디자인 변경 시 일괄 수정 불가
```

#### 3. Border Radius 문제
```tsx
// ❌ 현재: 컴포넌트별로 다른 값
<div className="rounded-xl">   // 카드
<div className="rounded-2xl">  // 모달
<div className="rounded-[100px]"> // 버튼
<div className="rounded-lg">   // 인풋

// 문제점:
// - 컴포넌트 타입별 일관성 부족
// - 의미론적 네이밍 없음
```

#### 4. Transition 문제
```tsx
// ❌ 현재: 개별 설정
<div className="transition-colors duration-300">
<div className="transition-all duration-200">

// 문제점:
// - 속도 불일치 (150ms, 200ms, 300ms, 500ms 혼재)
// - 애니메이션 일관성 부족
```

#### 5. Spacing (padding/margin) 문제
```tsx
// ❌ 현재: 반복되는 패턴이지만 표준화 안됨
<button className="px-3 sm:px-4 py-1.5 sm:py-2.5">
<div className="px-5 py-3">
<div className="gap-2">

// 문제점:
// - 컴포넌트별로 반복되는 spacing 패턴
// - 일관성 없는 조합
```

#### 6. Focus Ring 문제
```tsx
// ❌ 현재: 하드코딩된 focus 스타일
focus-visible:ring-2 focus-visible:ring-[#111111]/20
focus:ring-2 focus:ring-[#6040B0]

// 문제점:
// - focus 스타일 일관성 부족
// - 색상 하드코딩
```

---

## 🎯 확장 항목 정의

### 1. Typography System ⭐⭐⭐ (최우선)

#### 목표
- 일관된 타이포그래피 스케일 적용
- 반응형 타이포그래피 간소화
- 가독성 향상 (line-height, letter-spacing 포함)

#### 적용 범위
```typescript
// tailwind.config.ts
fontSize: {
  // Display (큰 제목용) - letterSpacing 포함
  'display-lg': ['48px', { lineHeight: '1.2', letterSpacing: '-0.02em' }],
  'display-md': ['40px', { lineHeight: '1.2', letterSpacing: '-0.02em' }],
  'display-sm': ['36px', { lineHeight: '1.2', letterSpacing: '-0.02em' }],

  // Heading (제목용) - letterSpacing 포함
  'heading-xl': ['32px', { lineHeight: '1.3', letterSpacing: '-0.025em' }],   // -0.8px
  'heading-lg': ['28px', { lineHeight: '1.3', letterSpacing: '-0.018em' }],   // -0.5px
  'heading-md': ['24px', { lineHeight: '1.4', letterSpacing: '-0.017em' }],   // -0.4px
  'heading-sm': ['20px', { lineHeight: '1.4', letterSpacing: '-0.025em' }],   // -0.5px
  'heading-xs': ['18px', { lineHeight: '1.5', letterSpacing: '0' }],

  // Body (본문용) - letterSpacing 포함
  'body-lg': ['16px', { lineHeight: '1.6', letterSpacing: '-0.025em' }],      // -0.4px
  'body-md': ['14px', { lineHeight: '1.6', letterSpacing: '-0.025em' }],      // -0.35px
  'body-sm': ['13px', { lineHeight: '1.5', letterSpacing: '-0.02em' }],

  // Caption (작은 텍스트)
  'caption-lg': ['12px', { lineHeight: '1.5', letterSpacing: '0' }],
  'caption-md': ['11px', { lineHeight: '1.5', letterSpacing: '0' }],
  'caption-sm': ['10px', { lineHeight: '1.5', letterSpacing: '0' }],
}

// 💡 letterSpacing이 fontSize에 포함되어 있어 별도 tracking 불필요!

// 사용 예시
<h1 className="text-heading-xl">제목</h1>        // ✅ 32px, line-height 1.3, tracking -0.8px
<p className="text-body-md">본문</p>             // ✅ 14px, line-height 1.6, tracking -0.35px
<span className="text-caption-lg">캡션</span>    // ✅ 12px, line-height 1.5
```

#### 추가: Focus Ring System
```typescript
// tailwind.config.ts - extend
ringColor: {
  'focus-primary': 'rgba(96, 64, 176, 0.2)',    // 브랜드 컬러
  'focus-neutral': 'rgba(17, 17, 17, 0.2)',     // 중립 컬러
}

ringWidth: {
  'focus': '2px',
}

// 사용 예시
<input className="focus-visible:ring-focus focus-visible:ring-focus-primary" />
<button className="focus-visible:ring-focus focus-visible:ring-focus-neutral" />
```

#### 예상 효과
- 코드 가독성 향상
- 반응형 타이포그래피 간소화
- 일관된 텍스트 계층 구조

---

### 2. Shadow System ⭐⭐⭐ (최우선)

#### 목표
- 인라인 스타일 제거
- 엘리베이션(깊이감) 일관성 확보
- 다크모드 대응 용이성

#### 적용 범위
```typescript
// tailwind.config.ts
boxShadow: {
  // 엘리베이션 레벨 (Material Design 참고)
  'elevation-1': '0px 1px 3px 0px rgba(0, 0, 0, 0.08)',     // 미세한 그림자
  'elevation-2': '0px 2px 8px 0px rgba(0, 0, 0, 0.08)',     // 카드 기본
  'elevation-3': '0px 4px 12px 0px rgba(0, 0, 0, 0.12)',    // 호버 상태
  'elevation-4': '0px 8px 24px 0px rgba(0, 0, 0, 0.16)',    // 모달/드롭다운
  'elevation-5': '0px 16px 32px 0px rgba(0, 0, 0, 0.20)',   // 최상위 팝업

  // 특수 용도
  'inner': 'inset 0 2px 4px 0 rgba(0, 0, 0, 0.06)',         // 인풋 내부 그림자
  'focus': '0 0 0 3px rgba(96, 64, 176, 0.2)',              // 포커스 링
  'none': 'none',
}

// 사용 예시
<div className="shadow-elevation-2">카드</div>              // ✅ 기본 카드 그림자
<div className="shadow-elevation-3">호버 카드</div>         // ✅ 호버 시
<div className="shadow-elevation-4">모달</div>              // ✅ 모달 그림자
```

#### 예상 효과
- 인라인 스타일 233건 → 0건
- 디자인 일관성 대폭 향상
- CSS-in-JS에서 Tailwind로 통일

---

### 3. Border Radius System ⭐⭐ (중요)

#### 목표
- 컴포넌트 타입별 일관된 border-radius
- 의미론적 네이밍으로 목적 명확화

#### 적용 범위
```typescript
// tailwind.config.ts
borderRadius: {
  // 기본 크기
  'none': '0',
  'sm': '4px',
  'DEFAULT': '8px',
  'md': '8px',
  'lg': '12px',
  'xl': '16px',
  '2xl': '24px',
  'full': '9999px',

  // 컴포넌트별 (의미론적)
  'button': '9999px',      // 버튼 (완전한 둥근 모서리)
  'card': '16px',          // 카드
  'input': '8px',          // 인풋
  'modal': '24px',         // 모달
  'badge': '100px',        // 배지/태그
  'dropdown': '12px',      // 드롭다운
}

// 사용 예시
<button className="rounded-button">버튼</button>           // ✅ 9999px
<div className="rounded-card">카드</div>                   // ✅ 16px
<input className="rounded-input" />                        // ✅ 8px
<div className="rounded-modal">모달</div>                  // ✅ 24px
```

#### 예상 효과
- 컴포넌트 타입별 일관성 확보
- 가독성 향상 (`rounded-button` vs `rounded-[100px]`)

---

### 4. Transition System ⭐⭐ (중요)

#### 목표
- 일관된 애니메이션 속도
- 사용자 경험 향상

#### 적용 범위
```typescript
// tailwind.config.ts
transitionDuration: {
  'fast': '150ms',      // 미세한 상호작용 (hover, focus)
  'normal': '300ms',    // 일반적인 전환
  'slow': '500ms',      // 부드러운 전환 (모달 등)
}

transitionTimingFunction: {
  'ease-in-out-smooth': 'cubic-bezier(0.4, 0, 0.2, 1)',
  'ease-out-back': 'cubic-bezier(0.34, 1.56, 0.64, 1)',
}

// 사용 예시
<button className="transition-colors duration-fast">     // ✅ 150ms
<div className="transition-all duration-normal">         // ✅ 300ms
<div className="transition-opacity duration-slow">       // ✅ 500ms
```

---

### 5. Z-index System ⭐ (보통)

#### 목표
- 레이어링 명확화
- z-index 충돌 방지

#### 적용 범위
```typescript
// tailwind.config.ts
zIndex: {
  'base': 0,
  'dropdown': 10,
  'sticky': 20,
  'modal-backdrop': 30,
  'modal': 40,
  'popover': 50,
  'tooltip': 60,
  'notification': 70,
}

// 사용 예시
<div className="z-dropdown">드롭다운</div>               // ✅ 10
<div className="z-modal-backdrop">모달 배경</div>        // ✅ 30
<div className="z-modal">모달</div>                      // ✅ 40
```

---

### 6. Icon Size System ⭐ (선택)

#### 목표
- SVG 아이콘 크기 일관성
- 재사용 가능한 아이콘 컴포넌트

#### 적용 범위
```typescript
// globals.css (CSS 변수)
:root {
  --icon-xs: 12px;
  --icon-sm: 14px;
  --icon-md: 16px;
  --icon-lg: 20px;
  --icon-xl: 24px;
  --icon-2xl: 32px;
}

// 또는 Tailwind extend
width: {
  'icon-xs': '12px',
  'icon-sm': '14px',
  'icon-md': '16px',
  'icon-lg': '20px',
  'icon-xl': '24px',
}
height: {
  'icon-xs': '12px',
  'icon-sm': '14px',
  'icon-md': '16px',
  'icon-lg': '20px',
  'icon-xl': '24px',
}

// 사용 예시
<svg className="w-icon-md h-icon-md">...</svg>            // ✅ 16x16
<svg className="w-icon-lg h-icon-lg">...</svg>            // ✅ 20x20
```

---

## 🗓️ 우선순위 및 로드맵

### Phase 1: Typography System (2일) ⭐⭐⭐
**목표**: 하드코딩된 폰트 사이즈 제거

**작업 내용**:
1. tailwind.config.ts에 fontSize 정의
2. 자주 사용되는 컴포넌트부터 적용 (Button, Input, Card)
3. 페이지별로 점진적 마이그레이션

**측정 지표**:
- `text-[XXpx]` 패턴 사용: 319건 → 0건
- Typography 토큰 사용률: 100%

---

### Phase 2: Shadow System (1일) ⭐⭐⭐
**목표**: 인라인 스타일 제거, 일관된 elevation

**작업 내용**:
1. tailwind.config.ts에 boxShadow 정의
2. 인라인 스타일 검색 및 교체
3. 컴포넌트별 적절한 elevation 레벨 적용

**측정 지표**:
- 인라인 boxShadow 스타일: 233건 → 0건
- Shadow 토큰 사용률: 100%

---

### Phase 3: Border Radius & Transition (1일) ⭐⭐
**목표**: 컴포넌트별 일관성 확보

**작업 내용**:
1. tailwind.config.ts에 borderRadius, transitionDuration 정의
2. 컴포넌트 타입별 적절한 radius 적용
3. transition 속도 통일

**측정 지표**:
- `rounded-[XXpx]` 패턴 감소
- transition 속도 일관성 확보

---

### Phase 4: Z-index & Icon (0.5일) ⭐
**목표**: 레이어링 및 아이콘 일관성

**작업 내용**:
1. zIndex 시스템 정의
2. 아이콘 크기 표준화

**측정 지표**:
- z-index 충돌: 0건
- 아이콘 크기 일관성: 100%

---

## 📝 상세 구현 계획

### Step 1: tailwind.config.ts 확장

```typescript
// tailwind.config.ts
import type { Config } from 'tailwindcss'
import plugin from 'tailwindcss/plugin'

const config: Config = {
  // ... 기존 설정

  theme: {
    extend: {
      // ========================================
      // Typography System
      // ========================================
      fontSize: {
        // Display
        'display-lg': ['48px', { lineHeight: '1.2', letterSpacing: '-0.02em' }],
        'display-md': ['40px', { lineHeight: '1.2', letterSpacing: '-0.02em' }],
        'display-sm': ['36px', { lineHeight: '1.2', letterSpacing: '-0.02em' }],

        // Heading (letterSpacing 포함!)
        'heading-xl': ['32px', { lineHeight: '1.3', letterSpacing: '-0.025em' }],   // -0.8px
        'heading-lg': ['28px', { lineHeight: '1.3', letterSpacing: '-0.018em' }],   // -0.5px
        'heading-md': ['24px', { lineHeight: '1.4', letterSpacing: '-0.017em' }],   // -0.4px
        'heading-sm': ['20px', { lineHeight: '1.4', letterSpacing: '-0.025em' }],   // -0.5px
        'heading-xs': ['18px', { lineHeight: '1.5', letterSpacing: '0' }],

        // Body (letterSpacing 포함!)
        'body-lg': ['16px', { lineHeight: '1.6', letterSpacing: '-0.025em' }],      // -0.4px
        'body-md': ['14px', { lineHeight: '1.6', letterSpacing: '-0.025em' }],      // -0.35px
        'body-sm': ['13px', { lineHeight: '1.5', letterSpacing: '-0.02em' }],

        // Caption
        'caption-lg': ['12px', { lineHeight: '1.5', letterSpacing: '0' }],
        'caption-md': ['11px', { lineHeight: '1.5', letterSpacing: '0' }],
        'caption-sm': ['10px', { lineHeight: '1.5', letterSpacing: '0' }],
      },

      // ========================================
      // Shadow System (Elevation)
      // ========================================
      boxShadow: {
        'elevation-1': '0px 1px 3px 0px rgba(0, 0, 0, 0.08)',
        'elevation-2': '0px 2px 8px 0px rgba(0, 0, 0, 0.08)',
        'elevation-3': '0px 4px 12px 0px rgba(0, 0, 0, 0.12)',
        'elevation-4': '0px 8px 24px 0px rgba(0, 0, 0, 0.16)',
        'elevation-5': '0px 16px 32px 0px rgba(0, 0, 0, 0.20)',
        'inner': 'inset 0 2px 4px 0 rgba(0, 0, 0, 0.06)',
      },

      // ========================================
      // Border Radius System
      // ========================================
      borderRadius: {
        'button': '9999px',
        'card': '16px',
        'input': '8px',
        'modal': '24px',
        'badge': '100px',
        'dropdown': '12px',
      },

      // ========================================
      // Transition System
      // ========================================
      transitionDuration: {
        'fast': '150ms',
        'normal': '300ms',
        'slow': '500ms',
      },

      transitionTimingFunction: {
        'ease-in-out-smooth': 'cubic-bezier(0.4, 0, 0.2, 1)',
        'ease-out-back': 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },

      // ========================================
      // Z-index System
      // ========================================
      zIndex: {
        'base': '0',
        'dropdown': '10',
        'sticky': '20',
        'modal-backdrop': '30',
        'modal': '40',
        'popover': '50',
        'tooltip': '60',
        'notification': '70',
      },

      // ========================================
      // Icon Size System
      // ========================================
      width: {
        'icon-xs': '12px',
        'icon-sm': '14px',
        'icon-md': '16px',
        'icon-lg': '20px',
        'icon-xl': '24px',
        'icon-2xl': '32px',
      },
      height: {
        'icon-xs': '12px',
        'icon-sm': '14px',
        'icon-md': '16px',
        'icon-lg': '20px',
        'icon-xl': '24px',
        'icon-2xl': '32px',
      },

      // ========================================
      // Focus Ring System
      // ========================================
      ringColor: {
        'focus-primary': 'rgba(96, 64, 176, 0.2)',
        'focus-neutral': 'rgba(17, 17, 17, 0.2)',
      },

      ringWidth: {
        'focus': '2px',
      },
    },
  },

  plugins: [
    // ========================================
    // 반응형 Typography Plugin
    // ========================================
    plugin(function({ addComponents }) {
      addComponents({
        // Responsive Heading XL: 20px → 24px → 28px → 32px
        '.text-responsive-heading-xl': {
          fontSize: '20px',
          lineHeight: '1.4',
          letterSpacing: '-0.025em',
          '@screen sm': {
            fontSize: '24px',
            lineHeight: '1.35',
          },
          '@screen md': {
            fontSize: '28px',
            lineHeight: '1.3',
          },
          '@screen lg': {
            fontSize: '32px',
            lineHeight: '1.3',
            letterSpacing: '-0.025em',
          },
        },

        // Responsive Body: 13px → 14px → 16px
        '.text-responsive-body': {
          fontSize: '13px',
          lineHeight: '1.5',
          '@screen sm': {
            fontSize: '14px',
            lineHeight: '1.6',
            letterSpacing: '-0.025em',
          },
          '@screen lg': {
            fontSize: '16px',
            letterSpacing: '-0.025em',
          },
        },

        // Responsive Caption: 10px → 11px → 12px
        '.text-responsive-caption': {
          fontSize: '10px',
          lineHeight: '1.5',
          '@screen sm': {
            fontSize: '11px',
          },
          '@screen md': {
            fontSize: '12px',
          },
        },
      })
    }),
  ],
}

export default config
```

---

### Step 2: CSS 변수 정의 (globals.css)

```css
/* globals.css */
@layer base {
  :root {
    /* ========================================
       Typography (이미 fontSize로 정의됨)
       ======================================== */

    /* ========================================
       Elevation/Shadow (선택적, Tailwind로도 충분)
       ======================================== */
    --shadow-elevation-1: 0px 1px 3px 0px rgba(0, 0, 0, 0.08);
    --shadow-elevation-2: 0px 2px 8px 0px rgba(0, 0, 0, 0.08);
    --shadow-elevation-3: 0px 4px 12px 0px rgba(0, 0, 0, 0.12);
    --shadow-elevation-4: 0px 8px 24px 0px rgba(0, 0, 0, 0.16);
    --shadow-elevation-5: 0px 16px 32px 0px rgba(0, 0, 0, 0.20);

    /* ========================================
       Icon Sizes
       ======================================== */
    --icon-xs: 12px;
    --icon-sm: 14px;
    --icon-md: 16px;
    --icon-lg: 20px;
    --icon-xl: 24px;
    --icon-2xl: 32px;
  }
}
```

---

## 🛠️ 실전 마이그레이션 가이드

### Button 컴포넌트 전체 마이그레이션 예시

#### Before (현재 코드)
```tsx
// src/components/ui/button.tsx
import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-[16px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]/20 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-neutral-800 text-white hover:bg-neutral-700",
        destructive: "bg-red-600 text-white hover:bg-red-700",
        outline: "border border-neutral-200 bg-white hover:bg-neutral-50",
        secondary: "bg-neutral-50 text-neutral-600 hover:bg-gray-200",
        ghost: "hover:bg-neutral-50",
        link: "text-neutral-800 underline-offset-4 hover:underline",
        primary: "bg-neutral-700 text-white hover:bg-black",
      },
      size: {
        default: "h-12 px-6",
        sm: "h-10 px-4 text-[14px]",
        lg: "h-14 px-8 text-[18px]",
        icon: "h-10 w-10",
        full: "w-full h-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
```

#### After (디자인 시스템 적용)
```tsx
// src/components/ui/button.tsx
import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  // ✅ 개선: text-body-lg, rounded-button, shadow-focus, duration-fast, ring-focus
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-button text-body-lg font-medium transition-colors duration-fast focus-visible:outline-none focus-visible:ring-focus focus-visible:ring-focus-neutral disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-neutral-800 text-white hover:bg-neutral-700",
        destructive: "bg-error text-white hover:bg-error/90",  // ✅ error 토큰 사용
        outline: "border border-neutral-200 bg-white hover:bg-neutral-50",
        secondary: "bg-neutral-50 text-neutral-600 hover:bg-neutral-100",
        ghost: "hover:bg-neutral-50",
        link: "text-neutral-800 underline-offset-4 hover:underline",
        primary: "bg-brand-primary text-white hover:bg-brand-primary-dark",  // ✅ brand 토큰 사용
      },
      size: {
        default: "h-12 px-6",
        sm: "h-10 px-4 text-body-md",      // ✅ text-body-md
        lg: "h-14 px-8 text-heading-xs",   // ✅ text-heading-xs (18px)
        icon: "h-10 w-10",
        full: "w-full h-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
```

#### 변경 사항 요약
| 항목 | Before | After |
|------|--------|-------|
| Font Size (default) | `text-[16px]` | `text-body-lg` (16px + line-height + tracking) |
| Font Size (sm) | `text-[14px]` | `text-body-md` (14px + line-height + tracking) |
| Font Size (lg) | `text-[18px]` | `text-heading-xs` (18px + line-height + tracking) |
| Border Radius | `rounded-full` | `rounded-button` (9999px, 의미론적) |
| Focus Ring | `ring-[#111111]/20` | `ring-focus-neutral` (토큰 사용) |
| Transition Duration | 기본값 | `duration-fast` (150ms) |
| Error Color | `bg-red-600` | `bg-error` (디자인 시스템 토큰) |
| Primary Color | `bg-neutral-700` | `bg-brand-primary` (브랜드 토큰) |

---

## 🎨 CVA 기반 컴포넌트 마이그레이션

### CVA (Class Variance Authority) 패턴 이해

많은 공통 컴포넌트가 CVA를 사용하고 있습니다. CVA 기반 컴포넌트 마이그레이션 전략:

#### 1. Base 클래스 마이그레이션
```tsx
// ❌ Before
const cardVariants = cva(
  "rounded-xl border bg-card text-card-foreground shadow"
)

// ✅ After
const cardVariants = cva(
  "rounded-card border bg-card text-card-foreground shadow-elevation-2"
  // rounded-xl → rounded-card (의미론적)
  // shadow → shadow-elevation-2 (명시적 elevation)
)
```

#### 2. Variant 내부 클래스 마이그레이션
```tsx
// ❌ Before
const alertVariants = cva(
  "rounded-lg border text-[14px]",
  {
    variants: {
      variant: {
        default: "bg-neutral-50 text-neutral-800",
        destructive: "bg-red-50 text-red-900",
      },
    },
  }
)

// ✅ After
const alertVariants = cva(
  "rounded-input border text-body-md",  // text-[14px] → text-body-md
  {
    variants: {
      variant: {
        default: "bg-neutral-50 text-neutral-800",
        destructive: "bg-error/10 text-error",  // error 토큰 활용
      },
    },
  }
)
```

#### 3. Size Variant 마이그레이션
```tsx
// ❌ Before
const inputVariants = cva(
  "border rounded-md",
  {
    variants: {
      size: {
        sm: "h-9 px-3 text-[12px]",
        default: "h-10 px-4 text-[14px]",
        lg: "h-12 px-6 text-[16px]",
      },
    },
  }
)

// ✅ After
const inputVariants = cva(
  "border rounded-input",  // rounded-md → rounded-input
  {
    variants: {
      size: {
        sm: "h-9 px-3 text-caption-lg",      // 12px
        default: "h-10 px-4 text-body-md",   // 14px
        lg: "h-12 px-6 text-body-lg",        // 16px
      },
    },
  }
)
```

---

## 📱 반응형 Typography 전략

### 문제: 복잡한 반응형 코드

현재 코드에서 발견되는 복잡한 반응형 패턴:

```tsx
// ❌ 현재: 매우 복잡
<h1 className="text-[20px] sm:text-[24px] md:text-[28px] lg:text-[32px] tracking-[-0.8px] leading-[1.4]">

// ❌ tracking도 반응형
<p className="tracking-tight sm:tracking-[-0.3px] md:tracking-[-0.4px] lg:tracking-[-0.5px]">
```

### 해결책 1: 통합 Typography 클래스 (권장)

#### 방법: Tailwind Plugin으로 반응형 Typography 생성

```typescript
// tailwind.config.ts
import plugin from 'tailwindcss/plugin'

const config: Config = {
  // ... 기존 설정

  plugins: [
    // 반응형 Typography Plugin
    plugin(function({ addComponents }) {
      addComponents({
        // Responsive Heading XL: 20px → 24px → 28px → 32px
        '.text-responsive-heading-xl': {
          fontSize: '20px',
          lineHeight: '1.4',
          letterSpacing: '-0.025em',
          '@screen sm': {
            fontSize: '24px',
            lineHeight: '1.35',
          },
          '@screen md': {
            fontSize: '28px',
            lineHeight: '1.3',
          },
          '@screen lg': {
            fontSize: '32px',
            lineHeight: '1.3',
            letterSpacing: '-0.025em',
          },
        },

        // Responsive Body: 13px → 14px → 16px
        '.text-responsive-body': {
          fontSize: '13px',
          lineHeight: '1.5',
          '@screen sm': {
            fontSize: '14px',
            lineHeight: '1.6',
            letterSpacing: '-0.025em',
          },
          '@screen lg': {
            fontSize: '16px',
            letterSpacing: '-0.025em',
          },
        },

        // Responsive Caption: 10px → 11px → 12px
        '.text-responsive-caption': {
          fontSize: '10px',
          lineHeight: '1.5',
          '@screen sm': {
            fontSize: '11px',
          },
          '@screen md': {
            fontSize: '12px',
          },
        },
      })
    }),
  ],
}
```

#### 사용 예시

```tsx
// ✅ Before: 복잡한 반응형
<h1 className="text-[20px] sm:text-[24px] md:text-[28px] lg:text-[32px] tracking-[-0.8px] leading-[1.4]">

// ✅ After: 단일 클래스로 해결!
<h1 className="text-responsive-heading-xl">
  제목
</h1>

// ✅ Before: 복잡한 본문
<p className="text-xs sm:text-[13px] md:text-sm lg:text-[16px] tracking-[-0.4px]">

// ✅ After: 깔끔!
<p className="text-responsive-body">
  본문 텍스트
</p>
```

### 해결책 2: 컴포넌트별 기본 반응형 적용

자주 사용되는 컴포넌트에 반응형 기본값 적용:

```tsx
// src/components/ui/typography/heading.tsx (새로 생성)
interface HeadingProps extends React.HTMLAttributes<HTMLHeadingElement> {
  level?: 1 | 2 | 3 | 4 | 5 | 6
  responsive?: boolean
}

export function Heading({
  level = 1,
  responsive = true,
  className,
  ...props
}: HeadingProps) {
  const Tag = `h${level}` as const

  const baseClasses = responsive
    ? 'text-responsive-heading-xl'  // 반응형
    : 'text-heading-xl'              // 고정

  return <Tag className={cn(baseClasses, className)} {...props} />
}

// 사용
<Heading>제목</Heading>                    // ✅ 자동으로 반응형
<Heading responsive={false}>고정 제목</Heading>  // ✅ 고정 크기
```

---

## 🧪 테스트 및 검증

### 1. 시각적 회귀 테스트 (Visual Regression Testing)

#### Storybook + Chromatic 활용 (권장)

```bash
# 1. Storybook 설정 (이미 있다면 skip)
npx storybook@latest init

# 2. Button 스토리 작성
# src/components/ui/button.stories.tsx
import type { Meta, StoryObj } from '@storybook/react'
import { Button } from './button'

const meta: Meta<typeof Button> = {
  title: 'UI/Button',
  component: Button,
  parameters: {
    layout: 'centered',
  },
}

export default meta
type Story = StoryObj<typeof Button>

export const Default: Story = {
  args: {
    children: '버튼',
  },
}

export const AllVariants: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <Button variant="default">Default</Button>
      <Button variant="primary">Primary</Button>
      <Button variant="destructive">Destructive</Button>
      <Button variant="outline">Outline</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="link">Link</Button>
    </div>
  ),
}

export const AllSizes: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      <Button size="sm">Small</Button>
      <Button size="default">Default</Button>
      <Button size="lg">Large</Button>
    </div>
  ),
}
```

```bash
# 3. 스토리북 실행 및 비교
npm run storybook

# 4. Chromatic으로 시각적 회귀 테스트 (선택)
npx chromatic --project-token=<your-token>
```

### 2. 반응형 테스트

#### Playwright를 활용한 자동화 테스트

```typescript
// tests/design-system/typography.spec.ts
import { test, expect } from '@playwright/test'

test.describe('Typography System', () => {
  test('responsive heading renders correctly at different breakpoints', async ({ page }) => {
    await page.goto('/test-typography')  // 테스트 페이지

    // 모바일 (375px)
    await page.setViewportSize({ width: 375, height: 667 })
    const headingMobile = page.locator('h1.text-responsive-heading-xl')
    await expect(headingMobile).toHaveCSS('font-size', '20px')

    // 태블릿 (768px)
    await page.setViewportSize({ width: 768, height: 1024 })
    await expect(headingMobile).toHaveCSS('font-size', '24px')

    // 데스크톱 (1280px)
    await page.setViewportSize({ width: 1280, height: 720 })
    await expect(headingMobile).toHaveCSS('font-size', '32px')
  })

  test('shadow elevation is applied correctly', async ({ page }) => {
    await page.goto('/test-shadows')

    const card = page.locator('.shadow-elevation-2')
    const boxShadow = await card.evaluate(el =>
      window.getComputedStyle(el).boxShadow
    )

    expect(boxShadow).toBe('0px 2px 8px 0px rgba(0, 0, 0, 0.08)')
  })
})
```

### 3. 접근성 테스트

```bash
# axe-core를 활용한 자동화 접근성 테스트
npm install --save-dev @axe-core/playwright

# tests/a11y/button.spec.ts
import { test, expect } from '@playwright/test'
import { injectAxe, checkA11y } from 'axe-playwright'

test.describe('Button Accessibility', () => {
  test('button meets WCAG standards', async ({ page }) => {
    await page.goto('/button-test')
    await injectAxe(page)

    // Focus Ring 확인
    const button = page.locator('button').first()
    await button.focus()
    await expect(button).toHaveCSS('outline', 'none')
    await expect(button).toHaveCSS('box-shadow', /rgba\(96, 64, 176, 0\.2\)/)  // focus ring

    // WCAG 자동 검사
    await checkA11y(page)
  })
})
```

### 4. 디자인 QA 체크리스트

```markdown
## Typography 검증
- [ ] 모든 폰트 크기가 디자인 시스템 토큰 사용
- [ ] line-height 누락 없음
- [ ] letter-spacing 일관성 확인
- [ ] 반응형 Typography 올바르게 작동

## Shadow 검증
- [ ] 인라인 boxShadow 스타일 0건
- [ ] elevation 레벨이 컴포넌트에 맞게 적용됨
- [ ] 호버 시 elevation 변화 확인

## Border Radius 검증
- [ ] rounded-[XXpx] 패턴 0건
- [ ] 컴포넌트별로 의미론적 클래스 사용 (rounded-button, rounded-card 등)

## Focus Ring 검증
- [ ] 모든 인터랙티브 요소에 focus 스타일 적용
- [ ] focus-visible:ring-focus 사용
- [ ] 색상 하드코딩 없음

## 반응형 검증
- [ ] 모바일 (375px): 텍스트 가독성 확인
- [ ] 태블릿 (768px): 레이아웃 깨짐 없음
- [ ] 데스크톱 (1280px+): 모든 요소 올바르게 표시

## 브라우저 호환성
- [ ] Chrome: 정상 작동
- [ ] Safari: 정상 작동
- [ ] Firefox: 정상 작동
- [ ] Edge: 정상 작동
```

---

## 🔄 마이그레이션 전략

### 우선순위 기준
1. **재사용 빈도가 높은 컴포넌트** (Button, Input, Card 등)
2. **하드코딩이 많은 파일** (media-card.tsx, campaign 관련 페이지)
3. **사용자에게 가장 많이 노출되는 페이지** (홈, 미디어 리스트)

### 마이그레이션 프로세스

#### Phase 1: Typography (2일)

**Day 1: 공통 컴포넌트 적용**
```bash
# 1. Button 컴포넌트
src/components/ui/button.tsx

# Before
<button className="text-[16px]">버튼</button>

# After
<button className="text-body-lg">버튼</button>
```

```bash
# 2. Input 컴포넌트
src/components/ui/input.tsx

# Before
<input className="text-[14px]" />

# After
<input className="text-body-md" />
```

```bash
# 3. Card 컴포넌트
src/components/ui/card.tsx

# Before
<h3 className="text-[16px]">제목</h3>
<p className="text-[14px]">본문</p>

# After
<h3 className="text-body-lg font-semibold">제목</h3>
<p className="text-body-md">본문</p>
```

**Day 2: 페이지별 적용**
```bash
# 우선순위 파일 목록
1. src/domains/media/components/media-card.tsx (18건)
2. src/app/campaign/ai-report/* (다수)
3. src/app/(user)/campaign/* (다수)
4. src/components/shared/location-selector.tsx (9건)
```

**자동화 스크립트 (선택적)**
```bash
# text-[16px] → text-body-lg 일괄 변경
find src -name "*.tsx" -exec sed -i '' 's/text-\[16px\]/text-body-lg/g' {} +
find src -name "*.tsx" -exec sed -i '' 's/text-\[14px\]/text-body-md/g' {} +
find src -name "*.tsx" -exec sed -i '' 's/text-\[12px\]/text-caption-lg/g' {} +

# 주의: 자동화 후 반드시 수동 검토 필요!
```

---

#### Phase 2: Shadow (1일)

**검색 및 교체**
```bash
# 1. 인라인 스타일 검색
grep -r "boxShadow:" src/

# 2. 교체 예시
# Before (media-card.tsx:83)
style={{ boxShadow: '0px 2px 8px 0px rgba(0,0,0,0.08)' }}

# After
className="shadow-elevation-2"
```

**파일별 작업**
```bash
1. src/app/(user)/campaign/_source/components/media-showcase/media-card.tsx
2. src/domains/media/components/media-card.tsx
3. 기타 인라인 스타일 사용 컴포넌트
```

---

#### Phase 3: Border Radius & Transition (1일)

**Border Radius**
```bash
# Before
<button className="rounded-[100px]">버튼</button>
<div className="rounded-2xl">카드</div>

# After
<button className="rounded-button">버튼</button>
<div className="rounded-card">카드</div>
```

**Transition**
```bash
# Before
<div className="transition-colors duration-300">

# After
<div className="transition-colors duration-normal">
```

---

#### Phase 4: Z-index & Icon (0.5일)

**Z-index**
```bash
# Before
<div className="z-10">드롭다운</div>

# After
<div className="z-dropdown">드롭다운</div>
```

**Icon Size**
```bash
# Before
<svg width="14" height="14">

# After
<svg className="w-icon-sm h-icon-sm">
```

---

## ✅ 체크리스트

### Phase 1: Typography System
- [ ] tailwind.config.ts에 fontSize 정의 추가
- [ ] Button 컴포넌트 적용
- [ ] Input 컴포넌트 적용
- [ ] Card 컴포넌트 적용
- [ ] media-card.tsx 적용 (18건)
- [ ] campaign 관련 페이지 적용
- [ ] location-selector.tsx 적용 (9건)
- [ ] 전체 검색으로 누락 확인 (`grep -r "text-\[" src/`)
- [ ] 반응형 타이포그래피 테스트 (모바일, 태블릿, 데스크톱)

### Phase 2: Shadow System
- [ ] tailwind.config.ts에 boxShadow 정의 추가
- [ ] 인라인 boxShadow 스타일 검색 (`grep -r "boxShadow:" src/`)
- [ ] media-card.tsx 인라인 스타일 제거
- [ ] 기타 컴포넌트 인라인 스타일 제거
- [ ] 카드/모달/드롭다운 elevation 일관성 확인
- [ ] 다크모드 대응 테스트 (선택적)

### Phase 3: Border Radius & Transition
- [ ] tailwind.config.ts에 borderRadius 정의 추가
- [ ] tailwind.config.ts에 transitionDuration 정의 추가
- [ ] Button: `rounded-button` 적용
- [ ] Input: `rounded-input` 적용
- [ ] Card: `rounded-card` 적용
- [ ] Modal: `rounded-modal` 적용
- [ ] Transition 속도 통일 확인

### Phase 4: Z-index & Icon
- [ ] tailwind.config.ts에 zIndex 정의 추가
- [ ] tailwind.config.ts에 width/height (icon) 정의 추가
- [ ] 드롭다운/모달 z-index 적용
- [ ] SVG 아이콘 크기 통일

### 최종 검증
- [ ] 빌드 에러 없음 확인
- [ ] Lighthouse 성능 점수 변화 확인
- [ ] 디자인 QA (디자이너 검토)
- [ ] 반응형 테스트 (모바일, 태블릿, 데스크톱)
- [ ] 브라우저 호환성 테스트 (Chrome, Safari, Firefox)

---

## 📊 예상 결과

### Before (현재)
```tsx
// ❌ Typography: 하드코딩 319건
<h1 className="text-[32px]">제목</h1>
<p className="text-[14px]">본문</p>

// ❌ Shadow: 인라인 스타일 233건
<div style={{ boxShadow: '0px 2px 8px 0px rgba(0,0,0,0.08)' }}>

// ❌ Border Radius: 의미 없는 값
<button className="rounded-[100px]">버튼</button>

// ❌ Transition: 일관성 없음
<div className="transition-all duration-200">
<div className="transition-colors duration-300">
```

### After (목표)
```tsx
// ✅ Typography: 시맨틱 네이밍
<h1 className="text-heading-xl">제목</h1>
<p className="text-body-md">본문</p>

// ✅ Shadow: Tailwind 클래스
<div className="shadow-elevation-2">

// ✅ Border Radius: 의미론적
<button className="rounded-button">버튼</button>

// ✅ Transition: 일관성 확보
<div className="transition-all duration-normal">
<div className="transition-colors duration-fast">
```

### 측정 지표
| 항목 | Before | After | 개선율 |
|------|--------|-------|--------|
| Typography 하드코딩 | 319건 | 0건 | 100% |
| 인라인 boxShadow | 233건 | 0건 | 100% |
| Border Radius 일관성 | 낮음 | 높음 | - |
| Transition 일관성 | 낮음 | 높음 | - |
| 코드 가독성 | 낮음 | 높음 | - |

---

## 📚 참고 자료

### 디자인 시스템 예시
- [Material Design - Typography](https://m3.material.io/styles/typography/overview)
- [Apple Human Interface Guidelines - Typography](https://developer.apple.com/design/human-interface-guidelines/typography)
- [Tailwind CSS - Typography Plugin](https://tailwindcss.com/docs/typography-plugin)

### 관련 문서
- [색상 시스템 구축 계획](./design-system-implementation-plan.md)
- [COLOR_SYSTEM.md](./COLOR_SYSTEM.md)

---

## 🚀 다음 단계

1. **Phase 1 시작**: Typography 시스템 구축
2. **컴포넌트 적용**: Button, Input, Card부터
3. **점진적 마이그레이션**: 파일별로 천천히 적용
4. **QA 및 검증**: 각 Phase 완료 후 테스트
5. **문서화**: 적용 가이드 작성 (개발자용)

---

**작성자**: Claude (AI Assistant)
**검토 필요**: Frontend Team Lead
**예상 완료일**: 2025-10-09 (4일 소요)
