'use client'

import React from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { TermsViewer } from './TermsViewer'
import type { TermsModalProps } from '@/types/entities/terms'

export function TermsModal({ 
  isOpen, 
  onClose, 
  onAgree, 
  onDecline 
}: TermsModalProps) {
  // 임시 약관 내용 (나중에 API에서 가져올 예정)
  const sampleTermsContent = JSON.stringify({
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
      }
    ]
  })

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="text-xl">이용약관 동의</DialogTitle>
          <DialogDescription>
            서비스 이용을 위해 아래 이용약관을 확인하고 동의해 주세요.
          </DialogDescription>
        </DialogHeader>
        
        <div className="max-h-[50vh] w-full rounded-md border p-4 overflow-y-auto">
          <TermsViewer content={sampleTermsContent} />
        </div>

        <DialogFooter className="flex flex-col sm:flex-row gap-3">
          <div className="flex flex-col sm:flex-row gap-2 w-full">
            {onDecline && (
              <Button 
                variant="outline" 
                onClick={onDecline}
                className="flex-1"
              >
                동의하지 않음
              </Button>
            )}
            <Button 
              onClick={onAgree}
              className="flex-1 bg-brand-primary hover:bg-brand-primary-light"
            >
              동의합니다
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}