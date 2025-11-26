'use client'

import React, { useState, useEffect } from 'react'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Clock, ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useRouter } from 'next/navigation'
import { TermsViewer } from '@/components/terms/TermsViewer'
import type { Terms } from '@/types/entities/terms'

export default function TermsPage() {
  const router = useRouter()
  const [terms, setTerms] = useState<Terms | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // 임시 데이터 (나중에 API로 대체)
  const mockActiveTerms: Terms = {
    id: '1',
    version: 'v1.3',
    title: '이용약관',
    content: JSON.stringify({
      type: "doc",
      content: [
        {
          type: "heading",
          attrs: { level: 1, textAlign: "center" },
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
              text: "이 약관은 주식회사 반달곰(이하 \"회사\"라 합니다)이 제공하는 광고매체 플랫폼 HOO(이하 \"서비스\")의 이용과 관련하여 회사와 이용자 간의 권리와 의무 및 책임사항을 규정함을 목적으로 합니다." 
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
            },
            {
              type: "listItem",
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "text", text: "이용자는 변경된 약관에 대한 정보를 알지 못했다는 사유로 변경된 약관의 효력에 대해 이의를 제기할 수 없습니다." }]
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
          type: "orderedList",
          content: [
            {
              type: "listItem",
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "text", text: "이용자는 회사가 정한 가입 양식에 따라 회원정보를 기입한 후 이 약관에 동의한다는 의사표시를 함으로써 회원가입을 신청합니다." }]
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
        }
      ]
    }),
    isActive: true,
    createdAt: '2024-11-26T10:30:00Z',
    updatedAt: '2024-11-26T10:30:00Z',
    createdBy: '관리자'
  }

  useEffect(() => {
    // TODO: API에서 현재 활성 약관 가져오기
    const fetchActiveTerms = async () => {
      setIsLoading(true)
      try {
        // 임시 지연
        await new Promise(resolve => setTimeout(resolve, 500))
        setTerms(mockActiveTerms)
      } catch (error) {
        console.error('Failed to fetch terms:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchActiveTerms()
  }, [])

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