'use client'

import React, { useState } from 'react'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Clock, ArrowLeft, AlertCircle, ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useRouter } from 'next/navigation'
import { TermsViewer } from '@/components/terms/TermsViewer'
import type { Terms, TermsVersion } from '@/types/entities/terms'
import { useV1UsersTermsRetrieveQuery } from '@/generated/swagger/UsersTerms/UsersTerms.query'
import { mapApiTermsToVersions, TERMS_TYPES } from '@/utils/terms-mapper'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export default function TermsPage() {
  const router = useRouter()
  const [selectedVersion, setSelectedVersion] = useState<string>('')

  // API 호출
  const {
    data: apiResponse,
    isLoading,
    error,
    refetch,
  } = useV1UsersTermsRetrieveQuery({
    variables: {
      termType: TERMS_TYPES.TOS,
    },
  })

  // API 응답을 UI 타입으로 변환
  const termsVersions = apiResponse ? mapApiTermsToVersions(apiResponse, TERMS_TYPES.TOS) : []
  
  // 선택된 버전 또는 기본 활성 버전 결정
  const activeTerms = selectedVersion 
    ? termsVersions.find(t => t.version === selectedVersion)
    : termsVersions.find((t) => t.isActive) || termsVersions[0]

  // 🐞 디버깅 로그
  console.log('🔍 [selectedVersion]:', selectedVersion)
  console.log('🔍 [activeTerms]:', activeTerms)
  console.log('🔍 [termsVersions]:', termsVersions)
  
  // 첫 로딩 시 기본 버전 설정
  React.useEffect(() => {
    if (!selectedVersion && termsVersions.length > 0) {
      const defaultVersion = termsVersions.find(t => t.isActive) || termsVersions[0]
      if (defaultVersion) {
        setSelectedVersion(defaultVersion.version)
      }
    }
  }, [termsVersions, selectedVersion])

  // 기본 콘텐츠 (API에서 콘텐츠가 없는 경우)
  const defaultTermsContent = JSON.stringify({
    type: 'doc',
    content: [
      {
        type: 'heading',
        attrs: { level: 1 },
        content: [{ type: 'text', text: '이용약관' }],
      },
      {
        type: 'paragraph',
        content: [{ type: 'text', text: '약관 내용이 준비 중입니다.' }],
      },
    ],
  })

  // Terms 객체 구성 (API 응답에서 content 추출)
  const terms: Terms | null = React.useMemo(() => {
    console.log('🔍 [useMemo] activeTerms changed:', activeTerms)
    
    if (!activeTerms || !apiResponse?.terms?.length) return null
    
    const versionToFind = activeTerms.version.replace('v', '')
    const selectedTermData = apiResponse.terms.find(
      (t) => t.version === versionToFind
    )
    
    console.log('🔍 [useMemo] versionToFind:', versionToFind)
    console.log('🔍 [useMemo] selectedTermData:', selectedTermData)
    console.log('🔍 [useMemo] selectedTermData content:', selectedTermData?.content)
    
    return {
      id: activeTerms.id,
      version: activeTerms.version,
      title: activeTerms.title,
      content: selectedTermData?.content || defaultTermsContent,
      isActive: activeTerms.isActive,
      createdAt: activeTerms.createdAt,
      updatedAt: selectedTermData?.adjust_at || selectedTermData?.created_at || activeTerms.createdAt,
      createdBy: activeTerms.createdBy,
    }
  }, [activeTerms, apiResponse, defaultTermsContent])

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
  }

  if (isLoading) {
    return (
      <div className="mx-[-20px] -mb-28 min-h-screen bg-gray-50 sm:mx-[-80px]">
        <div className="container mx-auto px-4 py-8">
          <div className="flex min-h-[400px] items-center justify-center">
            <div className="text-center">
              <div className="border-brand-primary mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-b-2"></div>
              <p className="text-gray-500">약관을 불러오는 중...</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="mx-[-20px] -mb-28 min-h-screen bg-gray-50 sm:mx-[-80px]">
        <div className="container mx-auto px-4 py-8">
          <div className="flex min-h-[400px] items-center justify-center">
            <div className="text-center">
              <AlertCircle className="mx-auto mb-4 h-12 w-12 text-red-400" />
              <h3 className="mb-2 text-lg font-medium">약관을 불러올 수 없습니다</h3>
              <p className="mb-6 text-gray-500">
                서버 연결에 문제가 발생했습니다. 잠시 후 다시 시도해주세요.
              </p>
              <div className="flex justify-center gap-2">
                <Button onClick={() => refetch()} variant="outline">
                  다시 시도
                </Button>
                <Button variant="outline" onClick={() => router.back()}>
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  돌아가기
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!terms) {
    return (
      <div className="mx-[-20px] -mb-28 min-h-screen bg-gray-50 sm:mx-[-80px]">
        <div className="container mx-auto px-4 py-8">
          <div className="flex min-h-[400px] items-center justify-center">
            <div className="text-center">
              <p className="mb-4 text-gray-500">이용약관을 찾을 수 없습니다.</p>
              <Button variant="outline" onClick={() => router.back()}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                돌아가기
              </Button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-[-20px] -mb-28 min-h-screen bg-gray-50 sm:mx-[-80px]">
      <div className="container mx-auto px-4 py-8">
        <div className="mx-auto max-w-4xl">
          {/* 헤더 */}
          <div className="mb-8 text-center">
            <Button variant="ghost" onClick={() => router.back()} className="mb-4 self-start">
              <ArrowLeft className="mr-2 h-4 w-4" />
              돌아가기
            </Button>

            <h1 className="mb-4 text-3xl font-bold text-gray-900">{terms.title}</h1>

            <div className="flex flex-col items-center gap-4">
              {/* 버전 선택 */}
              {termsVersions.length > 1 && (
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-gray-700">버전 선택:</span>
                  <Select value={selectedVersion} onValueChange={setSelectedVersion}>
                    <SelectTrigger className="w-32">
                      <SelectValue placeholder="버전 선택" />
                    </SelectTrigger>
                    <SelectContent>
                      {termsVersions.map((version) => (
                        <SelectItem key={version.id} value={version.version}>
                          <div className="flex items-center gap-2">
                            {version.version}
                            {version.isActive && (
                              <Badge variant="default" className="text-xs">최신</Badge>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* 버전 정보 */}
              <div className="flex items-center gap-4 text-sm text-gray-500">
                <div className="flex items-center gap-1">
                  <Badge variant="secondary">{terms.version}</Badge>
                  {activeTerms?.isActive && (
                    <Badge variant="default" className="ml-1 text-xs">최신</Badge>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  <span>적용일: {formatDate(terms.updatedAt)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* 약관 내용 */}
          <Card className="bg-white p-8 shadow-sm">
            <TermsViewer content={terms.content} />
          </Card>

          {/* 푸터 정보 */}
          <div className="mt-8 text-center text-sm text-gray-500">
            <p>
              문의사항이 있으시면{' '}
              <a href="mailto:contact@adrover.com" className="text-brand-primary hover:underline">
                contact@adrover.com
              </a>
              으로 연락주세요.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
