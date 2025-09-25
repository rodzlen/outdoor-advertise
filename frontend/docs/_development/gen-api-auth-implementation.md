# 🔐 인증 시스템 구현 가이드

## 📅 작성일: 2024-09-25
## 🎯 목적: 생성된 API를 활용한 인증 시스템 상세 구현 가이드

---

## 1. 🏗️ 인증 아키텍처 설계

### 1.1 인증 플로우
```mermaid
graph LR
    A[로그인 페이지] --> B[API 호출]
    B --> C{인증 성공?}
    C -->|Yes| D[토큰 저장]
    C -->|No| E[에러 표시]
    D --> F[프로필 조회]
    F --> G[홈 리다이렉트]
    E --> A
```

### 1.2 토큰 관리 전략
- **Access Token**: localStorage 저장 (개발 단계)
- **Refresh Token**: httpOnly 쿠키 (프로덕션)
- **만료 처리**: 401 응답 시 자동 로그아웃
- **갱신 전략**: 추후 구현 예정

---

## 2. 📁 파일 구조

```
frontend/src/
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   │   └── page.tsx          # 로그인 페이지
│   │   ├── signup/
│   │   │   ├── page.tsx          # 회원가입 메인
│   │   │   └── _components/
│   │   │       ├── signup-form.tsx
│   │   │       └── terms-step.tsx
│   │   └── layout.tsx            # 인증 페이지 레이아웃
│   ├── profile/
│   │   ├── page.tsx              # 프로필 조회
│   │   ├── edit/page.tsx         # 프로필 수정
│   │   └── password/page.tsx     # 비밀번호 변경
├── components/
│   ├── auth/
│   │   ├── protected-route.tsx   # 인증 보호 래퍼
│   │   ├── auth-guard.tsx        # 권한 체크 컴포넌트
│   │   └── login-form.tsx        # 로그인 폼 컴포넌트
├── stores/
│   └── auth-store.ts             # Zustand 인증 상태 관리
├── hooks/
│   ├── use-auth.ts               # 인증 관련 커스텀 훅
│   └── use-user.ts               # 사용자 정보 훅
└── lib/
    └── auth/
        ├── token.ts              # 토큰 관리 유틸리티
        ├── constants.ts          # 인증 관련 상수
        └── validators.ts         # 유효성 검사 스키마
```

---

## 3. 🔧 핵심 구현

### 3.1 Axios 인스턴스 설정

```typescript
// /src/configs/axios/instance.ts
import axios from 'axios'
import { getAccessToken, removeTokens } from '@/lib/auth/token'

const instance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request Interceptor
instance.interceptors.request.use(
  (config) => {
    const token = getAccessToken()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response Interceptor
instance.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      removeTokens()
      // 로그인 페이지로 리다이렉트
      if (typeof window !== 'undefined') {
        window.location.href = '/login?expired=true'
      }
    }
    return Promise.reject(error)
  }
)

export default instance
```

### 3.2 Zustand 인증 스토어

```typescript
// /src/stores/auth-store.ts
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { UserProfileType } from '@/generated/swagger/@types/data-contracts'
import { user사용자Api } from '@/generated/swagger/User사용자/User사용자.query'
import { setAccessToken, removeTokens } from '@/lib/auth/token'

interface AuthStore {
  // State
  user: UserProfileType | null
  isAuthenticated: boolean
  isLoading: boolean

  // Actions
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  fetchProfile: () => Promise<void>
  updateProfile: (data: Partial<UserProfileType>) => Promise<void>
  setUser: (user: UserProfileType | null) => void
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      // Initial State
      user: null,
      isAuthenticated: false,
      isLoading: false,

      // Login Action
      login: async (email: string, password: string) => {
        set({ isLoading: true })
        try {
          const response = await user사용자Api.v1UsersAuthLoginCreate({
            data: { email, password }
          })

          // 토큰 저장 (서버 응답 구조에 따라 조정)
          const { access_token, refresh_token } = response.data
          setAccessToken(access_token)

          // 프로필 조회
          await get().fetchProfile()

          set({ isAuthenticated: true })
        } catch (error) {
          removeTokens()
          throw error
        } finally {
          set({ isLoading: false })
        }
      },

      // Logout Action
      logout: () => {
        removeTokens()
        set({ user: null, isAuthenticated: false })
        window.location.href = '/login'
      },

      // Fetch Profile
      fetchProfile: async () => {
        try {
          const response = await user사용자Api.v1UsersMeRetrieve()
          set({ user: response.data, isAuthenticated: true })
        } catch (error) {
          get().logout()
          throw error
        }
      },

      // Update Profile
      updateProfile: async (data) => {
        const response = await user사용자Api.v1UsersMeUpdatePartialUpdate({
          data
        })
        set({ user: response.data })
      },

      // Set User
      setUser: (user) => {
        set({ user, isAuthenticated: !!user })
      }
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated
      })
    }
  )
)
```

### 3.3 토큰 관리 유틸리티

```typescript
// /src/lib/auth/token.ts
const TOKEN_KEY = 'access_token'
const REFRESH_TOKEN_KEY = 'refresh_token'

export const getAccessToken = (): string | null => {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(TOKEN_KEY)
}

export const setAccessToken = (token: string): void => {
  if (typeof window === 'undefined') return
  localStorage.setItem(TOKEN_KEY, token)
}

export const removeTokens = (): void => {
  if (typeof window === 'undefined') return
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
}

export const isTokenExpired = (token: string): boolean => {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]))
    return payload.exp * 1000 < Date.now()
  } catch {
    return true
  }
}
```

### 3.4 Protected Route 컴포넌트

```typescript
// /src/components/auth/protected-route.tsx
'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/stores/auth-store'
import type { RoleEnumType } from '@/generated/swagger/@types/data-contracts'

interface ProtectedRouteProps {
  children: React.ReactNode
  requiredRole?: RoleEnumType
  fallbackUrl?: string
}

export function ProtectedRoute({
  children,
  requiredRole,
  fallbackUrl = '/login'
}: ProtectedRouteProps) {
  const router = useRouter()
  const { isAuthenticated, user, fetchProfile } = useAuthStore()

  useEffect(() => {
    const checkAuth = async () => {
      // 인증되지 않은 경우
      if (!isAuthenticated) {
        router.push(`${fallbackUrl}?redirect=${window.location.pathname}`)
        return
      }

      // 사용자 정보가 없는 경우 프로필 조회
      if (!user) {
        try {
          await fetchProfile()
        } catch {
          router.push(fallbackUrl)
          return
        }
      }

      // 역할 체크 (AdminUserType에만 role 필드 존재)
      // 필요시 별도 API 호출로 역할 확인
    }

    checkAuth()
  }, [isAuthenticated, user, requiredRole, router, fallbackUrl, fetchProfile])

  if (!isAuthenticated) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600" />
      </div>
    )
  }

  return <>{children}</>
}
```

### 3.5 로그인 페이지 구현

```typescript
// /src/app/(auth)/login/page.tsx
'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useAuthStore } from '@/stores/auth-store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Alert, AlertDescription } from '@/components/ui/alert'

const loginSchema = z.object({
  email: z.string().email('올바른 이메일 형식이 아닙니다'),
  password: z.string().min(1, '비밀번호를 입력해주세요')
})

type LoginFormData = z.infer<typeof loginSchema>

export default function LoginPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { login } = useAuthStore()
  const [error, setError] = useState<string | null>(null)

  const redirect = searchParams.get('redirect') || '/'
  const expired = searchParams.get('expired') === 'true'

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema)
  })

  const onSubmit = async (data: LoginFormData) => {
    try {
      setError(null)
      await login(data.email, data.password)
      router.push(redirect)
    } catch (err: any) {
      if (err.response?.status === 401) {
        setError('이메일 또는 비밀번호가 올바르지 않습니다')
      } else {
        setError('로그인 중 오류가 발생했습니다. 다시 시도해주세요')
      }
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight">로그인</h2>
          <p className="mt-2 text-sm text-gray-600">
            계정이 없으신가요?{' '}
            <a href="/signup" className="font-medium text-purple-600 hover:text-purple-500">
              회원가입
            </a>
          </p>
        </div>

        {expired && (
          <Alert variant="warning">
            <AlertDescription>
              세션이 만료되었습니다. 다시 로그인해주세요.
            </AlertDescription>
          </Alert>
        )}

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <form className="mt-8 space-y-6" onSubmit={handleSubmit(onSubmit)}>
          <div className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                이메일
              </label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                {...register('email')}
                className="mt-1"
              />
              {errors.email && (
                <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                비밀번호
              </label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                {...register('password')}
                className="mt-1"
              />
              {errors.password && (
                <p className="mt-1 text-sm text-red-600">{errors.password.message}</p>
              )}
            </div>
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={isSubmitting}
          >
            {isSubmitting ? '로그인 중...' : '로그인'}
          </Button>
        </form>
      </div>
    </div>
  )
}
```

### 3.6 회원가입 유효성 검사 스키마

```typescript
// /src/lib/auth/validators.ts
import { z } from 'zod'

export const signupSchema = z.object({
  email: z
    .string()
    .email('올바른 이메일 형식이 아닙니다')
    .max(254, '이메일은 254자를 초과할 수 없습니다'),

  password: z
    .string()
    .min(8, '비밀번호는 최소 8자 이상이어야 합니다')
    .regex(/[A-Z]/, '대문자를 최소 1개 포함해야 합니다')
    .regex(/[a-z]/, '소문자를 최소 1개 포함해야 합니다')
    .regex(/[0-9]/, '숫자를 최소 1개 포함해야 합니다')
    .regex(/[^A-Za-z0-9]/, '특수문자를 최소 1개 포함해야 합니다'),

  password_confirm: z.string(),

  company_name: z
    .string()
    .min(1, '회사명을 입력해주세요')
    .max(255, '회사명은 255자를 초과할 수 없습니다'),

  name: z
    .string()
    .min(1, '이름을 입력해주세요')
    .max(255, '이름은 255자를 초과할 수 없습니다'),

  phone: z
    .string()
    .regex(/^01[0-9]-?[0-9]{3,4}-?[0-9]{4}$/, '올바른 휴대폰 번호 형식이 아닙니다')
    .max(20, '전화번호는 20자를 초과할 수 없습니다'),

  terms_agreed: z.object({
    tos: z.boolean().refine(val => val === true, '이용약관에 동의해주세요'),
    privacy: z.boolean().refine(val => val === true, '개인정보처리방침에 동의해주세요'),
    marketing: z.boolean().optional()
  })
}).refine(data => data.password === data.password_confirm, {
  message: '비밀번호가 일치하지 않습니다',
  path: ['password_confirm']
})

export type SignupFormData = z.infer<typeof signupSchema>

// 프로필 수정 스키마
export const profileUpdateSchema = z.object({
  company_name: z
    .string()
    .min(1, '회사명을 입력해주세요')
    .max(255, '회사명은 255자를 초과할 수 없습니다')
    .optional(),

  name: z
    .string()
    .min(1, '이름을 입력해주세요')
    .max(255, '이름은 255자를 초과할 수 없습니다')
    .optional(),

  phone: z
    .string()
    .regex(/^01[0-9]-?[0-9]{3,4}-?[0-9]{4}$/, '올바른 휴대폰 번호 형식이 아닙니다')
    .max(20, '전화번호는 20자를 초과할 수 없습니다')
    .optional()
})

// 비밀번호 변경 스키마
export const passwordChangeSchema = z.object({
  current_password: z.string().min(1, '현재 비밀번호를 입력해주세요'),
  new_password: z
    .string()
    .min(8, '비밀번호는 최소 8자 이상이어야 합니다')
    .regex(/[A-Z]/, '대문자를 최소 1개 포함해야 합니다')
    .regex(/[a-z]/, '소문자를 최소 1개 포함해야 합니다')
    .regex(/[0-9]/, '숫자를 최소 1개 포함해야 합니다')
    .regex(/[^A-Za-z0-9]/, '특수문자를 최소 1개 포함해야 합니다'),
  new_password_confirm: z.string()
}).refine(data => data.new_password === data.new_password_confirm, {
  message: '새 비밀번호가 일치하지 않습니다',
  path: ['new_password_confirm']
})
```

---

## 4. 🎯 구현 체크리스트

### Phase 1: 기본 인증
- [ ] Axios 인스턴스 설정
- [ ] 토큰 관리 유틸리티 구현
- [ ] Zustand 인증 스토어 구현
- [ ] 로그인 페이지 UI
- [ ] 로그인 API 연동
- [ ] Protected Route 구현

### Phase 2: 회원가입
- [ ] 회원가입 페이지 UI
- [ ] 단계별 폼 구현
- [ ] 약관 동의 컴포넌트
- [ ] 유효성 검사 구현
- [ ] 회원가입 API 연동
- [ ] 가입 완료 페이지

### Phase 3: 프로필 관리
- [ ] 프로필 조회 페이지
- [ ] 프로필 수정 페이지
- [ ] 비밀번호 변경 페이지
- [ ] 회원탈퇴 플로우
- [ ] API 연동

### Phase 4: 개선사항
- [ ] 토큰 자동 갱신
- [ ] Remember Me 기능
- [ ] 소셜 로그인 준비
- [ ] 2단계 인증 준비
- [ ] 비밀번호 찾기

---

## 5. 🧪 테스트 시나리오

### 로그인 테스트
1. 올바른 자격증명으로 로그인
2. 잘못된 자격증명으로 로그인 시도
3. 토큰 만료 시 자동 로그아웃
4. Protected route 접근 시 리다이렉트

### 회원가입 테스트
1. 정상적인 회원가입 플로우
2. 중복 이메일 체크
3. 비밀번호 유효성 검사
4. 약관 동의 필수 체크

### 프로필 관리 테스트
1. 프로필 조회
2. 프로필 정보 수정
3. 비밀번호 변경
4. 회원탈퇴 확인

---

## 6. 🔒 보안 고려사항

### 토큰 보안
- XSS 공격 방지: innerHTML 사용 금지, 사용자 입력 sanitization
- CSRF 방지: SameSite 쿠키 속성 사용
- 토큰 탈취 방지: HTTPS 필수, secure 플래그 사용

### 비밀번호 보안
- 클라이언트에서 비밀번호 해싱 금지
- 비밀번호 복잡도 규칙 적용
- 비밀번호 변경 시 기존 비밀번호 확인

### API 보안
- Rate limiting 구현
- Brute force 공격 방지
- 민감한 정보 로깅 금지