'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card } from '@/components/ui/card'
import { Save, ArrowLeft, Eye, Loader2 } from 'lucide-react'
import { TermsEditor } from '@/components/terms/TermsEditor'
import { TermsViewer } from '@/components/terms/TermsViewer'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
// import { toast } from 'sonner' // sonner가 설치되지 않은 경우
import type { TermsFormData } from '@/types/entities/terms'
import { useV1AdminsTermsCreateMutation, useV1AdminsTermsRetrieveQuery, QUERY_KEY_ADMINS_TERMS_API } from '@/generated/swagger/AdminsTerms/AdminsTerms.query'
import { mapTermsFormDataToApiRequest, mapApiTermsToVersions, TERMS_TYPES, getTermsTypeName } from '@/utils/terms-mapper'
import { useQueryClient } from '@tanstack/react-query'

export default function CreateTermsPage() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const searchParams = new URLSearchParams(
    typeof window !== 'undefined' ? window.location.search : ''
  )
  const termType = searchParams.get('type') || TERMS_TYPES.TOS // 기본값은 이용약관

  const [formData, setFormData] = useState<TermsFormData>({
    title: getTermsTypeName(termType),
    content: '',
    version: '',
    adjustAt: new Date().toISOString().slice(0, 10), // Format for date input
  })
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)

  // 현재 약관 목록 조회 (최신 버전 확인용)
  const { data: existingTermsResponse } = useV1AdminsTermsRetrieveQuery({
    variables: { termType }
  })

  // 최신 버전 추출
  const latestVersion = existingTermsResponse?.terms && existingTermsResponse.terms.length > 0
    ? mapApiTermsToVersions(existingTermsResponse, termType)[0]?.version.replace('v', '')
    : null

  // API mutation 훅
  const createTermsMutation = useV1AdminsTermsCreateMutation({
    options: {
      onSuccess: async (data) => {
        // 모든 약관 관련 쿼리 무효화 (패턴 매칭)
        await queryClient.invalidateQueries({
          queryKey: ['V_1_ADMINS_TERMS_RETRIEVE']
        })
        
        // 무효화 완료를 위해 잠시 대기
        await new Promise(resolve => setTimeout(resolve, 100))
        
        alert('약관이 성공적으로 저장되었습니다.')
        router.push('/admin/terms')
      },
      onError: (error) => {
        console.error('Failed to save terms:', error)
        alert('약관 저장에 실패했습니다. 다시 시도해주세요.')
      },
    },
  })

  const handleContentChange = (content: string) => {
    setFormData((prev) => ({
      ...prev,
      content,
    }))
  }

  // 버전 비교 함수
  const compareVersions = (version1: string, version2: string) => {
    const v1Parts = version1.split('.').map(Number)
    const v2Parts = version2.split('.').map(Number)
    
    for (let i = 0; i < Math.max(v1Parts.length, v2Parts.length); i++) {
      const v1Part = v1Parts[i] || 0
      const v2Part = v2Parts[i] || 0
      
      if (v1Part > v2Part) return 1
      if (v1Part < v2Part) return -1
    }
    return 0
  }

  const handleSave = async () => {
    // 유효성 검사
    if (
      !formData.title.trim() ||
      !formData.content.trim() ||
      !formData.version?.trim() ||
      !formData.adjustAt?.trim()
    ) {
      alert('모든 필드를 입력해주세요.')
      return
    }

    // 버전 검증
    if (latestVersion) {
      const comparison = compareVersions(formData.version, latestVersion)
      if (comparison <= 0) {
        alert(`새 버전은 현재 최신 버전(v${latestVersion})보다 높아야 합니다. 예: ${getNextVersion(latestVersion)}`)
        return
      }
    }

    try {
      // API 요청 데이터 변환
      const apiRequestData = mapTermsFormDataToApiRequest(formData, termType)

      // 약관 생성 API 호출
      await createTermsMutation.mutateAsync({
        termType: termType,
        data: apiRequestData,
      })
    } catch (error) {
      // 에러는 mutation의 onError에서 처리됨
    }
  }

  // 다음 버전 제안 함수
  const getNextVersion = (currentVersion: string) => {
    const parts = currentVersion.split('.')
    const lastPart = parseInt(parts[parts.length - 1])
    parts[parts.length - 1] = (lastPart + 1).toString()
    return parts.join('.')
  }

  const generateDefaultContent = () => {
    const defaultContent = JSON.stringify({
      type: 'doc',
      content: [
        {
          type: 'heading',
          attrs: { level: 1 },
          content: [{ type: 'text', text: '이용약관' }],
        },
        {
          type: 'heading',
          attrs: { level: 2 },
          content: [{ type: 'text', text: '제1조 (목적)' }],
        },
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: '이 약관은 주식회사 반달곰(이하 "회사"라 합니다)이 제공하는 광고매체 플랫폼 서비스(이하 "서비스")의 이용과 관련하여 회사와 이용자 간의 권리와 의무 및 책임사항을 규정함을 목적으로 합니다.',
            },
          ],
        },
        {
          type: 'heading',
          attrs: { level: 2 },
          content: [{ type: 'text', text: '제2조 (정의)' }],
        },
        {
          type: 'paragraph',
          content: [{ type: 'text', text: '이 약관에서 사용하는 용어의 정의는 다음과 같습니다.' }],
        },
        {
          type: 'orderedList',
          content: [
            {
              type: 'listItem',
              content: [
                {
                  type: 'paragraph',
                  content: [
                    {
                      type: 'text',
                      text: '"서비스"란 회사가 제공하는 광고매체 검색, 예약, 결제 등과 관련된 일체의 기능을 의미합니다.',
                    },
                  ],
                },
              ],
            },
            {
              type: 'listItem',
              content: [
                {
                  type: 'paragraph',
                  content: [
                    {
                      type: 'text',
                      text: '"이용자"란 본 약관에 따라 회사가 제공하는 서비스를 이용하는 자를 말합니다.',
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          type: 'heading',
          attrs: { level: 2 },
          content: [{ type: 'text', text: '제3조 (약관의 게시와 개정)' }],
        },
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: '회사는 본 약관의 내용을 이용자가 쉽게 알 수 있도록 서비스 초기화면에 게시합니다.',
            },
          ],
        },
      ],
    })

    setFormData((prev) => ({
      ...prev,
      content: defaultContent,
    }))
  }

  return (
    <div className="space-y-6">
      {/* 페이지 헤더 */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => router.back()}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            돌아가기
          </Button>
          <div>
            <h1 className="text-2xl font-bold">새 약관 작성</h1>
            <p className="mt-1 text-gray-500">
              새로운 {getTermsTypeName(termType)}을 작성하고 버전을 관리하세요.
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Eye className="mr-2 h-4 w-4" />
                미리보기
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[80vh] max-w-4xl">
              <DialogHeader>
                <DialogTitle>약관 미리보기</DialogTitle>
              </DialogHeader>
              <div className="max-h-[60vh] w-full overflow-y-auto rounded-md border p-4">
                {formData.content ? (
                  <TermsViewer content={formData.content} />
                ) : (
                  <p className="py-8 text-center text-gray-500">작성된 내용이 없습니다.</p>
                )}
              </div>
            </DialogContent>
          </Dialog>

          <Button
            onClick={handleSave}
            disabled={createTermsMutation.isPending}
            className="bg-brand-primary hover:bg-brand-primary-light"
          >
            {createTermsMutation.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            {createTermsMutation.isPending ? '저장 중...' : '저장'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        {/* 설정 패널 */}
        <div className="lg:col-span-1">
          <Card className="space-y-4 p-4">
            <h3 className="font-semibold">약관 설정</h3>

            <div className="space-y-2">
              <Label htmlFor="title">제목</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    title: e.target.value,
                  }))
                }
                placeholder="예: 이용약관"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="version">버전</Label>
              <Input
                id="version"
                value={formData.version}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    version: e.target.value,
                  }))
                }
                placeholder={latestVersion ? getNextVersion(latestVersion) : "1.0"}
              />
              <div className="text-xs text-gray-500">
                {latestVersion ? (
                  <>
                    현재 최신 버전: <span className="font-medium">v{latestVersion}</span>
                    <br />
                    새 버전은 v{latestVersion}보다 높아야 합니다. (예: {getNextVersion(latestVersion)})
                  </>
                ) : (
                  "숫자와 점만 입력하세요. (예: 1.0)"
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="adjustAt">적용일</Label>
              <Input
                id="adjustAt"
                type="date"
                value={formData.adjustAt}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    adjustAt: e.target.value,
                  }))
                }
              />
              <p className="text-xs text-gray-500">약관이 실제로 적용되는 날짜를 설정하세요.</p>
            </div>

            <div className="border-t pt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={generateDefaultContent}
                className="w-full"
              >
                기본 템플릿 사용
              </Button>
              <p className="mt-2 text-xs text-gray-500">일반적인 이용약관 구조로 시작합니다.</p>
            </div>
          </Card>
        </div>

        {/* 에디터 */}
        <div className="lg:col-span-3">
          <Card className="p-4">
            <div className="mb-4">
              <h3 className="mb-2 font-semibold">약관 내용</h3>
              <p className="text-sm text-gray-500">
                TipTap 에디터를 사용하여 약관을 작성하세요. 제목, 목록, 서식 등을 자유롭게 사용할 수
                있습니다.
              </p>
            </div>

            <TermsEditor
              content={formData.content}
              onChange={handleContentChange}
              placeholder="약관 내용을 작성해주세요..."
            />
          </Card>
        </div>
      </div>
    </div>
  )
}
