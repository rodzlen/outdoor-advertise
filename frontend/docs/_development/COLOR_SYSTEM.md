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

### Warning (경고)
- **Token**: `text-warning` / `bg-warning`
- **HEX**: `#FFA500`
- **사용처**: 경고 메시지, 주의 필요 항목

### Info (정보)
- **Token**: `text-info` / `bg-info`
- **HEX**: `#0066CC`
- **사용처**: 정보 메시지, 안내 문구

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

---

## 마이그레이션 가이드

### 기존 색상 → 새 토큰 매핑

| 기존 하드코딩 | 새 토큰 | 사용 횟수 |
|-------------|---------|----------|
| `#111111` | `text-neutral-800` | 270회 |
| `#E5E5EC` / `#e5e5ec` | `border-neutral-200` | 97회 |
| `#dc0000` | `text-error` | 78회 |
| `#6040B0` | `bg-brand-primary` | 21회 |
| `#098200` | `text-success` | 11회 |
| `#999999` | `text-neutral-400` | 50회 |
| `#767676` | `text-neutral-500` | 35회 |
| `#F7F7FB` / `#f7f7fb` | `bg-neutral-50` | 36회 |
| `#555555` | `text-neutral-600` | 40회 |
| `#222222` | `text-neutral-700` | 10회 |

---

**문서 버전**: 1.0
**최종 수정**: 2025-10-04
**작성자**: Frontend Team
