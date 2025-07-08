## FEATURE:

클라이언트 상태 관리 시스템 - Context API 또는 Zustand를 활용한 전역 상태 관리 구현

## EXAMPLES:

### 1. Zustand 스토어 구현
```typescript
// lib/stores/auth-store.ts
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface AuthState {
  user: MockUser | null
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  updateProfile: (data: Partial<MockUser>) => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      
      login: async (email, password) => {
        // Mock 로그인 - 실제로는 localStorage의 mock 데이터 확인
        const mockUser = {
          id: 'user1',
          email,
          name: '홍길동',
          businessName: '(주)테스트',
          role: 'user' as const
        }
        
        set({ user: mockUser, isAuthenticated: true })
      },
      
      logout: () => {
        set({ user: null, isAuthenticated: false })
      },
      
      updateProfile: (data) => {
        set((state) => ({
          user: state.user ? { ...state.user, ...data } : null
        }))
      }
    }),
    {
      name: 'auth-storage',
    }
  )
)
```

### 2. 캠페인 생성 위자드 상태 관리
```typescript
// lib/stores/campaign-wizard-store.ts
interface CampaignWizardState {
  // 상태
  currentStep: number
  campaignType: 'RANGE_BASED' | 'LOCATION_BASED' | null
  formData: {
    // 공통
    name?: string
    budget?: number
    startDate?: string
    endDate?: string
    
    // 범위 기반
    targetRegions?: string[]
    
    // 장소 기반
    businessAddress?: string
    radius?: number
  }
  selectedMedia: string[]
  
  // 액션
  setStep: (step: number) => void
  setCampaignType: (type: 'RANGE_BASED' | 'LOCATION_BASED') => void
  updateFormData: (data: Partial<CampaignWizardState['formData']>) => void
  toggleMediaSelection: (mediaId: string) => void
  reset: () => void
}

export const useCampaignWizardStore = create<CampaignWizardState>((set) => ({
  currentStep: 0,
  campaignType: null,
  formData: {},
  selectedMedia: [],
  
  setStep: (step) => set({ currentStep: step }),
  
  setCampaignType: (type) => set({ campaignType: type }),
  
  updateFormData: (data) => set((state) => ({
    formData: { ...state.formData, ...data }
  })),
  
  toggleMediaSelection: (mediaId) => set((state) => ({
    selectedMedia: state.selectedMedia.includes(mediaId)
      ? state.selectedMedia.filter(id => id !== mediaId)
      : [...state.selectedMedia, mediaId]
  })),
  
  reset: () => set({
    currentStep: 0,
    campaignType: null,
    formData: {},
    selectedMedia: []
  })
}))
```

### 3. UI 상태 스토어
```typescript
// lib/stores/ui-store.ts
interface UIState {
  // 사이드바
  sidebarOpen: boolean
  toggleSidebar: () => void
  
  // 모달
  modals: Record<string, boolean>
  openModal: (modalId: string) => void
  closeModal: (modalId: string) => void
  
  // 토스트
  toasts: Toast[]
  addToast: (toast: Omit<Toast, 'id'>) => void
  removeToast: (id: string) => void
}

export const useUIStore = create<UIState>((set) => ({
  sidebarOpen: true,
  modals: {},
  toasts: [],
  
  toggleSidebar: () => {
    set((state) => ({ sidebarOpen: !state.sidebarOpen }))
  },
  
  openModal: (modalId) => {
    set((state) => ({
      modals: { ...state.modals, [modalId]: true }
    }))
  },
  
  closeModal: (modalId) => {
    set((state) => ({
      modals: { ...state.modals, [modalId]: false }
    }))
  },
  
  addToast: (toast) => {
    const id = `toast-${Date.now()}`
    set((state) => ({
      toasts: [...state.toasts, { ...toast, id }]
    }))
    
    // 자동 제거
    setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id)
      }))
    }, toast.duration || 3000)
  },
  
  removeToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id)
    }))
  }
}))
```

### 4. 필터 및 검색 상태 관리
```typescript
// lib/stores/media-filter-store.ts
interface MediaFilterState {
  filters: {
    category?: string
    location?: string
    priceRange?: [number, number]
    searchKeyword?: string
  }
  sortBy: 'price' | 'rating' | 'newest'
  viewMode: 'grid' | 'list' | 'map'
  
  // 액션
  updateFilter: (key: keyof MediaFilterState['filters'], value: any) => void
  resetFilters: () => void
  setSortBy: (sort: MediaFilterState['sortBy']) => void
  setViewMode: (mode: MediaFilterState['viewMode']) => void
}

export const useMediaFilterStore = create<MediaFilterState>((set) => ({
  filters: {},
  sortBy: 'newest',
  viewMode: 'grid',
  
  updateFilter: (key, value) => set((state) => ({
    filters: { ...state.filters, [key]: value }
  })),
  
  resetFilters: () => set({ filters: {} }),
  
  setSortBy: (sort) => set({ sortBy: sort }),
  
  setViewMode: (mode) => set({ viewMode: mode })
}))
```

### 5. 컴포넌트에서 사용 예시
```tsx
// components/layout/sidebar.tsx
export function Sidebar() {
  const { sidebarOpen, toggleSidebar } = useUIStore()
  const { user, logout } = useAuthStore()
  
  return (
    <aside className={cn(
      "transition-all duration-300",
      sidebarOpen ? "w-64" : "w-16"
    )}>
      {/* 사이드바 내용 */}
      
      <button onClick={toggleSidebar}>
        {sidebarOpen ? <ChevronLeft /> : <ChevronRight />}
      </button>
      
      {user && (
        <div className="p-4">
          <p>{user.name}</p>
          <button onClick={logout}>로그아웃</button>
        </div>
      )}
    </aside>
  )
}

// app/campaign/create/page.tsx
export function CampaignCreatePage() {
  const { currentStep, formData, updateFormData } = useCampaignWizardStore()
  
  return (
    <CampaignWizard
      step={currentStep}
      data={formData}
      onUpdate={updateFormData}
    />
  )
}
```

## DOCUMENTATION:

### 필수 참조 문서:
- **Zustand**: https://docs.pmnd.rs/zustand/getting-started/introduction
- **React Context**: https://react.dev/reference/react/createContext

### 필요한 패키지:
```bash
npm install zustand immer
```

## OTHER CONSIDERATIONS:

### 스토어 구조:
```
lib/stores/
├── auth-store.ts           # 인증 관련
├── campaign-wizard-store.ts # 캠페인 생성 위자드
├── ui-store.ts             # UI 상태
├── media-filter-store.ts   # 매체 필터/검색
└── index.ts               # 스토어 export
```

### 구현 필요 사항:

1. **스토어 초기화**
   - 각 스토어 파일 생성
   - 타입 정의
   - 초기 상태 설정

2. **미들웨어 설정**
   - persist (로컬 스토리지 연동)
   - devtools (개발 도구)
   - immer (불변성 관리)

3. **커스텀 훅**
   - 파생 상태 계산
   - 액션 조합
   - 선택적 구독

### 성능 최적화:
- 선택적 구독으로 불필요한 렌더링 방지
- 큰 상태는 별도 스토어로 분리
- 메모이제이션 활용

### 테스트 전략:
- 스토어 액션 단위 테스트
- 상태 변경 시나리오 테스트
- 미들웨어 동작 확인