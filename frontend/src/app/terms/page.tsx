'use client'

import React from 'react'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Clock, ArrowLeft, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useRouter } from 'next/navigation'
import { TermsViewer } from '@/components/terms/TermsViewer'
import type { Terms } from '@/types/entities/terms'
import { useV1UsersTermsRetrieveQuery } from '@/generated/swagger/UsersTerms/UsersTerms.query'
import { mapApiTermsToVersions, TERMS_TYPES } from '@/utils/terms-mapper'

export default function TermsPage() {
  const router = useRouter()
  
  // API 호출
  const { 
    data: apiResponse, 
    isLoading, 
    error,
    refetch 
  } = useV1UsersTermsRetrieveQuery({
    variables: { 
      termType: TERMS_TYPES.TOS 
    }
  })
  
  // API 응답을 UI 타입으로 변환
  const termsVersions = apiResponse ? mapApiTermsToVersions(apiResponse, TERMS_TYPES.TOS) : []
  const activeTerms = termsVersions.find(t => t.isActive) || termsVersions[0] // 첫 번째를 활성으로 가정
  
  // 기본 콘텐츠 (API에서 콘텐츠가 없는 경우)
  const defaultTermsContent = JSON.stringify({
    type: "doc",
    content: [
      {
        type: "heading",
        attrs: { level: 1 },
        content: [{ type: "text", text: "이용약관" }]
      },
      {
        type: "paragraph",
        content: [{ type: "text", text: "약관 내용이 준비 중입니다." }]
      }
    ]
  })
  
  // Terms 객체 구성 (API 응답에서 content 추출)
  const terms: Terms | null = activeTerms && apiResponse?.terms?.length ? {
    id: activeTerms.id,
    version: activeTerms.version,
    title: activeTerms.title,
    content: apiResponse.terms.find(t => t.version === activeTerms.version.replace('v', ''))?.content || defaultTermsContent,
    isActive: activeTerms.isActive,
    createdAt: activeTerms.createdAt,
    updatedAt: activeTerms.createdAt,
    createdBy: activeTerms.createdBy
  } : null

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    })
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-primary mx-auto mb-4"></div>
              <p className="text-gray-500">약관을 불러오는 중...</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="text-center">
              <AlertCircle className="h-12 w-12 mx-auto mb-4 text-red-400" />
              <h3 className="text-lg font-medium mb-2">약관을 불러올 수 없습니다</h3>
              <p className="text-gray-500 mb-6">
                서버 연결에 문제가 발생했습니다. 잠시 후 다시 시도해주세요.
              </p>
              <div className="flex gap-2 justify-center">
                <Button onClick={() => refetch()} variant="outline">
                  다시 시도
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => router.back()}
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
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
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="text-center">
              <p className="text-gray-500 mb-4">이용약관을 찾을 수 없습니다.</p>
              <Button 
                variant="outline" 
                onClick={() => router.back()}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                돌아가기
              </Button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* 헤더 */}
          <div className="mb-8 text-center">
            <Button 
              variant="ghost" 
              onClick={() => router.back()}
              className="mb-4 self-start"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              돌아가기
            </Button>
            
            <h1 className="text-3xl font-bold text-gray-900 mb-4">{terms.title}</h1>
            
            <div className="flex items-center justify-center gap-4 text-sm text-gray-500">
              <div className="flex items-center gap-1">
                <Badge variant="secondary">{terms.version}</Badge>
              </div>
              <div className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                <span>최종 업데이트: {formatDate(terms.updatedAt)}</span>
              </div>
            </div>
          </div>

          {/* 약관 내용 */}
          <Card className="p-8 bg-white shadow-sm">
            <TermsViewer content={terms.content} />
          </Card>

          {/* 푸터 정보 */}
          <div className="mt-8 text-center text-sm text-gray-500">
            <p>
              문의사항이 있으시면{' '}
              <a 
                href="mailto:contact@adrover.com" 
                className="text-brand-primary hover:underline"
              >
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