## FEATURE:

인증 시스템 통합 - Supabase Auth를 활용한 OAuth 로그인, 세션 관리, 보호된 라우트 구현

## EXAMPLES:

### 1. OAuth 프로바이더 설정 예시
```tsx
// app/auth/login/page.tsx
'use client'
import { createClient } from '@/lib/supabase/client'

export default function LoginPage() {
  const supabase = createClient()
  
  const signInWithGoogle = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/api/auth/callback`
      }
    })
    
    if (error) {
      toast.error('로그인 중 오류가 발생했습니다')
    }
  }
  
  const signInWithNaver = async () => {
    // Supabase 대시보드에서 커스텀 OAuth 설정 필요
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'naver' as any,
      options: {
        redirectTo: `${window.location.origin}/api/auth/callback`
      }
    })
  }
  
  return (
    <div className="flex flex-col gap-4">
      <Button onClick={signInWithGoogle} variant="outline">
        <GoogleIcon className="mr-2" />
        구글로 로그인
      </Button>
      
      <Button onClick={signInWithNaver} variant="outline">
        <NaverIcon className="mr-2" />
        네이버로 로그인
      </Button>
    </div>
  )
}
```

### 2. 인증 콜백 처리 예시
```typescript
// app/api/auth/callback/route.ts
import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const origin = requestUrl.origin
  
  if (code) {
    const supabase = await createClient()
    await supabase.auth.exchangeCodeForSession(code)
  }
  
  // 로그인 후 원래 가려던 페이지로 리다이렉트
  const redirectTo = requestUrl.searchParams.get('redirectTo') ?? '/'
  return NextResponse.redirect(`${origin}${redirectTo}`)
}
```

### 3. 미들웨어로 라우트 보호 예시
```typescript
// middleware.ts
import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => 
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({
            request
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        }
      }
    }
  )

  const { data: { user } } = await supabase.auth.getUser()

  // 보호된 라우트 체크
  const protectedRoutes = ['/campaign', '/profile', '/admin']
  const isProtectedRoute = protectedRoutes.some(route => 
    request.nextUrl.pathname.startsWith(route)
  )
  
  if (isProtectedRoute && !user) {
    const redirectUrl = request.nextUrl.clone()
    redirectUrl.pathname = '/auth/login'
    redirectUrl.searchParams.set('redirectTo', request.nextUrl.pathname)
    return NextResponse.redirect(redirectUrl)
  }
  
  // 관리자 라우트 체크
  if (request.nextUrl.pathname.startsWith('/admin')) {
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('role')
      .eq('id', user?.id)
      .single()
    
    if (profile?.role !== 'admin') {
      return NextResponse.redirect(new URL('/unauthorized', request.url))
    }
  }
  
  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ]
}
```

### 4. 인증 컨텍스트 예시
```tsx
// components/auth-provider.tsx
'use client'
import { createContext, useContext, useEffect, useState } from 'react'
import { User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'

interface AuthContextType {
  user: User | null
  loading: boolean
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  signOut: async () => {}
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()
  
  useEffect(() => {
    // 초기 세션 확인
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      setLoading(false)
    })
    
    // 인증 상태 변경 구독
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null)
        
        // 로그아웃 시 홈으로 리다이렉트
        if (event === 'SIGNED_OUT') {
          window.location.href = '/'
        }
      }
    )
    
    return () => subscription.unsubscribe()
  }, [])
  
  const signOut = async () => {
    await supabase.auth.signOut()
  }
  
  return (
    <AuthContext.Provider value={{ user, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
```

## DOCUMENTATION:

### 필수 참조 문서:
- **Supabase Auth**: https://supabase.com/docs/guides/auth
- **OAuth 설정**: https://supabase.com/docs/guides/auth/social-login
- **Next.js 미들웨어**: https://nextjs.org/docs/app/building-your-application/routing/middleware

### 프로젝트 문서:
- `CLAUDE.md`: 인증 보안 가이드라인
- `docs/PRD.md`: 인증 요구사항

## OTHER CONSIDERATIONS:

### Supabase 대시보드 설정:
1. **Authentication > Providers**:
   - Google OAuth 활성화
   - 네이버 OAuth (커스텀 설정)
   - 리다이렉트 URL 등록

2. **Email Templates**:
   ```
   Confirm signup:
   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email
   ```

3. **URL Configuration**:
   - Site URL: https://your-domain.com
   - Redirect URLs: 
     - https://your-domain.com/api/auth/callback
     - http://localhost:3000/api/auth/callback

### 보안 고려사항:
- PKCE 플로우 자동 적용
- 세션 쿠키 httpOnly, secure 설정
- CSRF 보호
- 리다이렉트 URL 화이트리스트

### 사용자 프로필 동기화:
```typescript
// 회원가입 후 프로필 생성
const { data: authListener } = supabase.auth.onAuthStateChange(
  async (event, session) => {
    if (event === 'SIGNED_IN' && session?.user) {
      // 프로필 존재 확인
      const { data: profile } = await supabase
        .from('user_profiles')
        .select()
        .eq('id', session.user.id)
        .single()
      
      // 프로필 없으면 생성
      if (!profile) {
        await supabase.from('user_profiles').insert({
          id: session.user.id,
          email: session.user.email,
          name: session.user.user_metadata.name
        })
      }
    }
  }
)
```

### 에러 처리:
- 로그인 실패 메시지
- 세션 만료 처리
- 네트워크 오류 대응
- 권한 없음 페이지