# 👨‍💼 관리자 기능 구현 가이드

## 📅 작성일: 2024-09-25
## 🎯 목적: 관리자 대시보드 및 관리 기능 구현 가이드

---

## 1. 🏗️ 관리자 시스템 아키텍처

### 1.1 권한 체계
```typescript
// Role 기반 접근 제어
type UserRole = 'user' | 'admin'

// 권한별 접근 가능 기능
const ROLE_PERMISSIONS = {
  user: ['profile', 'terms', 'campaigns'],
  admin: ['profile', 'terms', 'campaigns', 'admin_dashboard', 'user_management', 'terms_management']
}
```

### 1.2 관리자 플로우
```mermaid
graph TD
    A[로그인] --> B{역할 확인}
    B -->|Admin| C[관리자 대시보드]
    B -->|User| D[일반 홈페이지]
    C --> E[사용자 관리]
    C --> F[약관 관리]
    C --> G[미디어 카테고리 관리]
    E --> H[목록 조회/수정/삭제]
    F --> I[약관 CRUD]
    G --> J[카테고리 관리]
```

---

## 2. 📁 관리자 기능 파일 구조

```
frontend/src/
├── app/
│   └── admin/
│       ├── layout.tsx                  # 관리자 레이아웃
│       ├── page.tsx                    # 대시보드 메인
│       ├── users/
│       │   ├── page.tsx                # 사용자 목록
│       │   └── [id]/
│       │       ├── page.tsx            # 사용자 상세
│       │       └── edit/page.tsx       # 사용자 수정
│       ├── terms/
│       │   ├── page.tsx                # 약관 목록
│       │   ├── create/page.tsx         # 약관 생성
│       │   └── [id]/
│       │       └── edit/page.tsx       # 약관 수정
│       └── media/
│           └── categories/
│               ├── page.tsx            # 카테고리 목록
│               └── create/page.tsx     # 카테고리 생성
├── components/
│   └── admin/
│       ├── admin-guard.tsx            # 관리자 권한 체크
│       ├── admin-sidebar.tsx          # 관리자 사이드바
│       ├── admin-header.tsx           # 관리자 헤더
│       ├── dashboard/
│       │   ├── stats-card.tsx         # 통계 카드
│       │   └── recent-users.tsx       # 최근 가입 사용자
│       ├── users/
│       │   ├── user-table.tsx         # 사용자 테이블
│       │   └── user-filter.tsx        # 사용자 필터
│       └── terms/
│           ├── terms-table.tsx        # 약관 테이블
│           └── terms-editor.tsx       # 약관 편집기
├── hooks/
│   └── use-admin.ts                   # 관리자 관련 훅
└── lib/
    └── admin/
        ├── constants.ts                # 관리자 상수
        └── permissions.ts              # 권한 관리
```

---

## 3. 🔧 핵심 구현

### 3.1 관리자 권한 체크 컴포넌트

```typescript
// /src/components/admin/admin-guard.tsx
'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/stores/auth-store'
import { admin사용자Api } from '@/generated/swagger/Admin사용자/Admin사용자.query'

interface AdminGuardProps {
  children: React.ReactNode
  requiredPermission?: string
}

export function AdminGuard({ children, requiredPermission }: AdminGuardProps) {
  const router = useRouter()
  const { user, isAuthenticated } = useAuthStore()
  const [isAdmin, setIsAdmin] = useState(false)
  const [isChecking, setIsChecking] = useState(true)

  useEffect(() => {
    const checkAdminAccess = async () => {
      // 인증되지 않은 경우
      if (!isAuthenticated || !user) {
        router.push('/login')
        return
      }

      try {
        // 관리자 API 호출로 권한 확인
        // 실제 구현 시 user의 role 필드나 별도 API 활용
        const response = await admin사용자Api.v1AdminUsersListRetrieve({
          variables: { limit: 1 }
        })

        // API 호출이 성공하면 관리자
        setIsAdmin(true)
      } catch (error) {
        // 403 에러면 권한 없음
        console.error('Admin access denied:', error)
        router.push('/unauthorized')
      } finally {
        setIsChecking(false)
      }
    }

    checkAdminAccess()
  }, [isAuthenticated, user, router])

  if (isChecking) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600" />
      </div>
    )
  }

  if (!isAdmin) {
    return null
  }

  return <>{children}</>
}
```

### 3.2 관리자 레이아웃

```typescript
// /src/app/admin/layout.tsx
import { AdminGuard } from '@/components/admin/admin-guard'
import { AdminSidebar } from '@/components/admin/admin-sidebar'
import { AdminHeader } from '@/components/admin/admin-header'

export default function AdminLayout({
  children
}: {
  children: React.ReactNode
}) {
  return (
    <AdminGuard>
      <div className="flex h-screen bg-gray-50">
        {/* 사이드바 */}
        <AdminSidebar />

        {/* 메인 콘텐츠 */}
        <div className="flex-1 flex flex-col">
          <AdminHeader />
          <main className="flex-1 overflow-y-auto p-6">
            {children}
          </main>
        </div>
      </div>
    </AdminGuard>
  )
}
```

### 3.3 관리자 사이드바

```typescript
// /src/components/admin/admin-sidebar.tsx
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Users,
  FileText,
  Image,
  Settings,
  LogOut
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'

const menuItems = [
  {
    href: '/admin',
    label: '대시보드',
    icon: LayoutDashboard
  },
  {
    href: '/admin/users',
    label: '사용자 관리',
    icon: Users
  },
  {
    href: '/admin/terms',
    label: '약관 관리',
    icon: FileText
  },
  {
    href: '/admin/media/categories',
    label: '카테고리 관리',
    icon: Image
  },
  {
    href: '/admin/settings',
    label: '설정',
    icon: Settings
  }
]

export function AdminSidebar() {
  const pathname = usePathname()
  const { logout } = useAuthStore()

  return (
    <div className="w-64 bg-white border-r flex flex-col">
      {/* 로고 */}
      <div className="h-16 flex items-center px-6 border-b">
        <h1 className="text-xl font-bold text-purple-600">
          Adrover Admin
        </h1>
      </div>

      {/* 메뉴 */}
      <nav className="flex-1 py-4">
        {menuItems.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href ||
                          pathname.startsWith(`${item.href}/`)

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center space-x-3 px-6 py-3 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-purple-50 text-purple-600 border-r-2 border-purple-600'
                  : 'text-gray-700 hover:bg-gray-50'
              )}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </nav>

      {/* 로그아웃 */}
      <div className="p-4 border-t">
        <button
          onClick={logout}
          className="flex items-center space-x-3 px-2 py-2 text-sm text-gray-700 hover:text-red-600 transition-colors w-full"
        >
          <LogOut className="w-5 h-5" />
          <span>로그아웃</span>
        </button>
      </div>
    </div>
  )
}
```

### 3.4 관리자 대시보드

```typescript
// /src/app/admin/page.tsx
'use client'

import { useEffect, useState } from 'react'
import { StatsCard } from '@/components/admin/dashboard/stats-card'
import { RecentUsers } from '@/components/admin/dashboard/recent-users'
import { admin사용자Api } from '@/generated/swagger/Admin사용자/Admin사용자.query'
import { admin약관Api } from '@/generated/swagger/Admin약관/Admin약관.query'
import { Users, FileText, TrendingUp, Activity } from 'lucide-react'

interface DashboardStats {
  totalUsers: number
  newUsersToday: number
  totalTerms: number
  activeTerms: number
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    newUsersToday: 0,
    totalTerms: 0,
    activeTerms: 0
  })

  // 통계 데이터 조회
  useEffect(() => {
    const fetchStats = async () => {
      try {
        // 사용자 통계
        const usersResponse = await admin사용자Api.v1AdminUsersListRetrieve({
          variables: { limit: 1 }
        })

        // 약관 통계
        const termsResponse = await admin약관Api.v1AdminTermsList({
          variables: { limit: 1 }
        })

        setStats({
          totalUsers: usersResponse.data?.count || 0,
          newUsersToday: 0, // 실제 구현 시 오늘 가입한 사용자 수 계산
          totalTerms: termsResponse.data?.count || 0,
          activeTerms: 3 // 실제 구현 시 활성 약관 수 계산
        })
      } catch (error) {
        console.error('Failed to fetch dashboard stats:', error)
      }
    }

    fetchStats()
  }, [])

  return (
    <div className="space-y-6">
      {/* 헤더 */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">대시보드</h1>
        <p className="text-gray-600">관리자 대시보드에 오신 것을 환영합니다.</p>
      </div>

      {/* 통계 카드 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title="전체 사용자"
          value={stats.totalUsers.toLocaleString()}
          icon={Users}
          trend="+12%"
          trendUp={true}
        />
        <StatsCard
          title="오늘 가입"
          value={stats.newUsersToday.toLocaleString()}
          icon={TrendingUp}
          trend="+5%"
          trendUp={true}
        />
        <StatsCard
          title="전체 약관"
          value={stats.totalTerms.toLocaleString()}
          icon={FileText}
        />
        <StatsCard
          title="활성 약관"
          value={stats.activeTerms.toLocaleString()}
          icon={Activity}
        />
      </div>

      {/* 최근 가입 사용자 */}
      <RecentUsers />
    </div>
  )
}
```

### 3.5 사용자 관리 페이지

```typescript
// /src/app/admin/users/page.tsx
'use client'

import { useState, useEffect } from 'react'
import { UserTable } from '@/components/admin/users/user-table'
import { UserFilter } from '@/components/admin/users/user-filter'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAdmin사용자Api } from '@/generated/swagger/Admin사용자/Admin사용자.query'
import type { AdminUserType } from '@/generated/swagger/@types/data-contracts'
import { Search, Download } from 'lucide-react'

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserType[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const pageSize = 20

  // 사용자 목록 조회
  const { data, isLoading, refetch } = useAdmin사용자Api.v1AdminUsersListRetrieve({
    variables: {
      limit: pageSize,
      offset: (currentPage - 1) * pageSize,
      search: searchTerm || undefined
    }
  })

  useEffect(() => {
    if (data?.data) {
      setUsers(data.data.results)
      setTotalCount(data.data.count)
    }
  }, [data])

  // 검색 핸들러
  const handleSearch = () => {
    setCurrentPage(1)
    refetch()
  }

  // 사용자 삭제
  const handleDeleteUser = async (userId: string) => {
    if (!confirm('정말로 이 사용자를 삭제하시겠습니까?')) return

    try {
      // 삭제 API 호출
      // await admin사용자Api.v1AdminUsersDeleteDestroy({ variables: { id: userId } })
      refetch()
    } catch (error) {
      console.error('Failed to delete user:', error)
    }
  }

  // CSV 내보내기
  const handleExport = () => {
    // CSV 내보내기 로직
    console.log('Export users to CSV')
  }

  const totalPages = Math.ceil(totalCount / pageSize)

  return (
    <div className="space-y-6">
      {/* 헤더 */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">사용자 관리</h1>
          <p className="text-gray-600">총 {totalCount}명의 사용자</p>
        </div>
        <Button onClick={handleExport}>
          <Download className="w-4 h-4 mr-2" />
          내보내기
        </Button>
      </div>

      {/* 검색 및 필터 */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex space-x-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
              <Input
                placeholder="이메일, 이름, 회사명으로 검색"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                className="pl-10"
              />
            </div>
          </div>
          <Button onClick={handleSearch}>검색</Button>
        </div>

        <UserFilter onFilterChange={(filters) => {
          // 필터 적용 로직
          console.log('Apply filters:', filters)
        }} />
      </div>

      {/* 사용자 테이블 */}
      <div className="bg-white rounded-lg shadow">
        <UserTable
          users={users}
          isLoading={isLoading}
          onDelete={handleDeleteUser}
        />

        {/* 페이지네이션 */}
        {totalPages > 1 && (
          <div className="flex justify-center items-center space-x-2 p-4 border-t">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
            >
              이전
            </Button>

            <span className="text-sm text-gray-600">
              {currentPage} / {totalPages}
            </span>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
            >
              다음
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
```

### 3.6 약관 관리 페이지

```typescript
// /src/app/admin/terms/page.tsx
'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { TermsTable } from '@/components/admin/terms/terms-table'
import { useAdmin약관Api } from '@/generated/swagger/Admin약관/Admin약관.query'
import type { TermAdminType } from '@/generated/swagger/@types/data-contracts'
import { Plus } from 'lucide-react'

export default function AdminTermsPage() {
  const router = useRouter()
  const [terms, setTerms] = useState<TermAdminType[]>([])

  // 약관 목록 조회
  const { data, isLoading, refetch } = useAdmin약관Api.v1AdminTermsListRetrieve()

  // 약관 삭제 mutation
  const deleteMutation = useAdmin약관Api.v1AdminTermsDestroyMutation({
    options: {
      onSuccess: () => {
        refetch()
      }
    }
  })

  useEffect(() => {
    if (data?.data) {
      setTerms(data.data.results)
    }
  }, [data])

  // 약관 삭제
  const handleDelete = async (termId: string) => {
    if (!confirm('정말로 이 약관을 삭제하시겠습니까?')) return

    await deleteMutation.mutateAsync({
      variables: { id: termId }
    })
  }

  return (
    <div className="space-y-6">
      {/* 헤더 */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">약관 관리</h1>
          <p className="text-gray-600">서비스 약관을 관리합니다.</p>
        </div>
        <Button onClick={() => router.push('/admin/terms/create')}>
          <Plus className="w-4 h-4 mr-2" />
          새 약관 추가
        </Button>
      </div>

      {/* 약관 테이블 */}
      <div className="bg-white rounded-lg shadow">
        <TermsTable
          terms={terms}
          isLoading={isLoading}
          onEdit={(termId) => router.push(`/admin/terms/${termId}/edit`)}
          onDelete={handleDelete}
        />
      </div>
    </div>
  )
}
```

### 3.7 약관 편집기

```typescript
// /src/components/admin/terms/terms-editor.tsx
'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { TypeEnumType } from '@/generated/swagger/@types/data-contracts'

const termSchema = z.object({
  type: z.enum(['tos', 'privacy', 'marketing']),
  version: z.string().min(1, '버전을 입력해주세요'),
  content: z.string().min(1, '약관 내용을 입력해주세요')
})

type TermFormData = z.infer<typeof termSchema>

interface TermsEditorProps {
  initialData?: TermFormData
  onSubmit: (data: TermFormData) => Promise<void>
  onCancel: () => void
}

export function TermsEditor({
  initialData,
  onSubmit,
  onCancel
}: TermsEditorProps) {
  const [isPreview, setIsPreview] = useState(false)

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting }
  } = useForm<TermFormData>({
    resolver: zodResolver(termSchema),
    defaultValues: initialData
  })

  const content = watch('content')

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* 약관 타입 */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          약관 타입
        </label>
        <Select
          defaultValue={initialData?.type}
          onValueChange={(value) => setValue('type', value as TypeEnumType)}
        >
          <SelectTrigger>
            <SelectValue placeholder="약관 타입을 선택하세요" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="tos">이용약관</SelectItem>
            <SelectItem value="privacy">개인정보처리방침</SelectItem>
            <SelectItem value="marketing">마케팅 정보 수신</SelectItem>
          </SelectContent>
        </Select>
        {errors.type && (
          <p className="mt-1 text-sm text-red-600">{errors.type.message}</p>
        )}
      </div>

      {/* 버전 */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          버전
        </label>
        <Input
          {...register('version')}
          placeholder="예: 1.0.0"
        />
        {errors.version && (
          <p className="mt-1 text-sm text-red-600">{errors.version.message}</p>
        )}
      </div>

      {/* 약관 내용 */}
      <div>
        <div className="flex justify-between items-center mb-2">
          <label className="block text-sm font-medium text-gray-700">
            약관 내용
          </label>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setIsPreview(!isPreview)}
          >
            {isPreview ? '편집' : '미리보기'}
          </Button>
        </div>

        {isPreview ? (
          <div className="border rounded-lg p-4 min-h-[400px] bg-gray-50">
            <div
              className="prose max-w-none"
              dangerouslySetInnerHTML={{ __html: content || '' }}
            />
          </div>
        ) : (
          <Textarea
            {...register('content')}
            rows={20}
            placeholder="약관 내용을 입력하세요. HTML 태그를 사용할 수 있습니다."
            className="font-mono text-sm"
          />
        )}
        {errors.content && (
          <p className="mt-1 text-sm text-red-600">{errors.content.message}</p>
        )}
      </div>

      {/* 액션 버튼 */}
      <div className="flex justify-end space-x-4">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          취소
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? '저장 중...' : '저장'}
        </Button>
      </div>
    </form>
  )
}
```

---

## 4. 🎯 구현 체크리스트

### Phase 1: 관리자 인증 및 레이아웃
- [ ] 관리자 권한 체크 컴포넌트
- [ ] 관리자 레이아웃 구성
- [ ] 사이드바 네비게이션
- [ ] 관리자 헤더

### Phase 2: 대시보드
- [ ] 통계 카드 컴포넌트
- [ ] 최근 활동 위젯
- [ ] 차트 및 그래프
- [ ] 실시간 업데이트

### Phase 3: 사용자 관리
- [ ] 사용자 목록 테이블
- [ ] 검색 및 필터
- [ ] 페이지네이션
- [ ] 사용자 상세 조회
- [ ] 사용자 정보 수정
- [ ] 일괄 작업 기능

### Phase 4: 약관 관리
- [ ] 약관 목록 관리
- [ ] 약관 생성 폼
- [ ] 약관 편집기
- [ ] 버전 관리
- [ ] 약관 미리보기

### Phase 5: 미디어 카테고리 관리
- [ ] 카테고리 목록
- [ ] 카테고리 생성/수정
- [ ] 카테고리 삭제
- [ ] 순서 변경

---

## 5. 🧪 테스트 시나리오

### 권한 테스트
1. 일반 사용자 접근 차단
2. 관리자 권한 확인
3. 권한별 메뉴 표시

### 사용자 관리 테스트
1. 사용자 목록 조회
2. 검색 및 필터링
3. 사용자 정보 수정
4. 사용자 삭제

### 약관 관리 테스트
1. 약관 CRUD 작업
2. 버전 관리
3. 약관 활성화/비활성화

---

## 6. 🔒 보안 고려사항

### 권한 관리
- 모든 관리자 페이지에 권한 체크 필수
- API 레벨에서도 권한 검증
- 민감한 정보 마스킹 처리

### 감사 로그
- 모든 관리자 작업 로깅
- 변경 이력 추적
- IP 주소 및 타임스탬프 기록

### 데이터 보호
- 사용자 개인정보 암호화
- 삭제 작업 시 확인 절차
- 백업 및 복구 절차

---

## 7. 📈 성능 최적화

### 페이지네이션
- 서버 사이드 페이지네이션
- 가상 스크롤링 고려
- 캐싱 전략 적용

### 검색 최적화
- 디바운싱 적용
- 인덱싱 활용
- 검색 결과 캐싱

### 대시보드 최적화
- 통계 데이터 캐싱
- 증분 업데이트
- WebSocket 실시간 업데이트