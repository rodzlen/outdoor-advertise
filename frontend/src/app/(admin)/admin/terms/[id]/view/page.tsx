'use client'

import React, { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { ArrowLeft, Edit, Clock, User, FileText } from 'lucide-react'
import { TermsViewer } from '@/components/terms/TermsViewer'
import type { Terms } from '@/types/entities/terms'

export default function ViewTermsPage() {
  const router = useRouter()
  const params = useParams()
  const [terms, setTerms] = useState<Terms | null>(null)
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
        },
        {
          type: "orderedList",
          content: [
            {
              type: "listItem",
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "text", text: "\"서비스\"란 회사가 제공하는 광고매체 검색, 예약 및 결제 등과 관련된 일체의 기능을 의미합니다." }]
                }
              ]
            },
            {
              type: "listItem",
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "text", text: "\"이용자\"란 본 약관에 따라 회사가 제공하는 서비스를 이용하는 자를 말하며, 일반이용자 및 매체사업자로 구분됩니다." }]
                }
              ]
            },
            {
              type: "listItem",
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "text", text: "\"광고매체\"라 함은 광고매체 검색 및 예약 기능 등을 제공하는 플랫폼을 의미합니다." }]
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
          type: "orderedList",
          content: [
            {
              type: "listItem",
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "text", text: "회사는 본 약관의 내용을 이용자가 쉽게 알 수 있도록 서비스 초기화면에 게시합니다." }]
                }
              ]
            },
            {
              type: "listItem",
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "text", text: "회사는 관련 법령을 위배하지 않는 범위에서 이 약관을 개정할 수 있습니다." }]
                }
              ]
            },
            {
              type: "listItem",
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "text", text: "회사가 약관을 개정할 경우에는 적용일자 및 개정사유를 명시하여 현행약관과 함께 제1항의 방식에 따라 그 개정약관의 적용일자 30일 이전부터 적용일자 전일까지 공지합니다." }]
                }
              ]
            }
          ]
        },
        {
          type: "heading",
          attrs: { level: 2 },
          content: [{ type: "text", text: "제4조 (회원가입)" }]
        },
        {
          type: "paragraph",
          content: [
            { 
              type: "text", 
              text: "이용자는 회사가 정한 가입 양식에 따라 회원정보를 기입한 후 이 약관에 동의한다는 의사표시를 함으로써 회원가입을 신청합니다." 
            }
          ]
        }
      ]
    }),
    isActive: true,
    createdAt: '2024-11-26T10:30:00Z',
    updatedAt: '2024-11-26T10:30:00Z',
    createdBy: '관리자'
  }

  useEffect(() => {
    // TODO: API에서 약관 데이터 가져오기
    const fetchTerms = async () => {
      setIsLoading(true)
      try {
        // 임시 지연
        await new Promise(resolve => setTimeout(resolve, 500))
        setTerms(mockTermsData)
      } catch (error) {
        console.error('Failed to fetch terms:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchTerms()
  }, [params.id])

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
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-primary mx-auto mb-4"></div>
          <p className="text-gray-500">약관을 불러오는 중...</p>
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
                className={terms.isActive ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"}
              >
                {terms.version}
                {terms.isActive && " (활성)"}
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
        
        {!terms.isActive && (
          <div className="flex gap-2">
            <Button 
              variant="outline"
              onClick={() => router.push(`/admin/terms/${terms.id}/edit`)}
            >
              <Edit className="h-4 w-4 mr-2" />
              수정
            </Button>
            <Button 
              onClick={() => {
                // TODO: 활성화 API 호출
                console.log('Activate terms:', terms.id)
              }}
            >
              활성화
            </Button>
          </div>
        )}
      </div>

      {/* 약관 내용 */}
      <Card className="p-6">
        <TermsViewer content={terms.content} />
      </Card>
    </div>
  )
}