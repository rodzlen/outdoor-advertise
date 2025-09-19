# 관리자 페이지 개발 계획서

## 📋 목차
1. [개요](#개요)
2. [핵심 요구사항](#핵심-요구사항)
3. [페이지 구조](#페이지-구조)
4. [데이터 모델](#데이터-모델)
5. [기능별 상세 명세](#기능별-상세-명세)
6. [UI/UX 가이드라인](#uiux-가이드라인)
7. [기술 스택](#기술-스택)
8. [구현 로드맵](#구현-로드맵)
9. [API 명세](#api-명세)

---

## 개요

### 목적
Adrover 플랫폼의 관리자 페이지는 매체, 캠페인, 사용자 문의를 효율적으로 관리하기 위한 백오피스 시스템입니다.

### 대상 사용자
- **슈퍼 관리자**: 전체 시스템 관리 권한
- **일반 관리자**: 매체/캠페인 관리 권한
- **운영 담당자**: 문의 응대 및 기본 관리 권한

### 핵심 가치
- **확장성**: 새로운 매체 카테고리 추가 시 쉽게 대응
- **효율성**: 대량 데이터를 효과적으로 관리
- **안정성**: 권한 기반 접근 제어 및 데이터 무결성 보장

---

## 핵심 요구사항

### 1. 매체 관리
- ✅ 매체 등록, 수정, 삭제 (CRUD)
- ✅ 매체 카테고리 동적 관리
- ✅ 새 카테고리 추가 시 별도 비용 설정
- ✅ 이미지 및 상세 정보 관리
- ✅ 매체 상태 관리 (활성/비활성/점검중)

### 2. 캠페인 관리
- ✅ 캠페인 목록 조회 및 상태 관리
- ✅ 캠페인 승인/거절 시스템
- ✅ 캠페인 상세 정보 수정

### 3. 예약 문의 관리
- ✅ 사용자 문의 목록 관리
- ✅ 문의 상태 추적 (대기/처리중/완료)
- ✅ 관리자 답변 시스템
- ✅ 캠페인/매체 연계 정보 표시

### 4. 시스템 관리
- ✅ 관리자 계정 관리
- ✅ 권한 레벨 설정
- ✅ 활동 로그 추적
- ✅ 대시보드 통계

---

## 페이지 구조

### 사용자 페이지 (문의 시스템)
```
/contact                           # 문의하기 메인
├── /                             # 일반 문의 폼
├── /media/[id]                   # 매체 관련 문의
├── /campaign/[id]                # 캠페인 관련 문의
├── /pricing                      # 가격 문의
└── /success                      # 문의 완료 페이지

/my                               # 마이페이지
└── /inquiries                    # 내 문의 내역
    ├── /list                     # 문의 목록
    └── /[id]                     # 문의 상세 및 답변 확인
```

### 관리자 페이지
```
/admin
├── /login                         # 관리자 로그인
│   └── 이메일/비밀번호 인증
│
├── /dashboard                      # 대시보드
│   ├── 전체 통계 위젯
│   ├── 최근 활동 로그
│   ├── 신규 문의 알림
│   └── 빠른 액션 버튼
│
├── /media                         # 매체 관리
│   ├── /list                     # 매체 목록
│   │   ├── 데이터 테이블 뷰
│   │   ├── 필터 및 검색
│   │   └── 일괄 작업
│   ├── /create                   # 매체 등록
│   │   ├── 기본 정보 입력
│   │   ├── 이미지 업로드
│   │   └── 가격 설정
│   └── /[id]
│       ├── /view                 # 매체 상세
│       └── /edit                 # 매체 수정
│
├── /campaigns                     # 캠페인 관리
│   ├── /list                     # 캠페인 목록
│   │   ├── 상태별 필터
│   │   ├── 기간 검색
│   │   └── 광고주 유형 필터
│   └── /[id]
│       ├── /view                 # 캠페인 상세
│       ├── /edit                 # 캠페인 수정
│       └── /approve              # 캠페인 승인
│
├── /inquiries                    # 예약 문의 관리
│   ├── /list                     # 문의 목록
│   │   ├── 상태별 필터
│   │   └── 유형별 분류
│   └── /[id]                     # 문의 상세
│       ├── 문의 내용 확인
│       ├── 관련 정보 조회
│       └── 답변 작성
│
├── /users                        # 사용자 관리
│   ├── /list                     # 사용자 목록
│   └── /[id]/edit                # 사용자 정보 수정
│
└── /settings                      # 시스템 설정
    ├── /admins                   # 관리자 계정
    ├── /roles                    # 권한 관리
    └── /logs                     # 활동 로그
```

---

## 데이터 모델

### 관리자 (Admin)
```typescript
interface Admin {
  id: string
  email: string
  password: string // 해시 처리
  name: string
  role: 'super_admin' | 'admin' | 'manager'
  permissions: Permission[]
  lastLoginAt?: string
  createdAt: string
  updatedAt: string
}
```

### 매체 카테고리 (MediaCategory)
```typescript
interface MediaCategory {
  id: string
  name: string           // 표시명 (예: "공항 광고")
  code: string           // 시스템 코드 (예: "airport")
  description?: string
  basePrice?: number     // 기본 가격
  priceMultiplier: number // 가격 배수 (기본 1.0)
  isActive: boolean
  sortOrder: number
  createdAt: string
  updatedAt: string
  createdBy: string      // 관리자 ID
}
```

### 확장된 매체 (ExtendedMedia)
```typescript
interface ExtendedMedia extends Media {
  categoryId: string
  category?: MediaCategory
  customFields?: Record<string, any> // 카테고리별 특수 필드
  approvalStatus: 'pending' | 'approved' | 'rejected'
  approvedBy?: string    // 관리자 ID
  approvedAt?: string
  viewCount: number
  bookmarkCount: number
}
```

### 예약 문의 (Inquiry)
```typescript
interface Inquiry {
  id: string
  userId: string
  user?: User
  type: 'reservation' | 'general' | 'price' | 'technical'
  category: 'media' | 'campaign' | 'account' | 'other'
  relatedId?: string     // 관련 매체/캠페인 ID
  relatedType?: 'media' | 'campaign'
  subject: string
  message: string
  attachments?: string[]
  status: 'pending' | 'processing' | 'completed' | 'cancelled'
  priority: 'low' | 'medium' | 'high' | 'urgent'
  assignedTo?: string    // 담당 관리자 ID
  adminResponse?: string
  internalNote?: string  // 내부 메모
  createdAt: string
  respondedAt?: string
  completedAt?: string
}
```

### 활동 로그 (ActivityLog)
```typescript
interface ActivityLog {
  id: string
  adminId: string
  action: string         // 'create' | 'update' | 'delete' | 'approve' | 'reject'
  entity: string         // 'media' | 'campaign' | 'user' | 'inquiry'
  entityId: string
  changes?: Record<string, any>
  ipAddress: string
  userAgent: string
  createdAt: string
}
```

---

## 기능별 상세 명세

### 1. 인증 및 권한 시스템

#### 인증 플로우
```mermaid
graph LR
    A[로그인 시도] --> B{인증 확인}
    B -->|성공| C[관리자 세션 생성]
    B -->|실패| D[에러 메시지]
    C --> E[대시보드 리다이렉트]
    E --> F{권한 확인}
    F -->|권한 있음| G[페이지 접근]
    F -->|권한 없음| H[403 에러]
```

#### 권한 매트릭스
| 기능 | Super Admin | Admin | Manager |
|------|------------|-------|---------|
| 매체 CRUD | ✅ | ✅ | 조회만 |
| 캠페인 승인 | ✅ | ✅ | ❌ |
| 카테고리 관리 | ✅ | ❌ | ❌ |
| 문의 응답 | ✅ | ✅ | ✅ |
| 관리자 관리 | ✅ | ❌ | ❌ |
| 로그 조회 | ✅ | ✅ | ❌ |

### 2. 데이터 테이블 시스템

#### 공통 기능
- **검색**: 실시간 필터링
- **정렬**: 모든 컬럼 정렬 가능
- **페이지네이션**: 10/25/50/100 개씩 보기
- **일괄 작업**: 체크박스 다중 선택
- **컬럼 커스터마이징**: 표시 컬럼 선택

#### 테이블 컴포넌트 구조
```typescript
interface DataTableProps<T> {
  columns: ColumnDef<T>[]
  data: T[]
  searchKey?: string
  filters?: Filter[]
  actions?: TableAction<T>[]
  onRowClick?: (row: T) => void
  bulkActions?: BulkAction<T>[]
  exportable?: boolean
  customizable?: boolean
}
```

### 3. 매체 관리 상세

#### 매체 등록 프로세스
1. **기본 정보 입력**
   - 매체명, 설명
   - 카테고리 선택
   - 위치 정보 (주소, 좌표)

2. **이미지 업로드**
   - 메인 이미지 (필수)
   - 추가 이미지 (최대 10개)
   - 이미지 최적화 자동 처리

3. **가격 설정**
   - 기본 가격

4. **상세 스펙**
   - 크기, 해상도


#### 매체 카테고리 확장성
```typescript
// 카테고리별 특수 필드 정의
const categoryCustomFields = {
  airport: {
    terminal: string,
    gate: string,
    passengerTraffic: number
  },
  subway: {
    line: string[],
    station: string,
    platform: string
  },
  building: {
    floor: number,
    facing: 'north' | 'south' | 'east' | 'west',
    buildingType: string
  }
}
```

### 4. 캠페인 관리 상세

#### 캠페인 상태 플로우
```mermaid
stateDiagram-v2
    [*] --> Draft: 생성
    Draft --> PendingApproval: 제출
    PendingApproval --> Approved: 승인
    PendingApproval --> Rejected: 거절
    Rejected --> Draft: 수정
    Approved --> Active: 시작
    Active --> Paused: 일시정지
    Paused --> Active: 재개
    Active --> Completed: 종료
    Completed --> [*]
```

### 5. 예약 문의 처리

#### 사용자 문의 시스템 통합

##### 사용자 측 문의 접점
1. **문의하기 버튼 위치**
   - 매체 상세 페이지
   - 캠페인 상세 페이지
   - 헤더 네비게이션
   - 푸터 링크

2. **문의 페이지 (/contact)**
   ```typescript
   // 문의 유형별 자동 라우팅
   const inquiryTypes = {
     media: '/contact/media/{id}',      // 매체 관련 문의
     campaign: '/contact/campaign/{id}', // 캠페인 관련 문의
     general: '/contact',                // 일반 문의
     pricing: '/contact/pricing'         // 가격 문의
   }
   ```

3. **문의 폼 구성**
   - 문의 유형 선택
   - 제목 입력
   - 내용 작성 (최소 20자)
   - 첨부파일 (선택, 최대 10MB)
   - 연락처 정보 (자동 입력)

##### 관리자 측 문의 처리

#### 문의 처리 워크플로우
1. **접수**: 자동 분류 및 우선순위 설정
   - 문의 유형별 자동 카테고리화
   - 키워드 기반 우선순위 자동 설정
   - 관련 매체/캠페인 자동 연결

2. **처리**: 답변 작성 및 관련 작업
   - 관련 정보 조회 (매체/캠페인/사용자)

---

## UI/UX 가이드라인

### 레이아웃 구조
```
┌─────────────────────────────────────────────────┐
│                    Header                       │
│  Logo | Navigation | User Menu | Notifications  │
├──────────┬──────────────────────────────────────┤
│          │                                      │
│          │           Main Content               │
│ Sidebar  │                                      │
│   Menu   │      - Page Title                    │
│          │      - Breadcrumb                    │
│  Quick   │      - Action Bar                    │
│  Links   │      - Content Area                  │
│          │      - Pagination                    │
│          │                                      │
└──────────┴──────────────────────────────────────┘
```

### 디자인 시스템

#### 색상 팔레트
- **Primary**: #8B5CF6 (보라색) - 주요 액션
- **Success**: #10B981 (초록색) - 성공, 활성
- **Warning**: #F59E0B (주황색) - 경고, 대기
- **Danger**: #EF4444 (빨간색) - 삭제, 거절
- **Info**: #3B82F6 (파란색) - 정보, 링크
- **Neutral**: #6B7280 (회색) - 비활성, 보조

#### 컴포넌트 스타일
- **Card**: 흰 배경, 1px border, 8px radius, shadow-sm
- **Table**: 줄무늬 배경, hover 효과, 정렬 가능 헤더
- **Button**: 3가지 변형 (Primary, Secondary, Ghost)
- **Form**: 라벨 상단, 에러 메시지 하단, 필수 표시(*)
- **Modal**: 중앙 정렬, 오버레이, 닫기 버튼

### 반응형 디자인
- **Desktop** (1280px+): 풀 레이아웃
- **Tablet** (768px-1279px): 사이드바 접기
- **Mobile** (< 768px): 모바일 최적화 뷰

---

## 기술 스택

### 프론트엔드
- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript 5+
- **Styling**: Tailwind CSS 4
- **State**: Zustand (UI 상태), React Query (서버 상태)

### UI 컴포넌트
- **Base**: shadcn/ui
- **Table**: @tanstack/react-table
- **Forms**: React Hook Form + Zod
- **Icons**: Lucide React

### 개발 도구
- **Testing**: Vitest + Testing Library
- **E2E**: Playwright
- **Linting**: ESLint + Prettier

---

## 구현 로드맵

### Phase 1: 기초 설정 (3일)
**목표**: 관리자 페이지 기본 구조 구축

- [x] 관리자 라우트 그룹 설정 (/admin)
- [x] 관리자 레이아웃 컴포넌트
  - [x] 사이드바 네비게이션
  - [x] 헤더 컴포넌트
  - [x] 브레드크럼
<!-- - [ ] 관리자 로그인 페이지 -->
  <!-- - [ ] 로그인 폼 -->
  <!-- - [ ] 세션 관리 -->
  <!-- - [ ] 리다이렉트 로직 -->
- [x] Mock DB 확장
  - [x] 관리자 데이터
  - [x] 권한 시스템
  - [x] 활동 로그

### Phase 2: 공통 컴포넌트 (2일)
**목표**: 재사용 가능한 관리자 컴포넌트 구축

- [ ] DataTable 컴포넌트
  - [ ] 기본 테이블
  - [ ] 정렬 기능
  - [ ] 페이지네이션
  - [ ] 검색/필터
- [ ] 폼 컴포넌트
  - [ ] 입력 필드
  - [ ] 파일 업로드
  - [ ] 유효성 검사
- [ ] 상태 관리
  - [ ] 알림 시스템
  - [ ] 로딩 상태
  - [ ] 에러 핸들링

### Phase 3: 매체 관리 (3일)
**목표**: 완전한 매체 CRUD 시스템

- [x] 매체 목록 페이지
  - [x] 테이블 뷰
  - [x] 필터/검색
  - [x] 일괄 작업
- [x] 매체 등록/수정
  - [x] 다단계 폼
  - [x] 이미지 업로드
- [x] 매체 상세 페이지
  - [x] 정보 표시
  - [x] 수정/삭제
  - [x] 상태 관리

### Phase 4: 캠페인 관리 (2일)
**목표**: 캠페인 검토 및 승인 시스템

- [x] 캠페인 목록
  - [x] 상태별 탭
  - [x] 승인 대기 알림
- [x] 캠페인 상세/승인
  - [x] 상세 정보 검토
  - [x] 승인/거절 액션
  - [x] 피드백 시스템

### Phase 5: 확장 기능 (3일)
**목표**: 문의 시스템

- [x] 예약 문의 관리
  - [x] 문의 목록
  - [x] 상태 추적
  - [x] 문의 상세 페이지
  - [x] 관리자 답변 기능
  - [x] 우선순위 관리

### Phase 6: 최적화 및 테스트 (2일)
**목표**: 성능 최적화 및 품질 보증

- [ ] 성능 최적화
  - [ ] 코드 스플리팅
  - [ ] 이미지 최적화
  - [ ] 캐싱 전략
- [ ] 테스트
  - [ ] 유닛 테스트
  - [ ] E2E 테스트
  - [ ] 접근성 테스트
- [ ] 문서화
  - [ ] 관리자 가이드
  - [ ] API 문서
  - [ ] 운영 매뉴얼

---

## API 명세

### 인증 API

#### POST /api/admin/login
```typescript
// Request
{
  email: string
  password: string
}

// Response
{
  success: boolean
  admin: Admin
  token: string
}
```

#### POST /api/admin/logout
```typescript
// Response
{
  success: boolean
}
```

### 매체 관리 API

#### GET /api/admin/media
```typescript
// Query Parameters
{
  page?: number
  limit?: number
  search?: string
  category?: string
  status?: string
  sortBy?: string
  order?: 'asc' | 'desc'
}

// Response
{
  data: ExtendedMedia[]
  total: number
  page: number
  totalPages: number
}
```

#### POST /api/admin/media
```typescript
// Request
{
  name: string
  categoryId: string
  location: Location
  price: number
  images: string[]
  specifications: Record<string, any>
}

// Response
{
  success: boolean
  media: ExtendedMedia
}
```

#### PUT /api/admin/media/{id}
```typescript
// Request
{
  // Partial<ExtendedMedia>
}

// Response
{
  success: boolean
  media: ExtendedMedia
}
```

#### DELETE /api/admin/media/{id}
```typescript
// Response
{
  success: boolean
}
```

### 캠페인 관리 API

#### GET /api/admin/campaigns
```typescript
// Query Parameters
{
  status?: string
  advertiserType?: string
  dateFrom?: string
  dateTo?: string
}

// Response
{
  data: Campaign[]
  total: number
}
```

#### PUT /api/admin/campaigns/{id}/approve
```typescript
// Request
{
  approved: boolean
  feedback?: string
}

// Response
{
  success: boolean
  campaign: Campaign
}
```

### 카테고리 관리 API

#### GET /api/admin/media-categories
```typescript
// Response
{
  data: MediaCategory[]
}
```

#### POST /api/admin/media-categories
```typescript
// Request
{
  name: string
  code: string
  priceMultiplier: number
  description?: string
}

// Response
{
  success: boolean
  category: MediaCategory
}
```

### 문의 관리 API

#### 사용자 문의 API

##### POST /api/inquiries
```typescript
// Request - 사용자가 문의 제출
{
  type: 'reservation' | 'general' | 'price' | 'technical'
  category: 'media' | 'campaign' | 'account' | 'other'
  relatedId?: string     // 관련 매체/캠페인 ID
  relatedType?: 'media' | 'campaign'
  subject: string
  message: string
  attachments?: File[]
}

// Response
{
  success: boolean
  inquiryId: string
  message: string
}
```

##### GET /api/inquiries/my
```typescript
// Query Parameters - 사용자 본인 문의 조회
{
  status?: string
  page?: number
  limit?: number
}

// Response
{
  data: Inquiry[]
  total: number
}
```

##### GET /api/inquiries/{id}
```typescript
// Response - 문의 상세 조회
{
  inquiry: Inquiry
  adminResponse?: {
    message: string
    respondedAt: string
    respondedBy: string
  }
}
```

#### 관리자 문의 API

##### GET /api/admin/inquiries
```typescript
// Query Parameters
{
  status?: string
  type?: string
  priority?: string
  assignedTo?: string
  dateFrom?: string
  dateTo?: string
  search?: string
}

// Response
{
  data: Inquiry[]
  total: number
  pending: number    // 대기중 문의 수
  processing: number // 처리중 문의 수
}
```

##### PUT /api/admin/inquiries/{id}/assign
```typescript
// Request - 담당자 지정
{
  adminId: string
  priority?: string
}

// Response
{
  success: boolean
  inquiry: Inquiry
}
```

##### PUT /api/admin/inquiries/{id}/respond
```typescript
// Request - 답변 작성
{
  response: string
  status: 'processing' | 'completed'
  internalNote?: string
  template?: string  // 템플릿 사용
}

// Response
{
  success: boolean
  inquiry: Inquiry
  emailSent: boolean
}
```

##### GET /api/admin/inquiries/statistics
```typescript
// Response - 문의 통계
{
  total: number
  byStatus: Record<string, number>
  byType: Record<string, number>
  avgResponseTime: number // 분 단위
  todayNew: number
  weeklyTrend: number[]
}
```

---

## 보안 고려사항

### 인증 및 인가
- JWT 토큰 기반 인증
- Role-Based Access Control (RBAC)
- 세션 타임아웃 (30분)
- IP 화이트리스트 (선택적)

### 데이터 보안
- 비밀번호 bcrypt 해싱
- SQL Injection 방지
- XSS 방어
- CSRF 토큰

### 감사 및 로깅
- 모든 관리자 액션 로깅
- 로그인 시도 추적
- 데이터 변경 이력
- 정기 보안 감사

---

## 성능 최적화

### 프론트엔드
- 컴포넌트 lazy loading
- 이미지 최적화 (WebP, 지연 로딩)
- 데이터 테이블 가상화
- 디바운싱/스로틀링

### 백엔드
- 페이지네이션 필수
- 인덱싱 전략
- 캐싱 레이어
- 쿼리 최적화

---

## 모니터링 및 분석

### 알림 시스템
- 새 캠페인 승인 대기
- 긴급 문의 접수
- 시스템 오류 발생

---

## 참고 자료

### 디자인 레퍼런스
- [Ant Design Pro](https://pro.ant.design/)
- [Material-UI Dashboard](https://mui.com/store/previews/minimal-dashboard/)
- [Tailwind UI Admin](https://tailwindui.com/templates/catalyst)

### 기술 문서
- [Next.js Admin Dashboard Tutorial](https://nextjs.org/learn/dashboard-app)
- [shadcn/ui Data Table](https://ui.shadcn.com/docs/components/data-table)
- [React Query Documentation](https://tanstack.com/query/latest)

---

## 업데이트 로그

### 2025-01-18
- 초기 관리자 페이지 계획서 작성
- 데이터 모델 정의
- API 명세 작성
- 구현 로드맵 수립
- 사용자 문의 시스템 통합 추가
  - 사용자 측 문의 페이지 라우트 정의
  - 문의 접점 및 폼 구성 명세
  - 사용자/관리자 문의 API 분리 정의
  - 문의 통계 API 추가

---

*이 문서는 지속적으로 업데이트됩니다.*