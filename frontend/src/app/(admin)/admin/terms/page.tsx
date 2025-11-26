'use client'

import React, { useState } from 'react'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Plus, Edit, Eye, FileText, Clock, User, Loader2, AlertCircle } from 'lucide-react'
import Link from 'next/link'
import type { TermsVersion } from '@/types/entities/terms'
import { useV1AdminsTermsRetrieveQuery } from '@/generated/swagger/AdminsTerms/AdminsTerms.query'
import { mapApiTermsToVersions, getTermsTypeName, TERMS_TYPES } from '@/utils/terms-mapper'

interface TermsListTabProps {
  termType: string
  title: string
}

function TermsListTab({ termType, title }: TermsListTabProps) {
  // API 호출
  const { 
    data: apiResponse, 
    isLoading, 
    error,
    refetch 
  } = useV1AdminsTermsRetrieveQuery({
    variables: { 
      termType: termType
    }
  })
  
  // API 응답을 UI 타입으로 변환
  const termsVersions = apiResponse ? mapApiTermsToVersions(apiResponse, termType) : []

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

  // 로딩 상태 처리
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">{title}</h2>
          <Link href={`/admin/terms/create?type=${termType}`}>
            <Button className="bg-brand-primary hover:bg-brand-primary-light rounded-full">
              <Plus className="mr-2 h-4 w-4" />
              새 약관 작성
            </Button>
          </Link>
        </div>
        
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-gray-400" />
            <p className="text-gray-500">약관 목록을 불러오는 중...</p>
          </div>
        </div>
      </div>
    )
  }

  // 에러 상태 처리
  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">{title}</h2>
          <Link href={`/admin/terms/create?type=${termType}`}>
            <Button className="bg-brand-primary hover:bg-brand-primary-light rounded-full">
              <Plus className="mr-2 h-4 w-4" />
              새 약관 작성
            </Button>
          </Link>
        </div>

        <Card className="p-6">
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <AlertCircle className="h-8 w-8 mx-auto mb-4 text-red-400" />
              <h3 className="text-lg font-medium mb-2">약관 목록을 불러올 수 없습니다</h3>
              <p className="text-gray-500 mb-4">
                서버 연결에 문제가 발생했습니다. 잠시 후 다시 시도해주세요.
              </p>
              <Button onClick={() => refetch()} variant="outline">
                다시 시도
              </Button>
            </div>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 탭 헤더 */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">{title}</h2>
        <Link href={`/admin/terms/create?type=${termType}`}>
          <Button className="bg-brand-primary hover:bg-brand-primary-light rounded-full">
            <Plus className="mr-2 h-4 w-4" />
            새 약관 작성
          </Button>
        </Link>
      </div>

      {/* 현재 활성 약관 */}
      <Card className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold mb-2">현재 활성 약관</h3>
            {termsVersions.length > 0 ? (
              termsVersions.find(v => v.isActive) ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Badge className="bg-green-100 text-green-800">
                      {termsVersions.find(v => v.isActive)?.version}
                    </Badge>
                    <span className="text-sm text-gray-500">
                      {formatDate(termsVersions.find(v => v.isActive)?.createdAt || '')}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">
                    사용자에게 현재 표시되는 약관입니다.
                  </p>
                </div>
              ) : (
                <p className="text-sm text-gray-500">
                  활성화된 약관이 없습니다. 약관을 활성화해주세요.
                </p>
              )
            ) : (
              <p className="text-sm text-gray-500">
                등록된 약관이 없습니다. 새로운 약관을 작성해주세요.
              </p>
            )}
          </div>
          {termsVersions.find(v => v.isActive) && (
            <div className="flex gap-2">
              <Link href={`/admin/terms/${termsVersions.find(v => v.isActive)?.id}/view`}>
                <Button variant="outline" size="sm">
                  <Eye className="h-4 w-4 mr-2" />
                  미리보기
                </Button>
              </Link>
              <Link href={`/admin/terms/${termsVersions.find(v => v.isActive)?.id}/edit`}>
                <Button size="sm">
                  <Edit className="h-4 w-4 mr-2" />
                  수정
                </Button>
              </Link>
            </div>
          )}
        </div>
      </Card>

      {/* 버전 히스토리 */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">버전 히스토리</h3>
        
        {termsVersions.length > 0 ? (
          <div className="space-y-3">
            {termsVersions.map((version) => (
              <Card key={version.id} className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <FileText className="h-5 w-5 text-gray-400" />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{version.title}</span>
                          <Badge 
                            variant={version.isActive ? "default" : "secondary"}
                            className={version.isActive ? "bg-green-100 text-green-800" : ""}
                          >
                            {version.version}
                            {version.isActive && " (활성)"}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatDate(version.createdAt)}
                          </div>
                          <div className="flex items-center gap-1">
                            <User className="h-3 w-3" />
                            {version.createdBy}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    <Link href={`/admin/terms/${version.id}/view`}>
                      <Button variant="ghost" size="sm">
                        <Eye className="h-4 w-4" />
                      </Button>
                    </Link>
                    {!version.isActive && (
                      <Link href={`/admin/terms/${version.id}/edit`}>
                        <Button variant="ghost" size="sm">
                          <Edit className="h-4 w-4" />
                        </Button>
                      </Link>
                    )}
                    {!version.isActive && (
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => {
                          // TODO: 활성화 API 호출
                          console.log('Activate version:', version.id)
                        }}
                      >
                        활성화
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="p-8">
            <div className="text-center">
              <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <h4 className="text-lg font-medium mb-2 text-gray-900">약관이 없습니다</h4>
              <p className="text-gray-500 mb-6">
                아직 등록된 약관이 없습니다. 첫 번째 약관을 작성해보세요.
              </p>
              <Link href={`/admin/terms/create?type=${termType}`}>
                <Button className="bg-brand-primary hover:bg-brand-primary-light">
                  <Plus className="mr-2 h-4 w-4" />
                  새 약관 작성
                </Button>
              </Link>
            </div>
          </Card>
        )}
      </div>
    </div>
  )
}

export default function TermsManagePage() {
  return (
    <div className="space-y-6">
      {/* 페이지 헤더 */}
      <div>
        <h1 className="text-2xl font-bold">약관 관리</h1>
        <p className="mt-1 text-gray-500">
          각 약관 타입별로 버전 히스토리를 관리하고 새로운 약관을 작성할 수 있습니다.
        </p>
      </div>

      {/* 약관 타입별 탭 */}
      <Tabs defaultValue={TERMS_TYPES.TOS} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value={TERMS_TYPES.TOS}>
            {getTermsTypeName(TERMS_TYPES.TOS)}
          </TabsTrigger>
          <TabsTrigger value={TERMS_TYPES.PRIVACY}>
            {getTermsTypeName(TERMS_TYPES.PRIVACY)}
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value={TERMS_TYPES.TOS} className="mt-6">
          <TermsListTab 
            termType={TERMS_TYPES.TOS} 
            title={getTermsTypeName(TERMS_TYPES.TOS)}
          />
        </TabsContent>
        
        <TabsContent value={TERMS_TYPES.PRIVACY} className="mt-6">
          <TermsListTab 
            termType={TERMS_TYPES.PRIVACY} 
            title={getTermsTypeName(TERMS_TYPES.PRIVACY)}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}