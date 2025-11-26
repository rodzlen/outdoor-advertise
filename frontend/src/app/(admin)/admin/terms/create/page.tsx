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
import { useV1AdminsTermsCreateMutation } from '@/generated/swagger/AdminsTerms/AdminsTerms.query'
import { mapTermsFormDataToApiRequest, TERMS_TYPES, getTermsTypeName } from '@/utils/terms-mapper'

export default function CreateTermsPage() {
  const router = useRouter()
  const searchParams = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '')
  const termType = searchParams.get('type') || TERMS_TYPES.TOS // 기본값은 이용약관
  
  const [formData, setFormData] = useState<TermsFormData>({
    title: getTermsTypeName(termType),
    content: '',
    version: '',
    adjustAt: new Date().toISOString().slice(0, 10) // Format for date input
  })
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)
  
  // API mutation 훅
  const createTermsMutation = useV1AdminsTermsCreateMutation({
    options: {
      onSuccess: (data) => {
        alert('약관이 성공적으로 저장되었습니다.')
        router.push('/admin/terms')
      },
      onError: (error) => {
        console.error('Failed to save terms:', error)
        alert('약관 저장에 실패했습니다. 다시 시도해주세요.')
      }
    }
  })

  const handleContentChange = (content: string) => {
    setFormData(prev => ({
      ...prev,
      content
    }))
  }

  const handleSave = async () => {
    // 유효성 검사
    if (!formData.title.trim() || !formData.content.trim() || !formData.version?.trim() || !formData.adjustAt?.trim()) {
      alert('모든 필드를 입력해주세요.')
      return
    }

    try {
      // API 요청 데이터 변환
      const apiRequestData = mapTermsFormDataToApiRequest(formData, termType)
      
      // 약관 생성 API 호출
      await createTermsMutation.mutateAsync({
        termType: termType,
        data: apiRequestData
      })
    } catch (error) {
      // 에러는 mutation의 onError에서 처리됨
    }
  }

  const generateDefaultContent = () => {
    const defaultContent = JSON.stringify({
      type: "doc",
      content: [
        {
          type: "heading",
          attrs: { level: 1 },
          content: [{ type: "text", text: "이용약관" }]
        },
        {
          type: "heading",
          attrs: { level: 2 },
          content: [{ type: "text", text: "제1조 (목적)" }]
        },
        {
          type: "paragraph",
          content: [
            { 
              type: "text", 
              text: "이 약관은 주식회사 반달곰(이하 \"회사\"라 합니다)이 제공하는 광고매체 플랫폼 서비스(이하 \"서비스\")의 이용과 관련하여 회사와 이용자 간의 권리와 의무 및 책임사항을 규정함을 목적으로 합니다." 
            }
          ]
        },
        {
          type: "heading",
          attrs: { level: 2 },
          content: [{ type: "text", text: "제2조 (정의)" }]
        },
        {
          type: "paragraph",
          content: [{ type: "text", text: "이 약관에서 사용하는 용어의 정의는 다음과 같습니다." }]
        },
        {
          type: "orderedList",
          content: [
            {
              type: "listItem",
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "text", text: "\"서비스\"란 회사가 제공하는 광고매체 검색, 예약, 결제 등과 관련된 일체의 기능을 의미합니다." }]
                }
              ]
            },
            {
              type: "listItem",
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "text", text: "\"이용자\"란 본 약관에 따라 회사가 제공하는 서비스를 이용하는 자를 말합니다." }]
                }
              ]
            }
          ]
        },
        {
          type: "heading",
          attrs: { level: 2 },
          content: [{ type: "text", text: "제3조 (약관의 게시와 개정)" }]
        },
        {
          type: "paragraph",
          content: [{ type: "text", text: "회사는 본 약관의 내용을 이용자가 쉽게 알 수 있도록 서비스 초기화면에 게시합니다." }]
        }
      ]
    })
    
    setFormData(prev => ({
      ...prev,
      content: defaultContent
    }))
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
                <Eye className="h-4 w-4 mr-2" />
                미리보기
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[80vh]">
              <DialogHeader>
                <DialogTitle>약관 미리보기</DialogTitle>
              </DialogHeader>
              <div className="max-h-[60vh] w-full rounded-md border p-4 overflow-y-auto">
                {formData.content ? (
                  <TermsViewer content={formData.content} />
                ) : (
                  <p className="text-gray-500 text-center py-8">
                    작성된 내용이 없습니다.
                  </p>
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
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            {createTermsMutation.isPending ? '저장 중...' : '저장'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* 설정 패널 */}
        <div className="lg:col-span-1">
          <Card className="p-4 space-y-4">
            <h3 className="font-semibold">약관 설정</h3>
            
            <div className="space-y-2">
              <Label htmlFor="title">제목</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  title: e.target.value
                }))}
                placeholder="예: 이용약관"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="version">버전</Label>
              <Input
                id="version"
                value={formData.version}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  version: e.target.value
                }))}
                placeholder="예: v1.4"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="adjustAt">적용일</Label>
              <Input
                id="adjustAt"
                type="date"
                value={formData.adjustAt}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  adjustAt: e.target.value
                }))}
              />
              <p className="text-xs text-gray-500">
                약관이 실제로 적용되는 날짜를 설정하세요.
              </p>
            </div>

            <div className="pt-4 border-t">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={generateDefaultContent}
                className="w-full"
              >
                기본 템플릿 사용
              </Button>
              <p className="text-xs text-gray-500 mt-2">
                일반적인 이용약관 구조로 시작합니다.
              </p>
            </div>
          </Card>
        </div>

        {/* 에디터 */}
        <div className="lg:col-span-3">
          <Card className="p-4">
            <div className="mb-4">
              <h3 className="font-semibold mb-2">약관 내용</h3>
              <p className="text-sm text-gray-500">
                TipTap 에디터를 사용하여 약관을 작성하세요. 제목, 목록, 서식 등을 자유롭게 사용할 수 있습니다.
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