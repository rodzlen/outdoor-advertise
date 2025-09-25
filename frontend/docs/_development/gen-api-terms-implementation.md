# 📜 약관 시스템 구현 가이드

## 📅 작성일: 2024-09-25
## 🎯 목적: 약관 동의 및 관리 시스템 구현 가이드

---

## 1. 🏗️ 약관 시스템 아키텍처

### 1.1 약관 타입 및 구조
```typescript
// 약관 타입 (TypeEnumType)
type TermType = 'tos' | 'privacy' | 'marketing'

// 약관 필수/선택 구분
const TERM_CONFIG = {
  tos: { required: true, label: '이용약관' },
  privacy: { required: true, label: '개인정보처리방침' },
  marketing: { required: false, label: '마케팅 정보 수신' }
}
```

### 1.2 약관 플로우
```mermaid
graph TD
    A[회원가입] --> B[약관 목록 조회]
    B --> C[약관 내용 표시]
    C --> D{동의 여부}
    D -->|전체 동의| E[가입 진행]
    D -->|개별 동의| F[필수 약관 체크]
    F -->|완료| E
    F -->|미완료| G[알림 표시]
    E --> H[약관 동의 내역 저장]
```

---

## 2. 📁 약관 관련 파일 구조

```
frontend/src/
├── app/
│   ├── (auth)/
│   │   └── signup/
│   │       └── _components/
│   │           ├── terms-step.tsx      # 약관 동의 스텝
│   │           └── terms-modal.tsx     # 약관 전문 모달
│   ├── terms/
│   │   ├── page.tsx                    # 약관 목록 페이지
│   │   ├── [type]/
│   │   │   └── page.tsx                # 약관 상세 페이지
│   │   └── manage/
│   │       └── page.tsx                # 약관 동의 관리
│   └── admin/
│       └── terms/
│           ├── page.tsx                 # 관리자 약관 목록
│           ├── create/page.tsx          # 약관 생성
│           └── [id]/edit/page.tsx      # 약관 수정
├── components/
│   └── terms/
│       ├── terms-agreement.tsx         # 약관 동의 컴포넌트
│       ├── terms-viewer.tsx             # 약관 뷰어
│       ├── terms-checkbox.tsx          # 약관 체크박스
│       └── terms-list.tsx              # 약관 목록
├── hooks/
│   └── use-terms.ts                    # 약관 관련 커스텀 훅
└── lib/
    └── terms/
        ├── constants.ts                 # 약관 관련 상수
        └── utils.ts                     # 약관 유틸리티
```

---

## 3. 🔧 핵심 구현

### 3.1 약관 동의 컴포넌트

```typescript
// /src/components/terms/terms-agreement.tsx
'use client'

import { useState, useEffect } from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import { Button } from '@/components/ui/button'
import { useUser약관Api } from '@/generated/swagger/User약관/User약관.query'
import type { TermUserType, TypeEnumType } from '@/generated/swagger/@types/data-contracts'

interface TermsAgreementProps {
  onComplete: (agreements: Record<string, boolean>) => void
  initialAgreements?: Record<string, boolean>
}

interface TermConfig {
  type: TypeEnumType
  required: boolean
  label: string
  description: string
}

const TERMS_CONFIG: TermConfig[] = [
  {
    type: 'tos',
    required: true,
    label: '이용약관',
    description: '서비스 이용에 대한 약관입니다'
  },
  {
    type: 'privacy',
    required: true,
    label: '개인정보처리방침',
    description: '개인정보 수집 및 이용에 대한 약관입니다'
  },
  {
    type: 'marketing',
    required: false,
    label: '마케팅 정보 수신',
    description: '이벤트 및 프로모션 정보를 받아보실 수 있습니다'
  }
]

export function TermsAgreement({
  onComplete,
  initialAgreements = {}
}: TermsAgreementProps) {
  const [agreements, setAgreements] = useState<Record<string, boolean>>(initialAgreements)
  const [allChecked, setAllChecked] = useState(false)
  const [terms, setTerms] = useState<TermUserType[]>([])
  const [showModal, setShowModal] = useState<string | null>(null)

  // 약관 목록 조회
  const { data: termsData } = useUser약관Api.v1UsersTermsListRetrieve()

  useEffect(() => {
    if (termsData?.data) {
      setTerms(termsData.data)
    }
  }, [termsData])

  // 전체 동의 체크 상태 업데이트
  useEffect(() => {
    const allTermsChecked = TERMS_CONFIG.every(term =>
      agreements[term.type] === true
    )
    setAllChecked(allTermsChecked)
  }, [agreements])

  // 개별 약관 체크 핸들러
  const handleTermCheck = (type: string, checked: boolean) => {
    setAgreements(prev => ({
      ...prev,
      [type]: checked
    }))
  }

  // 전체 동의 체크 핸들러
  const handleAllCheck = (checked: boolean) => {
    const newAgreements: Record<string, boolean> = {}
    TERMS_CONFIG.forEach(term => {
      newAgreements[term.type] = checked
    })
    setAgreements(newAgreements)
  }

  // 필수 약관 체크 여부 확인
  const isValid = () => {
    return TERMS_CONFIG
      .filter(term => term.required)
      .every(term => agreements[term.type] === true)
  }

  // 약관 상세 보기
  const handleViewTerm = (type: string) => {
    setShowModal(type)
  }

  return (
    <div className="space-y-6">
      {/* 전체 동의 */}
      <div className="border-b pb-4">
        <label className="flex items-center space-x-3 cursor-pointer">
          <Checkbox
            checked={allChecked}
            onCheckedChange={handleAllCheck}
            className="h-5 w-5"
          />
          <span className="text-base font-medium">
            전체 약관에 동의합니다
          </span>
        </label>
      </div>

      {/* 개별 약관 */}
      <div className="space-y-4">
        {TERMS_CONFIG.map(term => (
          <div key={term.type} className="flex items-start justify-between">
            <label className="flex items-start space-x-3 cursor-pointer flex-1">
              <Checkbox
                checked={agreements[term.type] || false}
                onCheckedChange={(checked) =>
                  handleTermCheck(term.type, checked as boolean)
                }
                className="h-5 w-5 mt-0.5"
              />
              <div className="flex-1">
                <div className="flex items-center space-x-2">
                  <span className="text-sm">
                    {term.required && (
                      <span className="text-red-500 mr-1">*</span>
                    )}
                    {term.label}
                  </span>
                  {!term.required && (
                    <span className="text-xs text-gray-500">(선택)</span>
                  )}
                </div>
                <p className="text-xs text-gray-600 mt-1">
                  {term.description}
                </p>
              </div>
            </label>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleViewTerm(term.type)}
              className="text-xs"
            >
              보기
            </Button>
          </div>
        ))}
      </div>

      {/* 동의 버튼 */}
      <Button
        onClick={() => onComplete(agreements)}
        disabled={!isValid()}
        className="w-full"
      >
        동의하고 계속하기
      </Button>

      {/* 약관 상세 모달 */}
      {showModal && (
        <TermsModal
          type={showModal}
          onClose={() => setShowModal(null)}
        />
      )}
    </div>
  )
}
```

### 3.2 약관 뷰어 컴포넌트

```typescript
// /src/components/terms/terms-viewer.tsx
'use client'

import { useEffect, useState } from 'react'
import { useUser약관Api } from '@/generated/swagger/User약관/User약관.query'
import type { TermUserType } from '@/generated/swagger/@types/data-contracts'
import { Button } from '@/components/ui/button'

interface TermsViewerProps {
  type: string
  version?: string
  showActions?: boolean
  onAgree?: () => void
  onDisagree?: () => void
}

export function TermsViewer({
  type,
  version,
  showActions = false,
  onAgree,
  onDisagree
}: TermsViewerProps) {
  const [term, setTerm] = useState<TermUserType | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // 약관 상세 조회
  const { data: termData } = useUser약관Api.v1UsersTermsTypeRetrieve({
    variables: { type }
  })

  useEffect(() => {
    if (termData?.data) {
      setTerm(termData.data)
      setIsLoading(false)
    }
  }, [termData])

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600" />
      </div>
    )
  }

  if (!term) {
    return (
      <div className="text-center py-8 text-gray-500">
        약관 정보를 불러올 수 없습니다.
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 약관 헤더 */}
      <div className="border-b pb-4">
        <h2 className="text-2xl font-bold">
          {getTermLabel(type)}
        </h2>
        <p className="text-sm text-gray-500 mt-1">
          버전: {term.version || '-'} |
          최종 수정일: {formatDate(term.created_at)}
        </p>
      </div>

      {/* 약관 내용 */}
      <div className="prose max-w-none">
        <div
          dangerouslySetInnerHTML={{
            __html: sanitizeHtml(term.content || '')
          }}
        />
      </div>

      {/* 액션 버튼 */}
      {showActions && (
        <div className="flex space-x-4 pt-6 border-t">
          <Button
            variant="outline"
            onClick={onDisagree}
            className="flex-1"
          >
            동의하지 않음
          </Button>
          <Button
            onClick={onAgree}
            className="flex-1"
          >
            동의함
          </Button>
        </div>
      )}
    </div>
  )
}

// 약관 타입별 라벨
function getTermLabel(type: string): string {
  const labels: Record<string, string> = {
    tos: '이용약관',
    privacy: '개인정보처리방침',
    marketing: '마케팅 정보 수신 동의'
  }
  return labels[type] || type
}

// 날짜 포맷
function formatDate(dateString: string | null): string {
  if (!dateString) return '-'
  const date = new Date(dateString)
  return date.toLocaleDateString('ko-KR')
}

// HTML sanitization (DOMPurify 사용 권장)
function sanitizeHtml(html: string): string {
  // 실제 구현 시 DOMPurify 라이브러리 사용
  return html
}
```

### 3.3 회원가입 약관 스텝

```typescript
// /src/app/(auth)/signup/_components/terms-step.tsx
'use client'

import { useState } from 'react'
import { TermsAgreement } from '@/components/terms/terms-agreement'
import { Alert, AlertDescription } from '@/components/ui/alert'

interface TermsStepProps {
  onNext: (agreements: Record<string, boolean>) => void
  onPrev: () => void
}

export function TermsStep({ onNext, onPrev }: TermsStepProps) {
  const [error, setError] = useState<string | null>(null)

  const handleComplete = (agreements: Record<string, boolean>) => {
    // 필수 약관 체크
    if (!agreements.tos || !agreements.privacy) {
      setError('필수 약관에 모두 동의해주세요')
      return
    }

    setError(null)
    onNext(agreements)
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">약관 동의</h2>
        <p className="text-gray-600 mt-2">
          서비스 이용을 위해 약관에 동의해주세요.
        </p>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <TermsAgreement onComplete={handleComplete} />

      <button
        onClick={onPrev}
        className="text-sm text-gray-600 hover:text-gray-800"
      >
        ← 이전으로 돌아가기
      </button>
    </div>
  )
}
```

### 3.4 약관 관리 페이지

```typescript
// /src/app/terms/manage/page.tsx
'use client'

import { useState, useEffect } from 'react'
import { ProtectedRoute } from '@/components/auth/protected-route'
import { useUser약관Api } from '@/generated/swagger/User약관/User약관.query'
import type { UserTermType } from '@/generated/swagger/@types/data-contracts'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/use-toast'

export default function TermsManagePage() {
  const [userTerms, setUserTerms] = useState<UserTermType[]>([])
  const [isLoading, setIsLoading] = useState(false)

  // 사용자 약관 동의 목록 조회
  const { data, refetch } = useUser약관Api.v1UsersTermsAgreedList()

  // 약관 동의/철회 mutation
  const agreeMutation = useUser약관Api.v1UsersTermsAgreeCreateMutation({
    options: {
      onSuccess: () => {
        toast({
          title: '약관 동의가 완료되었습니다',
          variant: 'success'
        })
        refetch()
      },
      onError: () => {
        toast({
          title: '약관 동의 처리 중 오류가 발생했습니다',
          variant: 'destructive'
        })
      }
    }
  })

  const withdrawMutation = useUser약관Api.v1UsersTermsWithdrawCreateMutation({
    options: {
      onSuccess: () => {
        toast({
          title: '약관 동의가 철회되었습니다',
          variant: 'success'
        })
        refetch()
      },
      onError: () => {
        toast({
          title: '약관 철회 처리 중 오류가 발생했습니다',
          variant: 'destructive'
        })
      }
    }
  })

  useEffect(() => {
    if (data?.data) {
      setUserTerms(data.data)
    }
  }, [data])

  // 약관 동의 상태 변경
  const handleTermToggle = async (termId: string, isAgreed: boolean) => {
    setIsLoading(true)
    try {
      if (isAgreed) {
        await withdrawMutation.mutateAsync({ variables: { data: { term_id: termId } } })
      } else {
        await agreeMutation.mutateAsync({ variables: { data: { term_id: termId } } })
      }
    } finally {
      setIsLoading(false)
    }
  }

  // 약관 타입별 필수 여부
  const isRequired = (type: string) => {
    return type === 'tos' || type === 'privacy'
  }

  return (
    <ProtectedRoute>
      <div className="container max-w-4xl mx-auto py-8">
        <h1 className="text-3xl font-bold mb-8">약관 동의 관리</h1>

        <div className="space-y-6">
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <p className="text-sm text-yellow-800">
              필수 약관의 동의를 철회하시면 서비스 이용이 제한될 수 있습니다.
            </p>
          </div>

          <div className="space-y-4">
            {userTerms.map((userTerm) => (
              <div
                key={userTerm.id}
                className="border rounded-lg p-6 flex items-center justify-between"
              >
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <h3 className="font-medium">
                      {getTermLabel(userTerm.term.type)}
                    </h3>
                    {isRequired(userTerm.term.type) && (
                      <span className="text-xs bg-red-100 text-red-800 px-2 py-0.5 rounded">
                        필수
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 mt-1">
                    동의일시: {formatDate(userTerm.agreed_at)}
                  </p>
                </div>

                <div className="flex items-center space-x-4">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => window.open(`/terms/${userTerm.term.type}`, '_blank')}
                  >
                    약관 보기
                  </Button>
                  <Switch
                    checked={true}
                    disabled={isRequired(userTerm.term.type) || isLoading}
                    onCheckedChange={() => handleTermToggle(userTerm.term.id, true)}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </ProtectedRoute>
  )
}

function getTermLabel(type: string): string {
  const labels: Record<string, string> = {
    tos: '이용약관',
    privacy: '개인정보처리방침',
    marketing: '마케팅 정보 수신 동의'
  }
  return labels[type] || type
}

function formatDate(dateString: string): string {
  const date = new Date(dateString)
  return date.toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}
```

### 3.5 약관 관련 훅

```typescript
// /src/hooks/use-terms.ts
import { useState, useCallback } from 'react'
import { useUser약관Api } from '@/generated/swagger/User약관/User약관.query'
import type { TypeEnumType } from '@/generated/swagger/@types/data-contracts'

export function useTermsAgreement() {
  const [agreements, setAgreements] = useState<Record<string, boolean>>({})

  const agreeMutation = useUser약관Api.v1UsersTermsAgreeCreateMutation()
  const withdrawMutation = useUser약관Api.v1UsersTermsWithdrawCreateMutation()

  // 약관 동의
  const agreeToTerm = useCallback(async (termId: string) => {
    await agreeMutation.mutateAsync({
      variables: {
        data: { term_id: termId }
      }
    })
    setAgreements(prev => ({ ...prev, [termId]: true }))
  }, [agreeMutation])

  // 약관 철회
  const withdrawTerm = useCallback(async (termId: string) => {
    await withdrawMutation.mutateAsync({
      variables: {
        data: { term_id: termId }
      }
    })
    setAgreements(prev => ({ ...prev, [termId]: false }))
  }, [withdrawMutation])

  // 일괄 동의
  const agreeToMultiple = useCallback(async (termIds: string[]) => {
    await Promise.all(termIds.map(id => agreeToTerm(id)))
  }, [agreeToTerm])

  return {
    agreements,
    agreeToTerm,
    withdrawTerm,
    agreeToMultiple,
    isLoading: agreeMutation.isLoading || withdrawMutation.isLoading
  }
}

// 약관 타입별 정보 반환
export function useTermInfo(type: TypeEnumType) {
  const configs = {
    tos: {
      label: '이용약관',
      required: true,
      description: '서비스 이용에 대한 전반적인 약관입니다.'
    },
    privacy: {
      label: '개인정보처리방침',
      required: true,
      description: '개인정보 수집 및 이용에 관한 약관입니다.'
    },
    marketing: {
      label: '마케팅 정보 수신',
      required: false,
      description: '프로모션 및 이벤트 정보를 받아보실 수 있습니다.'
    }
  }

  return configs[type] || null
}
```

---

## 4. 🎯 구현 체크리스트

### Phase 1: 약관 기본 기능
- [ ] 약관 타입 정의 및 상수 설정
- [ ] 약관 조회 API 연동
- [ ] 약관 뷰어 컴포넌트
- [ ] 약관 동의 체크박스 컴포넌트

### Phase 2: 회원가입 약관
- [ ] 약관 동의 스텝 구현
- [ ] 전체 동의 기능
- [ ] 필수/선택 약관 구분
- [ ] 약관 상세보기 모달
- [ ] 약관 동의 데이터 전달

### Phase 3: 약관 관리
- [ ] 약관 동의 목록 페이지
- [ ] 약관 동의/철회 기능
- [ ] 약관 히스토리 조회
- [ ] 약관 버전 관리

### Phase 4: 관리자 기능
- [ ] 약관 CRUD 페이지
- [ ] 약관 편집기
- [ ] 약관 버전 생성
- [ ] 약관 활성/비활성 관리

---

## 5. 🧪 테스트 시나리오

### 약관 동의 테스트
1. 전체 동의 체크 시 모든 약관 선택
2. 필수 약관만 선택 시 진행 가능
3. 필수 약관 미선택 시 에러 표시
4. 약관 상세 보기 기능

### 약관 관리 테스트
1. 약관 동의 목록 조회
2. 선택 약관 철회
3. 필수 약관 철회 제한
4. 약관 재동의 기능

---

## 6. 📝 주의사항

### UX 고려사항
- 약관 내용이 길어질 수 있으므로 스크롤 가능하게 구현
- 약관 동의 상태를 명확히 표시
- 필수/선택 약관을 시각적으로 구분
- 약관 철회 시 서비스 제한 사항 안내

### 법적 고려사항
- 약관 동의 일시 정확히 기록
- 약관 버전 관리 철저히
- 약관 변경 시 재동의 프로세스
- 동의 철회 기능 필수 구현

### 성능 최적화
- 약관 내용 캐싱
- 긴 약관 내용 lazy loading
- 약관 동의 상태 로컬 저장