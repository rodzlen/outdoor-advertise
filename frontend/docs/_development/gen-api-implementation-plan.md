# 🎯 Generated API 기반 구현 계획

## 📅 작성일: 2024-09-25
## 🔧 작성 목적: Swagger로 생성된 API를 활용한 프론트엔드 기능 구현 로드맵

---

## 1. 🏗️ 생성된 API 구조 분석

### 1.1 API 모듈 구성
```
frontend/src/generated/swagger/
├── @http-client/       # Axios 기반 HTTP 클라이언트
├── @types/            # TypeScript 타입 정의
│   ├── data-contracts.ts    # 도메인 모델 타입
│   ├── react-query-type.ts  # React Query 타입
│   └── util-types.ts        # 유틸리티 타입
├── User사용자/         # 사용자 인증 API
├── Admin사용자/        # 관리자 사용자 관리 API
├── User약관/          # 사용자 약관 API
├── Admin약관/         # 관리자 약관 관리 API
└── Media카테고리/      # 미디어 카테고리 API
```

### 1.2 핵심 데이터 모델

#### 사용자 관련
- `UserProfileType`: 사용자 프로필 (id, email, company_name, name, phone)
- `AdminUserType`: 관리자용 상세 사용자 정보 (role, social_provider 포함)
- `UserLoginRequestType`: 로그인 요청
- `UserSignupRequestType`: 회원가입 요청 (약관 동의 포함)
- `PasswordChangeRequestType`: 비밀번호 변경 요청

#### 약관 관련
- `TermUserType`: 사용자 약관 정보
- `TermAdminType`: 관리자 약관 정보
- `TypeEnumType`: 약관 타입 (tos, privacy, marketing)
- `UserTermType`: 사용자별 약관 동의 내역

#### 기타
- `MediaCategoryType`: 미디어 카테고리 (id, title)
- `RoleEnumType`: 사용자 역할 (user, admin)
- `SocialProviderEnumType`: 소셜 로그인 제공자

---

## 2. 🚀 구현 로드맵

### Phase 1: 인증 시스템 기초 (Week 1)

#### 1.1 인프라 설정
- [ ] Axios 인스턴스 설정 (`/configs/axios/instance.ts`)
  - JWT 토큰 인터셉터 구현
  - 에러 핸들링 통합
  - 토큰 갱신 로직

- [ ] Zustand 인증 스토어 구성 (`/stores/auth-store.ts`)
  ```typescript
  interface AuthStore {
    user: UserProfileType | null
    token: string | null
    isAuthenticated: boolean
    login: (credentials: UserLoginRequestType) => Promise<void>
    logout: () => void
    updateProfile: (data: PatchedUserUpdateRequestType) => Promise<void>
  }
  ```

- [ ] 인증 관련 유틸리티 (`/lib/auth/`)
  - 토큰 저장/조회/삭제
  - 인증 상태 체크
  - 권한 검증

#### 1.2 인증 페이지 구현
- [ ] 로그인 페이지 (`/app/(auth)/login/page.tsx`)
  - React Hook Form + Zod 유효성 검사
  - 에러 메시지 표시
  - 로딩 상태 관리

- [ ] 회원가입 페이지 (`/app/(auth)/signup/page.tsx`)
  - 다단계 폼 (정보입력 → 약관동의 → 완료)
  - 실시간 유효성 검사
  - 약관 전체보기 모달

- [ ] Protected Route 구현 (`/components/auth/protected-route.tsx`)
  ```typescript
  export function ProtectedRoute({
    children,
    requiredRole = 'user'
  }: ProtectedRouteProps) {
    // 인증 체크 및 리다이렉트 로직
  }
  ```

### Phase 2: 약관 관리 시스템 (Week 2)

#### 2.1 약관 컴포넌트
- [ ] 약관 동의 컴포넌트 (`/components/terms/terms-agreement.tsx`)
  - 전체 동의 체크박스
  - 개별 약관 동의 관리
  - 필수/선택 구분 UI

- [ ] 약관 내용 뷰어 (`/components/terms/terms-viewer.tsx`)
  - 마크다운 렌더링
  - 버전 정보 표시
  - 인쇄 기능

#### 2.2 약관 페이지
- [ ] 약관 목록 페이지 (`/app/terms/page.tsx`)
  - 약관 타입별 탭
  - 버전 히스토리
  - 동의 상태 표시

- [ ] 약관 상세 페이지 (`/app/terms/[type]/page.tsx`)
  - 전문 표시
  - 동의/철회 버튼
  - 최종 수정일 표시

### Phase 3: 프로필 관리 (Week 2-3)

#### 3.1 프로필 페이지
- [ ] 프로필 조회 (`/app/profile/page.tsx`)
  - 기본 정보 표시
  - 수정 버튼
  - 회원탈퇴 링크

- [ ] 프로필 수정 (`/app/profile/edit/page.tsx`)
  - 정보 수정 폼
  - 유효성 검사
  - 변경사항 저장

- [ ] 비밀번호 변경 (`/app/profile/password/page.tsx`)
  - 현재 비밀번호 확인
  - 새 비밀번호 규칙 표시
  - 변경 완료 알림

- [ ] 회원탈퇴 (`/app/profile/delete/page.tsx`)
  - 탈퇴 사유 입력
  - 최종 확인 모달
  - 데이터 삭제 안내

### Phase 4: 관리자 기능 (Week 3-4)

#### 4.1 관리자 대시보드
- [ ] 대시보드 레이아웃 (`/app/admin/layout.tsx`)
  - 사이드바 네비게이션
  - 권한 체크
  - 관리자 전용 헤더

- [ ] 대시보드 메인 (`/app/admin/page.tsx`)
  - 통계 카드
  - 최근 가입 사용자
  - 시스템 알림

#### 4.2 사용자 관리
- [ ] 사용자 목록 (`/app/admin/users/page.tsx`)
  - 페이지네이션 테이블
  - 검색/필터 기능
  - 일괄 작업

- [ ] 사용자 상세 (`/app/admin/users/[id]/page.tsx`)
  - 전체 정보 조회
  - 권한 변경
  - 활동 로그

#### 4.3 약관 관리
- [ ] 약관 목록 (`/app/admin/terms/page.tsx`)
  - CRUD 작업
  - 버전 관리
  - 활성/비활성 토글

- [ ] 약관 편집기 (`/app/admin/terms/[id]/edit/page.tsx`)
  - 마크다운 에디터
  - 미리보기
  - 버전 생성

### Phase 5: 고급 기능 (Week 4+)

#### 5.1 소셜 로그인
- [ ] OAuth 프로바이더 설정
  - Kakao, Naver, Google 연동
  - 콜백 처리
  - 계정 연결

#### 5.2 미디어 카테고리 활용
- [ ] 카테고리 기반 필터링
- [ ] 카테고리별 권한 관리
- [ ] 동적 카테고리 생성

---

## 3. 🛠️ 기술적 구현 세부사항

### 3.1 API 클라이언트 설정
```typescript
// /configs/axios/instance.ts
import axios from 'axios'
import { getToken, removeToken } from '@/lib/auth/token'

const instance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
  timeout: 10000,
})

// Request 인터셉터
instance.interceptors.request.use((config) => {
  const token = getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Response 인터셉터
instance.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      removeToken()
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default instance
```

### 3.2 React Query 설정
```typescript
// /app/providers.tsx
'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000, // 1분
      gcTime: 5 * 60 * 1000, // 5분
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})
```

### 3.3 에러 처리 패턴
```typescript
// /lib/error/api-error.ts
export class ApiError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public errors?: Record<string, string[]>
  ) {
    super(message)
  }
}

// 사용 예시
const { mutate, isLoading, error } = useV1UsersAuthLoginCreateMutation({
  options: {
    onSuccess: (data) => {
      // 성공 처리
    },
    onError: (error) => {
      if (error.response?.data?.errors) {
        // 필드별 에러 표시
      } else {
        // 일반 에러 표시
      }
    },
  },
})
```

### 3.4 타입 안정성 보장
```typescript
// 생성된 타입 활용
import type {
  UserProfileType,
  UserLoginRequestType
} from '@/generated/swagger/@types/data-contracts'

// DeepOmitReadOnly 활용 (readonly 필드 제거)
import type { DeepOmitReadOnly } from '@/generated/swagger/@types/util-types'

type EditableUserProfile = DeepOmitReadOnly<UserProfileType>
```

---

## 4. 📋 체크리스트

### 필수 구현 사항
- [ ] JWT 토큰 관리 시스템
- [ ] 로그인/로그아웃 플로우
- [ ] 회원가입 with 약관 동의
- [ ] Protected Routes
- [ ] Role 기반 권한 관리
- [ ] 프로필 CRUD
- [ ] 에러 핸들링 시스템

### 선택적 구현 사항
- [ ] 토큰 자동 갱신
- [ ] 소셜 로그인
- [ ] 2단계 인증
- [ ] 비밀번호 찾기
- [ ] 이메일 인증
- [ ] 활동 로그 기록

### 테스트 요구사항
- [ ] 인증 플로우 E2E 테스트
- [ ] API 에러 케이스 테스트
- [ ] 권한 체크 유닛 테스트
- [ ] 폼 유효성 검사 테스트

---

## 5. 🚨 주의사항

### 보안 고려사항
- 토큰은 httpOnly 쿠키 또는 secure localStorage 사용
- XSS 공격 방지를 위한 입력값 sanitization
- CSRF 토큰 구현 고려
- 민감한 정보는 절대 클라이언트에 저장하지 않음

### 성능 최적화
- React Query 캐싱 전략 활용
- 불필요한 API 호출 최소화
- 무한 스크롤 구현 시 가상화 고려
- 이미지 lazy loading

### UX 개선사항
- 로딩 상태 명확히 표시
- 에러 메시지 사용자 친화적으로 표시
- 폼 입력 중 이탈 방지
- 성공/실패 피드백 제공

---

## 6. 📚 참고 문서
- [React Query 공식 문서](https://tanstack.com/query/latest)
- [Zustand 공식 문서](https://zustand-demo.pmnd.rs/)
- [Next.js Authentication](https://nextjs.org/docs/authentication)
- [Axios Interceptors](https://axios-http.com/docs/interceptors)