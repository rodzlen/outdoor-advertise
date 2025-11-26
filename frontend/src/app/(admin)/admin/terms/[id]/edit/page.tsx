'use client'

import React, { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Save, ArrowLeft, Eye, FileText } from 'lucide-react'
import { TermsEditor } from '@/components/terms/TermsEditor'
import { TermsViewer } from '@/components/terms/TermsViewer'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import type { Terms, TermsFormData } from '@/types/entities/terms'

export default function EditTermsPage() {
  const router = useRouter()
  const params = useParams()
  const [originalTerms, setOriginalTerms] = useState<Terms | null>(null)
  const [formData, setFormData] = useState<TermsFormData>({
    title: '',
    content: '',
    version: ''
  })
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  // 임시 데이터 (나중에 API로 대체)
  const mockTermsData: Terms = {
    id: params.id as string,
    version: 'v1.3',
    title: '이용약관',
    content: JSON.stringify({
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
              text: "이 약관은 주식회사 반달곰(이하 \"회사\"라 합니다)이 제공하는 광고매체 플랫폼 HOO(이하 \"서비스\")의 이용과 관련하여 회사와 이용자 간의 권리와 의무 및 책임사항을 목적으로 합니다." 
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
        }
      ]
    }),
    isActive: false,
    createdAt: '2024-11-26T10:30:00Z',
    updatedAt: '2024-11-26T10:30:00Z',
    createdBy: '관리자'
  }

  useEffect(() => {
    const fetchTerms = async () => {
      setIsLoading(true)
      try {
        // TODO: API에서 약관 데이터 가져오기
        await new Promise(resolve => setTimeout(resolve, 500))
        setOriginalTerms(mockTermsData)
        setFormData({
          title: mockTermsData.title,
          content: mockTermsData.content,
          version: mockTermsData.version
        })
      } catch (error) {
        console.error('Failed to fetch terms:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchTerms()
  }, [params.id])

  const handleContentChange = (content: string) => {
    setFormData(prev => ({
      ...prev,
      content
    }))
  }

  const handleSave = async () => {
    if (!formData.title.trim() || !formData.content.trim() || !formData.version?.trim()) {
      alert('모든 필드를 입력해주세요.')
      return
    }

    setIsSaving(true)
    
    try {
      // TODO: API 호출로 약관 업데이트
      console.log('Updating terms:', {
        id: params.id,
        ...formData
      })
      
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      router.push('/admin/terms')
    } catch (error) {
      console.error('Failed to update terms:', error)
      alert('약관 수정에 실패했습니다.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleSaveAsNew = async () => {
    if (!formData.title.trim() || !formData.content.trim() || !formData.version?.trim()) {
      alert('모든 필드를 입력해주세요.')
      return
    }

    if (formData.version === originalTerms?.version) {
      alert('새 버전으로 저장하려면 버전을 변경해주세요.')
      return
    }

    setIsSaving(true)
    
    try {
      // TODO: API 호출로 새 버전 생성
      console.log('Creating new version:', formData)
      
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      router.push('/admin/terms')
    } catch (error) {
      console.error('Failed to create new version:', error)
      alert('새 버전 생성에 실패했습니다.')
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-primary mx-auto mb-4"></div>
          <p className="text-gray-500">약관을 불러오는 중...</p>
        </div>
      </div>
    )
  }

  if (!originalTerms) {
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
            <h1 className="text-2xl font-bold">약관 수정</h1>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-sm text-gray-500">현재 버전:</span>
              <Badge className="bg-gray-100 text-gray-800">
                {originalTerms.version}
              </Badge>
            </div>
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

          {!originalTerms.isActive && (
            <Button 
              onClick={handleSave}
              disabled={isSaving}
              variant="outline"
            >
              <Save className="h-4 w-4 mr-2" />
              {isSaving ? '저장 중...' : '수정 저장'}
            </Button>
          )}
          
          <Button 
            onClick={handleSaveAsNew}
            disabled={isSaving}
            className="bg-brand-primary hover:bg-brand-primary-light"
          >
            <Save className="h-4 w-4 mr-2" />
            {isSaving ? '저장 중...' : '새 버전으로 저장'}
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
              <Label htmlFor="version">
                버전
                {formData.version !== originalTerms.version && (
                  <span className="text-green-600 ml-1">(새 버전)</span>
                )}
              </Label>
              <Input
                id="version"
                value={formData.version}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  version: e.target.value
                }))}
                placeholder="예: v1.4"
              />
              <p className="text-xs text-gray-500">
                버전을 변경하면 새로운 버전으로 저장됩니다.
              </p>
            </div>

            {originalTerms.isActive && (
              <div className="pt-4 border-t">
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                  <p className="text-sm text-amber-800">
                    <strong>활성 약관</strong><br />
                    현재 활성화된 약관은 직접 수정할 수 없습니다. 새 버전으로만 저장 가능합니다.
                  </p>
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* 에디터 */}
        <div className="lg:col-span-3">
          <Card className="p-4">
            <div className="mb-4">
              <h3 className="font-semibold mb-2">약관 내용</h3>
              <p className="text-sm text-gray-500">
                기존 내용을 수정하거나 새로운 버전으로 저장하세요.
              </p>
            </div>
            
            <TermsEditor
              content={formData.content}
              onChange={handleContentChange}
              placeholder="약관 내용을 수정해주세요..."
            />
          </Card>
        </div>
      </div>
    </div>
  )
}