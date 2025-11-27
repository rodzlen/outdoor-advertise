'use client'

import React, { useMemo } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { ArrowLeft, Clock, User, FileText, Loader2, AlertCircle } from 'lucide-react'
import { TermsViewer } from '@/components/terms/TermsViewer'
import { useV1AdminsTermsRetrieveQuery } from '@/generated/swagger/AdminsTerms/AdminsTerms.query'
import { mapApiTermsToVersions, mapApiTermToTerms, getTermsTypeName, TERMS_TYPES } from '@/utils/terms-mapper'

export default function ViewTermsPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  
  // URL에서 약관 타입과 버전 정보 추출
  const termType = searchParams.get('type') || TERMS_TYPES.TOS
  const targetVersion = searchParams.get('version')
  
  // API 호출
  const { 
    data: apiResponse, 
    isLoading, 
    error 
  } = useV1AdminsTermsRetrieveQuery({
    variables: { 
      termType: termType
    }
  })
  
  // API 응답에서 특정 약관 찾기
  const terms = useMemo(() => {
    if (!apiResponse?.terms) return null
    
    // 최신순으로 정렬
    const sortedTerms = apiResponse.terms
      .filter(term => Boolean(term.version && term.created_at))
      .sort((a, b) => new Date(b.created_at!).getTime() - new Date(a.created_at!).getTime())
    
    // version 파라미터로 특정 버전 찾기
    const foundApiTerm = apiResponse.terms.find(term => 
      targetVersion && term.version === targetVersion.replace('v', '')
    )
    
    if (!foundApiTerm || !targetVersion) return null
    
    // 최신 버전인지 확인
    const isLatest = sortedTerms[0]?.version === foundApiTerm.version
    
    // API 응답을 Terms 타입으로 변환 (content 포함)
    const convertedTerms = mapApiTermToTerms(foundApiTerm, termType, `${termType}_${foundApiTerm.version}`)
    convertedTerms.isActive = isLatest
    
    return convertedTerms
  }, [apiResponse, termType, targetVersion])

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-gray-400" />
          <p className="text-gray-500">약관을 불러오는 중...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertCircle className="h-8 w-8 mx-auto mb-4 text-red-400" />
          <h3 className="text-lg font-medium mb-2">약관을 불러올 수 없습니다</h3>
          <p className="text-gray-500 mb-4">
            서버 연결에 문제가 발생했습니다. 잠시 후 다시 시도해주세요.
          </p>
          <Button 
            variant="outline" 
            onClick={() => router.back()}
          >
            돌아가기
          </Button>
        </div>
      </div>
    )
  }

  if (!terms) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500">약관을 찾을 수 없습니다.</p>
          <Button 
            variant="outline" 
            onClick={() => router.back()}
            className="mt-4"
          >
            돌아가기
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 페이지 헤더 */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button 
            variant="ghost" 
            onClick={() => router.back()}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            돌아가기
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{terms.title}</h1>
            <div className="flex items-center gap-4 mt-2">
              <Badge 
                className={terms.isActive ? "bg-blue-100 text-blue-800" : "bg-gray-100 text-gray-800"}
              >
                {terms.version}
                {terms.isActive && " (최신)"}
              </Badge>
              <div className="flex items-center gap-1 text-sm text-gray-500">
                <Clock className="h-3 w-3" />
                {formatDate(terms.createdAt)}
              </div>
              <div className="flex items-center gap-1 text-sm text-gray-500">
                <User className="h-3 w-3" />
                {terms.createdBy}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 약관 내용 */}
      <Card className="p-6">
        {terms.content ? (
          <TermsViewer content={terms.content} />
        ) : (
          <div className="text-center py-12">
            <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <h4 className="text-lg font-medium mb-2 text-gray-900">약관 내용 없음</h4>
            <p className="text-gray-500">
              이 약관 버전에는 표시할 내용이 없습니다.
            </p>
          </div>
        )}
      </Card>
    </div>
  )
}