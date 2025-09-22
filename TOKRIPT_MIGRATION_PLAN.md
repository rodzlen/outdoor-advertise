# 📋 Tokript2 CLI 마이그레이션 계획

## 🎯 목표
next-app-init 프로젝트의 핵심 CLI 도구들을 outsourcing-helloooh 프로젝트에 적용하여 개발 생산성을 향상시킨다.

## 📍 현재 상황
- **프론트엔드**: Next.js Route Handler + Mock DB로 임시 API 구현 중
- **백엔드**: 개발 진행 중, OpenAPI 스펙 제공 예정
- **전환 계획**: API 개발 완료 후 Mock에서 실제 API로 즉시 전환

## 📅 타임라인
- **Phase 1 (즉시)**: React Query 인프라 구축
- **Phase 2 (백엔드 준비 후)**: API 자동 생성 도구 적용
- **Phase 3 (선택적)**: 추가 CLI 도구 적용

---

## Phase 1: React Query 인프라 구축 (즉시 진행 가능)

### 1.1 패키지 설치
```bash
cd frontend
pnpm add @tanstack/react-query @tanstack/react-query-devtools
pnpm add -D @toktokhan-dev/cli @toktokhan-dev/cli-plugin-gen-api-react-query

# 추가 유틸리티 (선택사항)
pnpm add @tanstack/react-query-persist-client  # 캐시 영속화
pnpm add @tanstack/eslint-plugin-query  # ESLint 플러그인
```

### 1.2 디렉토리 구조 생성
```
frontend/
├── src/
│   ├── generated/            # 자동 생성 코드 저장소
│   │   └── apis/             # API 관련 코드
│   ├── lib/
│   │   └── api/
│   │       ├── client.ts     # API 클라이언트
│   │       └── interceptors.ts # 인터셉터 설정
│   ├── providers/
│   │   └── query-provider.tsx # React Query Provider
│   └── configs/
│       └── react-query/
│           └── options.ts    # Query 옵션 설정
```

### 1.3 React Query Provider 설정

#### `src/providers/query-provider.tsx`
```typescript
'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { PropsWithChildren, useState } from 'react'

export function QueryProvider({ children }: PropsWithChildren) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000, // 1분
            gcTime: 5 * 60 * 1000, // 5분
            retry: 1,
            refetchOnWindowFocus: false,
          },
          mutations: {
            retry: 0,
          },
        },
      })
  )

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  )
}
```

### 1.4 API 클라이언트 설정

#### `src/lib/api/client.ts`
```typescript
import { interceptors } from './interceptors'

class ApiClient {
  private baseUrl: string
  private headers: HeadersInit

  constructor(baseUrl: string = process.env.NEXT_PUBLIC_API_URL || '') {
    this.baseUrl = baseUrl
    this.headers = {
      'Content-Type': 'application/json',
    }
  }

  private async handleResponse<T>(response: Response): Promise<T> {
    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      throw new Error(error.message || `HTTP Error: ${response.status}`)
    }
    return response.json()
  }

  async request<T>(
    url: string,
    config?: RequestInit
  ): Promise<T> {
    const finalConfig = interceptors.request({
      ...config,
      headers: {
        ...this.headers,
        ...config?.headers,
      },
    })

    const response = await fetch(
      `${this.baseUrl}${url}`,
      finalConfig
    )

    return interceptors.response(
      await this.handleResponse<T>(response)
    )
  }

  // Convenience methods
  get<T>(url: string, config?: RequestInit) {
    return this.request<T>(url, { ...config, method: 'GET' })
  }

  post<T>(url: string, data?: any, config?: RequestInit) {
    return this.request<T>(url, {
      ...config,
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  put<T>(url: string, data?: any, config?: RequestInit) {
    return this.request<T>(url, {
      ...config,
      method: 'PUT',
      body: JSON.stringify(data),
    })
  }

  delete<T>(url: string, config?: RequestInit) {
    return this.request<T>(url, { ...config, method: 'DELETE' })
  }
}

export const apiClient = new ApiClient()
export const fetchExtended = apiClient // tokript 호환용 alias
```

#### `src/lib/api/interceptors.ts`
```typescript
export const interceptors = {
  request: (config: RequestInit): RequestInit => {
    // 토큰 추가 등의 로직
    const token = typeof window !== 'undefined'
      ? localStorage.getItem('access_token')
      : null

    if (token) {
      config.headers = {
        ...config.headers,
        Authorization: `Bearer ${token}`,
      }
    }

    return config
  },

  response: <T>(data: T): T => {
    // 응답 가공 로직
    return data
  },

  error: (error: any) => {
    // 에러 처리 로직
    if (error.response?.status === 401) {
      // 로그아웃 처리
      window.location.href = '/login'
    }
    return Promise.reject(error)
  },
}
```

### 1.5 Layout에 Provider 적용

#### `src/app/layout.tsx`
```typescript
import { QueryProvider } from '@/providers/query-provider'

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ko">
      <body>
        <QueryProvider>
          {children}
        </QueryProvider>
      </body>
    </html>
  )
}
```

### 1.6 tsconfig.json paths 설정 확인

#### `tsconfig.json`
```json
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

### 1.7 .gitignore 업데이트

```
# Generated files
src/generated/

# Environment
.env.local
```

---

## Phase 2: API 자동 생성 도구 설정 (백엔드 OpenAPI 제공 후)

### 🎯 Mock API → 실제 API 전환 전략
현재 Mock API로 개발된 코드를 최소한의 수정으로 실제 API로 전환할 수 있도록 준비합니다.

#### 전환 시나리오
1. **현재**: Next.js Route Handler (Mock) → Frontend
2. **전환 후**: Backend API (OpenAPI) → gen:api → React Query → Frontend

#### 전환 작업 최소화 방안
- Mock API와 동일한 엔드포인트 구조 유지
- React Query 인프라 미리 구축
- Service Layer 패턴으로 API 호출 추상화

### 2.1 Tokript 설정 파일 생성

#### `frontend/tok-cli.config.ts`
```typescript
import { RootConfig } from '@toktokhan-dev/cli'
import { genApi } from '@toktokhan-dev/cli-plugin-gen-api-react-query'

const config: RootConfig<{
  plugins: [typeof genApi]
}> = {
  plugins: [genApi],
  'gen:api': {
    // 백엔드팀이 제공할 OpenAPI 스펙 URL
    swaggerSchemaUrl: process.env.NEXT_PUBLIC_API_URL + '/openapi.json',
    httpClientType: 'fetch',
    instancePath: '@/lib/api/client',
    outputPath: 'src/generated/apis',

    // React Query 옵션
    reactQueryOptions: {
      queries: {
        queryKeyPrefix: 'api',
        version: 'v5', // React Query v5
      },
      mutations: {
        version: 'v5',
      },
    },
  },
}

export default config
```

### 2.2 Package.json 스크립트 추가

```json
{
  "scripts": {
    "gen:api": "tokript gen:api",
    "gen:api:watch": "tokript gen:api --watch",
    "dev": "next dev",
    "dev:with-api": "npm-run-all --parallel dev gen:api:watch",
    "tokript": "tokript"
  },
  "devDependencies": {
    "npm-run-all": "^4.1.5"
  }
}
```

### 2.3 환경 변수 설정

#### `.env.local`
```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api
```

### 2.4 생성 명령어 실행

```bash
# 첫 실행 (API 코드 생성)
pnpm tokript gen:api

# Watch 모드 (개발 중 자동 재생성)
pnpm gen:api:watch
```

### 2.5 사용 예시 (생성 후)

```typescript
// 자동 생성된 hooks 사용
import {
  useGetCampaignList,
  useGetCampaignDetail,
  useCreateCampaign,
  useUpdateCampaign
} from '@/generated/apis/campaigns'

function CampaignListPage() {
  // GET 요청 - React Query hook
  const { data, isLoading, error } = useGetCampaignList({
    status: 'active',
    page: 1,
    limit: 20,
  })

  // POST 요청 - Mutation hook
  const createMutation = useCreateCampaign({
    onSuccess: (data) => {
      console.log('캠페인 생성 성공:', data)
    },
  })

  const handleCreate = () => {
    createMutation.mutate({
      name: '새 캠페인',
      budget: 1000000,
    })
  }

  if (isLoading) return <div>로딩중...</div>
  if (error) return <div>에러 발생</div>

  return (
    <div>
      {data?.items.map(campaign => (
        <div key={campaign.id}>{campaign.name}</div>
      ))}
    </div>
  )
}
```

---

## Phase 3: 추가 개발 생산성 도구 (즉시 적용 가능)

### 3.1 코드 품질 관리 시스템
#### Husky + Lint-staged 설정
```bash
pnpm add -D husky lint-staged
pnpm exec husky init
```

```json
// package.json
{
  "scripts": {
    "prepare": "husky"
  },
  "lint-staged": {
    "**/*.{ts,tsx}": [
      "eslint --fix",
      "prettier --write"
    ]
  }
}
```

### 3.2 Zustand 스토어 패턴
#### 계층화된 상태 관리
```typescript
// src/stores/campaign/store.ts
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface CampaignStore {
  campaigns: Campaign[]
  selectedId: string | null
  filters: CampaignFilters
  actions: {
    setCampaigns: (campaigns: Campaign[]) => void
    selectCampaign: (id: string) => void
    updateFilters: (filters: Partial<CampaignFilters>) => void
  }
}

export const useCampaignStore = create<CampaignStore>()(
  persist(
    (set) => ({
      campaigns: [],
      selectedId: null,
      filters: {},
      actions: {
        setCampaigns: (campaigns) => set({ campaigns }),
        selectCampaign: (id) => set({ selectedId: id }),
        updateFilters: (filters) => set((state) => ({
          filters: { ...state.filters, ...filters }
        }))
      }
    }),
    { name: 'campaign-store' }
  )
)
```

### 3.3 미들웨어 유틸리티
#### JWT 쿠키 관리
```typescript
// src/utils/middleware/jwt-cookie.ts
export const getJwtCookieOptions = (maxAge: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  maxAge,
  path: '/'
})
```

### 3.4 React Hook 유틸리티
#### Query Invalidation Hook
```typescript
// src/hooks/useInvalidateQueries.ts
import { useQueryClient } from '@tanstack/react-query'

export const useInvalidateQueries = () => {
  const queryClient = useQueryClient()

  return {
    invalidateCampaigns: () =>
      queryClient.invalidateQueries({ queryKey: ['campaigns'] }),
    invalidateMedia: () =>
      queryClient.invalidateQueries({ queryKey: ['media'] })
  }
}
```

## Phase 4: CLI 도구 확장 (선택적)

### 4.1 이미지 최적화 도구
- **패키지**: `@toktokhan-dev/cli-plugin-gen-img`
- **용도**: 이미지 경로 자동 생성 및 타입 안정성
- **적용 난이도**: 낮음 ✅

#### 설정 예시
```typescript
// tok-cli.config.ts
'gen:img': {
  input: 'public/images',
  output: 'src/generated/images',
  oneDepth: true,
  basePath: '/images'
}
```

### 4.2 커밋 메시지 도구
- **패키지**: `@toktokhan-dev/cli-plugin-commit`
- **용도**: 일관된 커밋 메시지 작성
- **적용 난이도**: 낮음 ✅

### 4.3 환경 변수 타입 생성
#### ENV 타입 안정성
```typescript
// src/configs/env.ts
const envSchema = z.object({
  NEXT_PUBLIC_API_URL: z.string().url(),
  NEXT_PUBLIC_MAP_KEY: z.string(),
  NODE_ENV: z.enum(['development', 'production', 'test'])
})

export const ENV = envSchema.parse(process.env)

---

## 📊 예상 효과

### 개발 생산성 향상
- API 호출 코드 작성 시간 **80% 감소**
- 타입 불일치 에러 **95% 감소**
- API 문서와 코드 동기화 **100% 자동화**
- Mock → 실제 API 전환 시간 **90% 단축**

### 코드 품질 개선
- 타입 안정성 보장
- 일관된 에러 처리
- 자동 로딩/에러 상태 관리

### 유지보수성
- API 변경 시 자동 감지
- 중앙화된 API 관리
- 명확한 의존성 추적

---

## ✅ 체크리스트

### Phase 1 (즉시 시작)
- [ ] React Query 패키지 설치
- [ ] Provider 설정
- [ ] API 클라이언트 구축
- [ ] Layout에 Provider 적용
- [ ] tsconfig.json paths 확인
- [ ] .gitignore 업데이트
- [ ] 기본 테스트

### Phase 2 (백엔드 준비 후)
- [ ] 백엔드 OpenAPI 스펙 URL 확인
- [ ] tok-cli.config.ts 설정
- [ ] 환경 변수 설정
- [ ] npm-run-all 설치
- [ ] package.json 스크립트 추가
- [ ] 첫 API 생성 테스트
- [ ] 생성된 코드 확인 및 테스트
- [ ] 기존 axios 코드 마이그레이션

### Phase 3 (즉시 적용 가능 - 생산성 도구)
- [ ] Husky + Lint-staged 설정
- [ ] Zustand 스토어 패턴 적용
- [ ] 미들웨어 유틸리티 구현
- [ ] React Hook 유틸리티 추가
- [ ] 환경 변수 타입 안정성 구현

### Phase 4 (선택적 - CLI 확장)
- [ ] 이미지 최적화 도구 검토
- [ ] 커밋 메시지 도구 검토
- [ ] 팀 동의 구하기
- [ ] 단계적 적용

---

## 🚨 주의사항

1. **백엔드 의존성**
   - OpenAPI 스펙이 없으면 gen:api 사용 불가
   - 백엔드팀과 스펙 형식 협의 필요
   - Swagger UI 엔드포인트 확인 필요

2. **버전 호환성**
   - Next.js 15와 호환성 테스트 필요
   - React 19 compatibility 확인
   - @tanstack/react-query v5 사용 권장

3. **기존 코드 마이그레이션**
   - axios → fetch 전환 고려
   - 점진적 마이그레이션 전략 수립
   - 기존 API 호출 코드 백업 필요

4. **팀 교육**
   - React Query 사용법 공유
   - 자동 생성 코드 활용법 안내
   - DevTools 사용법 교육

5. **타입 안정성**
   - TypeScript strict mode 권장
   - 생성된 타입 수동 수정 금지
   - API 변경 시 재생성 필요

6. **보안 고려사항**
   - 토큰 저장 방식 결정 (localStorage vs Cookie)
   - CORS 설정 확인
   - API Rate Limiting 대응

---

## 🔧 트러블슈팅 가이드

### 자주 발생하는 문제들

1. **`tokript: command not found`**
   - 해결: `pnpm add -D @toktokhan-dev/cli` 재설치
   - package.json에 `"tokript": "tokript"` 스크립트 추가

2. **OpenAPI 스펙 접근 실패**
   - CORS 정책 확인
   - VPN 연결 상태 확인
   - 백엔드 서버 실행 여부 확인

3. **생성된 코드 타입 에러**
   - TypeScript 버전 확인 (5.0 이상 권장)
   - tsconfig.json strict 설정 확인

4. **React Query 훅 에러**
   - Provider 래핑 확인
   - QueryClient 인스턴스 확인

---

## 📚 참고 자료

- [React Query 공식 문서](https://tanstack.com/query/latest)
- [@toktokhan-dev/cli GitHub](https://github.com/toktokhan-dev/tok-cli)
- [OpenAPI Specification](https://swagger.io/specification/)
- [React Query DevTools](https://tanstack.com/query/latest/docs/react/devtools)
- [Next.js App Router](https://nextjs.org/docs/app)