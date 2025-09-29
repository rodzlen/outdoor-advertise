# 모달 시스템 통합 계획

> 작성일: 2025-09-26
> 작성자: AI Assistant
> 상태: 계획 수립 완료

## 📋 목차

1. [현황 분석](#현황-분석)
2. [통합 목표](#통합-목표)
3. [아키텍처 설계](#아키텍처-설계)
4. [구현 전략](#구현-전략)
5. [마이그레이션 계획](#마이그레이션-계획)
6. [API 레퍼런스](#api-레퍼런스)
7. [예상 효과](#예상-효과)

## 현황 분석

### 현재 모달 시스템 현황

#### 1. 커스텀 Modal 시스템 (`/components/ui/modal/`)

- **구조**: Compound Component 패턴
- **구성 요소**:
  - `modal.tsx` - 메인 모달 컴포넌트
  - `modal-variants.tsx` - 재사용 가능한 모달 변형
  - `modal-provider.tsx` - 전역 상태 관리 Provider
  - `use-modal.ts` - 모달 관리 훅

- **사용 위치**:
  - `/app/media-detail/[id]/` 하위 모달들
  - `/app/campaign/ai-report/` 컴포넌트들

#### 2. Radix UI Dialog 시스템 (`/components/ui/dialog.tsx`)

- **구조**: Radix UI 기반 Dialog 컴포넌트
- **사용 위치**:
  - `/components/shared/auth/` - 로그인/회원가입 모달
  - `/app/profile/page.tsx` - 비밀번호 변경/회원 탈퇴
  - `/app/(admin)/` 하위 페이지들

### 문제점 분석

| 문제점           | 영향도 | 설명                                        |
| ---------------- | ------ | ------------------------------------------- |
| 중복된 시스템    | 높음   | 2개의 모달 시스템 혼재로 일관성 부족        |
| 상태 관리 중복   | 높음   | 각 컴포넌트마다 개별 useState 사용          |
| 로그인 모달 중복 | 중간   | 4개 이상의 페이지에서 동일한 모달 개별 관리 |
| API 불일치       | 중간   | 서로 다른 사용 방법으로 학습 비용 증가      |
| 스타일 불일치    | 낮음   | 모달마다 다른 스타일링 적용                 |

## 통합 목표

### 핵심 목표

- ✅ **단일 통합 모달 시스템** 구축
- ✅ **전역 상태 관리** 시스템 도입
- ✅ **일관된 API**와 스타일 제공
- ✅ **재사용 가능한 모달 템플릿** 제공
- ✅ **타입 안전성** 보장
- ✅ **접근성** 개선

### 성공 지표

- 코드 중복 70% 이상 감소
- 모달 관련 버그 50% 이상 감소
- 새 모달 구현 시간 60% 단축
- 100% 타입 안전성 달성

## 아키텍처 설계

### 전체 구조

```
┌──────────────────────────────────────────────────────┐
│                   Application Layer                   │
├──────────────────────────────────────────────────────┤
│  Pages / Components / Features                        │
│             ↓ use                                     │
└──────────────────────────────────────────────────────┘
                            │
┌──────────────────────────────────────────────────────┐
│                Modal Management Layer                 │
├──────────────────────────────────────────────────────┤
│  • useModal() - 로컬 모달 관리                        │
│  • useGlobalModal() - 전역 모달 접근                  │
│  • useModalStore() - 동적 모달 생성                   │
└──────────────────────────────────────────────────────┘
                            │
┌──────────────────────────────────────────────────────┐
│                   Modal Core Layer                    │
├──────────────────────────────────────────────────────┤
│  • Base Modal Component (Radix UI 기반)               │
│  • Modal Provider (Context + Zustand)                 │
│  • Modal Variants (템플릿 컴포넌트)                   │
│  • Modal Animations (Framer Motion)                  │
└──────────────────────────────────────────────────────┘
```

### 파일 구조

```
src/components/ui/modal/
├── core/
│   ├── modal.tsx                 # 통합 Base Modal
│   ├── modal-context.tsx         # Context Provider
│   └── modal-portal.tsx          # Portal 관리
├── store/
│   ├── modal-store.ts           # Zustand 스토어
│   └── modal-types.ts           # 타입 정의
├── hooks/
│   ├── use-modal.ts             # 로컬 모달 훅
│   ├── use-global-modal.ts      # 전역 모달 훅
│   └── use-modal-store.ts       # 스토어 훅
├── variants/
│   ├── confirm-modal.tsx        # 확인 모달
│   ├── alert-modal.tsx          # 알림 모달
│   ├── form-modal.tsx           # 폼 모달
│   ├── auth-modal.tsx           # 인증 모달
│   └── share-modal.tsx          # 공유 모달
├── styles/
│   ├── modal.css                # 기본 스타일
│   └── animations.ts            # 애니메이션 정의
└── index.ts                     # 통합 export
```

## 구현 전략

### Phase 1: 코어 시스템 구축 (Week 1)

#### 1.1 Base Modal 컴포넌트

```typescript
// src/components/ui/modal/core/modal.tsx
import * as Dialog from '@radix-ui/react-dialog'
import { motion, AnimatePresence } from 'framer-motion'

interface ModalProps {
  open: boolean
  onClose: () => void
  children: React.ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
  position?: 'center' | 'top' | 'bottom'
  closeOnOverlayClick?: boolean
  closeOnEsc?: boolean
  className?: string
}

export const Modal = ({
  open,
  onClose,
  children,
  size = 'md',
  position = 'center',
  ...props
}: ModalProps) => {
  return (
    <Dialog.Root open={open} onOpenChange={onClose}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal>
            <Dialog.Overlay asChild>
              <motion.div
                className="modal-overlay"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              />
            </Dialog.Overlay>
            <Dialog.Content asChild>
              <motion.div
                className={`modal-content modal-${size} modal-${position}`}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
              >
                {children}
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  )
}

// Compound Components
Modal.Header = ModalHeader
Modal.Body = ModalBody
Modal.Footer = ModalFooter
Modal.Close = Dialog.Close
```

#### 1.2 전역 상태 관리

```typescript
// src/components/ui/modal/store/modal-store.ts
import { create } from 'zustand'

interface ModalInstance {
  id: string
  component: React.ComponentType<any>
  props?: any
  options?: ModalOptions
}

interface ModalStore {
  // 전역 모달 상태
  modals: Map<string, ModalInstance>

  // 로그인/회원가입 모달
  authModal: {
    isLoginOpen: boolean
    isSignupOpen: boolean
  }

  // 액션
  openModal: (id: string, modal: Omit<ModalInstance, 'id'>) => void
  closeModal: (id: string) => void
  closeAllModals: () => void

  // 인증 모달 액션
  openLoginModal: () => void
  openSignupModal: () => void
  closeAuthModals: () => void
  switchAuthModal: () => void
}

export const useModalStore = create<ModalStore>((set) => ({
  modals: new Map(),
  authModal: {
    isLoginOpen: false,
    isSignupOpen: false,
  },

  openModal: (id, modal) => set((state) => ({
    modals: new Map(state.modals).set(id, { id, ...modal })
  })),

  closeModal: (id) => set((state) => {
    const newModals = new Map(state.modals)
    newModals.delete(id)
    return { modals: newModals }
  }),

  closeAllModals: () => set({ modals: new Map() }),

  openLoginModal: () => set((state) => ({
    authModal: { ...state.authModal, isLoginOpen: true, isSignupOpen: false }
  })),

  openSignupModal: () => set((state) => ({
    authModal: { ...state.authModal, isSignupOpen: true, isLoginOpen: false }
  })),

  closeAuthModals: () => set({
    authModal: { isLoginOpen: false, isSignupOpen: false }
  }),

  switchAuthModal: () => set((state) => ({
    authModal: {
      isLoginOpen: !state.authModal.isLoginOpen,
      isSignupOpen: !state.authModal.isSignupOpen
    }
  }))
}))
```

### Phase 2: 모달 변형 구현 (Week 1-2)

#### 2.1 Confirm Modal

```typescript
// src/components/ui/modal/variants/confirm-modal.tsx
interface ConfirmModalProps {
  open: boolean
  onClose: () => void
  title: string
  message: string | React.ReactNode
  confirmText?: string
  cancelText?: string
  onConfirm: () => void | Promise<void>
  variant?: 'info' | 'warning' | 'danger'
}

export const ConfirmModal = ({
  open,
  onClose,
  title,
  message,
  confirmText = '확인',
  cancelText = '취소',
  onConfirm,
  variant = 'info'
}: ConfirmModalProps) => {
  const [isLoading, setIsLoading] = useState(false)

  const handleConfirm = async () => {
    setIsLoading(true)
    try {
      await onConfirm()
      onClose()
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} size="sm">
      <Modal.Header>
        <h2>{title}</h2>
      </Modal.Header>
      <Modal.Body>
        <p>{message}</p>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="ghost" onClick={onClose}>
          {cancelText}
        </Button>
        <Button
          variant={variant}
          onClick={handleConfirm}
          loading={isLoading}
        >
          {confirmText}
        </Button>
      </Modal.Footer>
    </Modal>
  )
}
```

#### 2.2 Auth Modal (전역)

```typescript
// src/components/ui/modal/variants/auth-modal.tsx
export const AuthModalProvider = () => {
  const { authModal, closeAuthModals, switchAuthModal } = useModalStore()

  return (
    <>
      <LoginModal
        isOpen={authModal.isLoginOpen}
        onClose={closeAuthModals}
        onSwitchToSignup={switchAuthModal}
      />
      <SignupModal
        isOpen={authModal.isSignupOpen}
        onClose={closeAuthModals}
        onSwitchToLogin={switchAuthModal}
      />
    </>
  )
}
```

### Phase 3: 훅 구현 (Week 2)

#### 3.1 useModal (로컬 모달)

```typescript
// src/components/ui/modal/hooks/use-modal.ts
export const useModal = (initialState = false) => {
  const [isOpen, setIsOpen] = useState(initialState)

  const open = useCallback(() => setIsOpen(true), [])
  const close = useCallback(() => setIsOpen(false), [])
  const toggle = useCallback(() => setIsOpen(prev => !prev), [])

  return {
    isOpen,
    open,
    close,
    toggle,
    setIsOpen
  }
}
```

#### 3.2 useGlobalModal (전역 모달)

```typescript
// src/components/ui/modal/hooks/use-global-modal.ts
export const useGlobalModal = () => {
  const store = useModalStore()

  return {
    // 인증 모달
    openLoginModal: store.openLoginModal,
    openSignupModal: store.openSignupModal,
    closeAuthModals: store.closeAuthModals,

    // 동적 모달
    openModal: store.openModal,
    closeModal: store.closeModal,

    // Promise 기반 모달
    confirm: async (options: ConfirmOptions) => {
      return new Promise((resolve) => {
        const modalId = `confirm-${Date.now()}`
        store.openModal(modalId, {
          component: ConfirmModal,
          props: {
            ...options,
            onConfirm: () => {
              resolve(true)
              store.closeModal(modalId)
            },
            onCancel: () => {
              resolve(false)
              store.closeModal(modalId)
            }
          }
        })
      })
    }
  }
}
```

## 마이그레이션 계획

### 우선순위 및 일정

| 우선순위 | 대상                  | 예상 소요 시간 | 영향도 | 난이도 |
| -------- | --------------------- | -------------- | ------ | ------ |
| 1        | 로그인/회원가입 모달  | 1일            | 높음   | 낮음   |
| 2        | Profile 페이지 Dialog | 0.5일          | 중간   | 낮음   |
| 3        | Media-detail 모달들   | 1일            | 중간   | 중간   |
| 4        | Admin 페이지 Dialog   | 1일            | 낮음   | 낮음   |
| 5        | 기타 컴포넌트         | 0.5일          | 낮음   | 낮음   |

### Step 1: 로그인/회원가입 모달 통합 (Day 1)

#### Before

```typescript
// Header.tsx
const [isLoginModalOpen, setIsLoginModalOpen] = useState(false)
const [isSignupModalOpen, setIsSignupModalOpen] = useState(false)

<LoginModal
  isOpen={isLoginModalOpen}
  onClose={() => setIsLoginModalOpen(false)}
/>
```

#### After

```typescript
// Header.tsx
const { openLoginModal } = useGlobalModal()

// App.tsx - 최상위에서 한 번만 렌더링
<AuthModalProvider />
```

### Step 2: Dialog → Modal 전환 (Day 2)

#### Before (Radix Dialog)

```typescript
<Dialog open={open} onOpenChange={setOpen}>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Title</DialogTitle>
    </DialogHeader>
    <p>Content</p>
  </DialogContent>
</Dialog>
```

#### After (통합 Modal)

```typescript
<Modal open={open} onClose={() => setOpen(false)}>
  <Modal.Header>Title</Modal.Header>
  <Modal.Body>Content</Modal.Body>
</Modal>
```

### Step 3: 커스텀 모달 마이그레이션 (Day 3-4)

#### 마이그레이션 체크리스트

- [ ] `/app/media-detail/[id]/add-campaign-modal.tsx`
- [ ] `/app/media-detail/[id]/create-campaign-modal.tsx`
- [ ] `/app/media-detail/[id]/campaign-success-modal.tsx`
- [ ] `/app/profile/page.tsx` (Dialog 컴포넌트들)
- [ ] `/app/(admin)/admin/campaigns/[id]/page.tsx`
- [ ] `/app/campaign/local/step-3/page.tsx`
- [ ] `/app/campaign/enterprise/step-4/page.tsx`

### 테스트 계획

#### 단위 테스트

```typescript
// modal.test.tsx
describe('Modal', () => {
  it('should open and close correctly', () => {})
  it('should handle ESC key', () => {})
  it('should handle overlay click', () => {})
  it('should lock body scroll when open', () => {})
})
```

#### 통합 테스트

```typescript
// auth-modal.test.tsx
describe('Auth Modal Integration', () => {
  it('should switch between login and signup', () => {})
  it('should be accessible globally', () => {})
  it('should handle authentication flow', () => {})
})
```

## API 레퍼런스

### 기본 사용법

#### 1. 로컬 모달

```typescript
const MyComponent = () => {
  const modal = useModal()

  return (
    <>
      <button onClick={modal.open}>Open Modal</button>
      <Modal open={modal.isOpen} onClose={modal.close}>
        <Modal.Header>Title</Modal.Header>
        <Modal.Body>Content</Modal.Body>
        <Modal.Footer>
          <Button onClick={modal.close}>Close</Button>
        </Modal.Footer>
      </Modal>
    </>
  )
}
```

#### 2. 전역 모달

```typescript
const MyComponent = () => {
  const { openLoginModal, confirm } = useGlobalModal()

  const handleDelete = async () => {
    const confirmed = await confirm({
      title: '삭제 확인',
      message: '정말 삭제하시겠습니까?',
      variant: 'danger'
    })

    if (confirmed) {
      // 삭제 로직
    }
  }

  return (
    <button onClick={openLoginModal}>Login</button>
  )
}
```

#### 3. 동적 모달

```typescript
const { openModal } = useModalStore()

openModal('custom-modal', {
  component: CustomModalContent,
  props: { data: someData },
  options: {
    size: 'lg',
    closeOnOverlayClick: false
  }
})
```

### Modal Props

| Prop                  | Type                                     | Default    | Description           |
| --------------------- | ---------------------------------------- | ---------- | --------------------- |
| `open`                | `boolean`                                | required   | 모달 열림 상태        |
| `onClose`             | `() => void`                             | required   | 모달 닫기 핸들러      |
| `size`                | `'sm' \| 'md' \| 'lg' \| 'xl' \| 'full'` | `'md'`     | 모달 크기             |
| `position`            | `'center' \| 'top' \| 'bottom'`          | `'center'` | 모달 위치             |
| `closeOnOverlayClick` | `boolean`                                | `true`     | 오버레이 클릭 시 닫기 |
| `closeOnEsc`          | `boolean`                                | `true`     | ESC 키 시 닫기        |
| `lockScroll`          | `boolean`                                | `true`     | 스크롤 잠금           |
| `className`           | `string`                                 | -          | 추가 CSS 클래스       |

### Modal Variants

#### ConfirmModal

```typescript
interface ConfirmModalProps {
  open: boolean
  onClose: () => void
  title: string
  message: string | ReactNode
  confirmText?: string
  cancelText?: string
  onConfirm: () => void | Promise<void>
  variant?: 'info' | 'warning' | 'danger'
}
```

#### AlertModal

```typescript
interface AlertModalProps {
  open: boolean
  onClose: () => void
  title: string
  message: string | ReactNode
  type?: 'info' | 'success' | 'warning' | 'error'
}
```

#### FormModal

```typescript
interface FormModalProps<T> {
  open: boolean
  onClose: () => void
  title: string
  onSubmit: (data: T) => void | Promise<void>
  children: ReactNode
  submitText?: string
  cancelText?: string
}
```

## 예상 효과

### 정량적 효과

| 지표              | 현재     | 목표     | 개선율 |
| ----------------- | -------- | -------- | ------ |
| 모달 관련 코드량  | ~2000 줄 | ~600 줄  | -70%   |
| 중복 코드         | 8개 파일 | 0개 파일 | -100%  |
| 새 모달 구현 시간 | ~2시간   | ~30분    | -75%   |
| 타입 안전성       | 부분적   | 완전     | 100%   |
| 테스트 커버리지   | ~30%     | >80%     | +167%  |

### 정성적 효과

#### 개발자 경험

- ✅ 일관된 API로 학습 비용 감소
- ✅ 타입 자동완성으로 개발 속도 향상
- ✅ 전역 모달로 상태 관리 단순화
- ✅ 재사용 가능한 모달 템플릿

#### 사용자 경험

- ✅ 일관된 모달 동작과 애니메이션
- ✅ 개선된 접근성 (키보드 네비게이션, 스크린 리더)
- ✅ 부드러운 트랜지션과 반응성
- ✅ 모바일 최적화된 레이아웃

#### 유지보수성

- ✅ 단일 소스로 버그 수정 용이
- ✅ 스타일 일관성 자동 보장
- ✅ 높은 테스트 커버리지
- ✅ 명확한 문서화와 예제

## 참고 자료

### 관련 문서

- [Radix UI Dialog Documentation](https://www.radix-ui.com/docs/primitives/components/dialog)
- [Zustand State Management](https://github.com/pmndrs/zustand)
- [Framer Motion Animation](https://www.framer.com/motion/)

### 내부 문서

- [컴포넌트 개발 가이드](../component-development-guide.md)
- [상태 관리 패턴](../state-management-patterns.md)
- [접근성 가이드라인](../accessibility-guidelines.md)

## 업데이트 이력

| 날짜       | 버전  | 작성자       | 설명           |
| ---------- | ----- | ------------ | -------------- |
| 2025-09-26 | 1.0.0 | AI Assistant | 초기 계획 수립 |
