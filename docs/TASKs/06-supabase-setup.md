## FEATURE:

Supabase 프로젝트 초기 설정 - Next.js 15와 Supabase 연동을 위한 기본 설정

## EXAMPLES:

### 1. 환경 변수 설정
```bash
# .env.local
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### 2. Supabase 클라이언트 설정
```typescript
// lib/supabase/client.ts
import { createBrowserClient } from '@supabase/ssr'
import { Database } from '@/types/supabase'

export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
```

### 3. 서버 클라이언트 설정 (Next.js 15 대응)
```typescript
// lib/supabase/server.ts
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function createClient() {
  const cookieStore = await cookies() // Next.js 15에서는 await 필수
  
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          )
        }
      }
    }
  )
}
```

### 4. 타입 생성
```bash
# Supabase CLI 설치
npm install -g supabase

# 로그인
supabase login

# 타입 생성
supabase gen types typescript --project-id xxxxxxxxxxxx > types/supabase.ts
```

## DOCUMENTATION:

### 필수 참조 문서:
- **Supabase 시작하기**: https://supabase.com/docs/guides/getting-started
- **Next.js와 Supabase**: https://supabase.com/docs/guides/auth/server-side/nextjs
- **SSR 클라이언트**: https://supabase.com/docs/guides/auth/server-side/creating-a-client

### 필요한 패키지:
```bash
npm install @supabase/supabase-js @supabase/ssr
```

## OTHER CONSIDERATIONS:

### Supabase 프로젝트 설정:
1. **프로젝트 생성**
   - supabase.com에서 새 프로젝트 생성
   - 강력한 데이터베이스 비밀번호 설정
   - 한국과 가까운 지역 선택 (싱가포르/일본)

2. **API 키 확인**
   - Settings > API에서 URL과 anon key 복사
   - Service role key는 별도 보관

3. **프로젝트 설정**
   - Authentication > URL Configuration
   - Site URL: http://localhost:3000 (개발)
   - Redirect URLs 추가

### Next.js 15 호환성:
- cookies(), headers() 함수가 비동기로 변경
- 서버 컴포넌트에서 await 필수
- @supabase/ssr 패키지 사용 권장

### 보안 고려사항:
- SUPABASE_SERVICE_ROLE_KEY는 서버에서만 사용
- .env.local을 .gitignore에 추가
- RLS(Row Level Security)로 데이터 보호

### 초기 연결 테스트:
```typescript
// app/test/page.tsx
import { createClient } from '@/lib/supabase/server'

export default async function TestPage() {
  const supabase = await createClient()
  
  // 연결 테스트
  const { data, error } = await supabase
    .from('test')
    .select('*')
    .limit(1)
  
  return (
    <div>
      <h1>Supabase 연결 테스트</h1>
      {error ? (
        <p>연결 실패: {error.message}</p>
      ) : (
        <p>연결 성공!</p>
      )}
    </div>
  )
}
```