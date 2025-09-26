# @toktokhan-dev/cli-plugin-gen-api-react-query 설정 가이드

## 📋 개요

이 문서는 `@toktokhan-dev/cli-plugin-gen-api-react-query` 플러그인을 사용하여 백엔드 Swagger/OpenAPI 스키마로부터 TypeScript API 코드와 React Query hooks를 자동 생성하는 과정에서 발생한 문제들과 해결 방법을 정리한 것입니다.

### 목표
- Swagger 스키마로부터 타입 안전한 API 클라이언트 자동 생성
- React Query v5 hooks 자동 생성
- axios 인스턴스를 통한 통합 인증 처리

### 최종 결과
`pnpm gen:api` 명령 한 번으로 다음 파일들이 자동 생성됩니다:
- TypeScript 타입 정의 (`@types/data-contracts.ts`)
- API 클라이언트 (`*.api.ts`)
- React Query hooks (`*.query.ts`)
- HTTP 클라이언트 설정 (`@http-client/`)

---

## 🚨 발생했던 문제들과 해결 과정

### 1. CLI 실행 문제

#### 문제 상황
```bash
pnpm gen:api
# Error: sh: tokript: command not found
```

#### 원인
- `package.json` 스크립트가 잘못 설정됨
- `tokript` 명령어가 PATH에 없음

#### 해결
```json
// package.json
{
  "scripts": {
    // 잘못된 설정
    "gen:api": "tokript gen:api"

    // 올바른 설정
    "tokript": "tokript2",
    "gen:api": "tokript2 gen:api"
  }
}
```

---

### 2. 설정 파일 인식 실패

#### 문제 상황
```
Error: EISDIR: illegal operation on a directory, read
✖ Read Swagger:/Users/.../frontend:failed
```

#### 원인
`tok-cli.config.ts` 파일을 CLI가 전혀 인식하지 못함. 현재 디렉토리를 Swagger 파일로 인식하려고 시도.

#### 해결

**잘못된 설정 방식:**
```typescript
// tok-cli.config.ts
export default {
  'gen:api': {
    swaggerSchemaUrl: '../backend/swagger.json',
    httpClientType: 'axios',
    output: 'src/generated/swagger',
  }
}
```

**올바른 설정 방식:**
```typescript
// tok-cli.config.ts
import { RootConfig } from '@toktokhan-dev/cli'
import { genApi } from '@toktokhan-dev/cli-plugin-gen-api-react-query'

const config: RootConfig<{
  plugins: [typeof genApi]
}> = {
  plugins: [genApi],  // 플러그인 명시적 등록 필수!
  'gen:api': {
    swaggerSchemaUrl: './swagger.json',
    httpClientType: 'axios',
    output: 'src/generated/swagger',
    instancePath: '@/configs/axios/instance',
  },
}

export default config
```

**핵심 차이점:**
- TypeScript import 방식 사용
- `RootConfig` 타입 사용
- `plugins` 배열에 플러그인 명시적 등록

---

### 3. Swagger 스키마 접근 문제

#### 문제 상황
백엔드 서버의 Swagger 스키마를 직접 URL로 접근 불가

#### 해결
```bash
# Swagger JSON 다운로드
curl -o ./swagger.json http://localhost:8000/api/schema/

# 설정 파일에서 로컬 파일 참조
swaggerSchemaUrl: './swagger.json'
```

---

### 4. axios 인스턴스 경로 문제

#### 문제 상황
```typescript
// 생성된 파일에서 에러 발생
import instance from '@/configs/axios/instance'
// Error: Cannot find module '@/configs/axios/instance'
```

#### 원인
`instancePath` 설정이 누락되면 기본값 `@/configs/axios/instance`를 사용하는데, 해당 파일이 없음

#### 해결

1. **axios 인스턴스 파일 생성:**
```typescript
// src/configs/axios/instance.ts
import axios from 'axios'

const instance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// 요청 인터셉터 (인증 토큰 추가)
instance.interceptors.request.use(
  (config) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// 응답 인터셉터 (401 에러 처리)
instance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      if (typeof window !== 'undefined') {
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

export default instance
```

2. **설정 파일에 경로 명시:**
```typescript
// tok-cli.config.ts
{
  'gen:api': {
    // ...
    instancePath: '@/configs/axios/instance', // 명시적 경로 지정
  }
}
```

---

### 5. React Query v5 호환성 문제

#### 문제 상황
```
error TS2707: Generic type 'UseInfiniteQueryOptions' requires between 0 and 5 type arguments.
```

#### 원인
- 프로젝트는 React Query v5 사용 (`@tanstack/react-query@^5.90.2`)
- 플러그인 v0.1.3은 React Query v4 타입 생성

#### 해결
```bash
# 플러그인을 최신 버전으로 업그레이드
pnpm add -D @toktokhan-dev/cli-plugin-gen-api-react-query@latest
# 0.1.3 → 0.1.6
```

---

### 6. Prettier 플러그인 누락

#### 문제 상황
```
Error: Cannot find package 'prettier-plugin-organize-imports'
```

#### 해결
```bash
pnpm add -D prettier-plugin-organize-imports
```

---

## ✅ 최종 작동 설정

### 필요한 패키지
```json
{
  "devDependencies": {
    "@toktokhan-dev/cli": "^0.0.11",
    "@toktokhan-dev/cli-plugin-gen-api-react-query": "^0.1.6",
    "@tanstack/react-query": "^5.90.2",
    "axios": "^1.12.1",
    "prettier": "^3.6.2",
    "prettier-plugin-organize-imports": "^4.3.0",
    "swagger-typescript-api": "^13.2.13"
  }
}
```

### tok-cli.config.ts
```typescript
import { RootConfig } from '@toktokhan-dev/cli'
import { genApi } from '@toktokhan-dev/cli-plugin-gen-api-react-query'

const config: RootConfig<{
  plugins: [typeof genApi]
}> = {
  plugins: [genApi],
  'gen:api': {
    swaggerSchemaUrl: './swagger.json',
    httpClientType: 'axios',
    output: 'src/generated/swagger',
    instancePath: '@/configs/axios/instance',
  },
}

export default config
```

### package.json 스크립트
```json
{
  "scripts": {
    "tokript": "tokript2",
    "gen:api": "tokript2 gen:api"
  }
}
```

---

## 📁 생성되는 파일 구조

```
src/generated/swagger/
├── @types/
│   ├── data-contracts.ts    # TypeScript 타입 정의
│   ├── react-query-type.ts  # React Query 타입
│   └── util-types.ts        # 유틸리티 타입
├── @http-client/
│   └── index.ts             # HTTP 클라이언트 설정
├── @utils/
│   └── param-serializer-by.ts
└── [API태그별 폴더]/        # 예: User사용자, Admin약관 등
    ├── [태그명].api.ts      # API 클라이언트
    └── [태그명].query.ts    # React Query hooks
```

---

## 🎯 사용 방법

### 1. API 코드 생성
```bash
# 백엔드 서버 실행 확인
curl http://localhost:8000/api/schema/

# Swagger JSON 다운로드 (필요시)
curl -o ./swagger.json http://localhost:8000/api/schema/

# API 코드 생성
pnpm gen:api
```

### 2. 생성된 코드 사용 예시
```typescript
// React Query hooks import
import {
  useV1UsersDetailQuery,
  useV1UsersUpdateMutation
} from '@/generated/swagger/User사용자/User사용자.query'

function UserProfile({ userId }: { userId: string }) {
  // Query 사용
  const { data, isLoading, error } = useV1UsersDetailQuery({
    variables: { id: userId }
  })

  // Mutation 사용
  const updateUser = useV1UsersUpdateMutation({
    options: {
      onSuccess: () => {
        // 성공 처리
      }
    }
  })

  if (isLoading) return <div>Loading...</div>
  if (error) return <div>Error occurred</div>

  return (
    <div>
      <h1>{data?.name}</h1>
      <button onClick={() => updateUser.mutate({ id: userId, data: {...} })}>
        Update
      </button>
    </div>
  )
}
```

---

## 💡 트러블슈팅 체크리스트

문제 발생 시 다음 사항들을 확인하세요:

1. **설정 파일 형식**
   - [ ] TypeScript import 방식 사용
   - [ ] `RootConfig` 타입 사용
   - [ ] `plugins` 배열에 플러그인 등록

2. **필수 파일**
   - [ ] `swagger.json` 파일 존재
   - [ ] `src/configs/axios/instance.ts` 파일 존재

3. **패키지 버전**
   - [ ] `@toktokhan-dev/cli-plugin-gen-api-react-query` >= 0.1.6
   - [ ] `@tanstack/react-query` ^5.x

4. **스크립트 설정**
   - [ ] `package.json`에 `tokript2` 사용

---

## 📚 참고 자료

- [@toktokhan-dev/cli-plugin-gen-api-react-query 공식 문서](https://toktokhan-dev-docs.vercel.app/docs/docs/tokript/Offical%20Plugins/gen-api-react-query)
- [swagger-typescript-api GitHub](https://github.com/acacode/swagger-typescript-api)
- [TanStack Query v5 문서](https://tanstack.com/query/latest)

---

## 🤝 기여자 노트

이 문서는 실제 프로젝트 설정 과정에서 발생한 문제들을 기반으로 작성되었습니다.
추가적인 문제나 개선사항이 있다면 이 문서를 업데이트해 주세요.

**작성일**: 2024년 9월 25일
**최종 수정일**: 2024년 9월 25일