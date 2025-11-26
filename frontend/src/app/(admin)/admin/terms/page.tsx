'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Plus, Edit, Eye, FileText, Clock, User } from 'lucide-react'
import Link from 'next/link'
import type { TermsVersion } from '@/types/entities/terms'

// 임시 데이터 (나중에 API로 대체)
const mockTermsVersions: TermsVersion[] = [
  {
    id: '1',
    version: 'v1.3',
    title: '이용약관',
    isActive: true,
    createdAt: '2024-11-26T10:30:00Z',
    createdBy: '관리자'
  },
  {
    id: '2',
    version: 'v1.2',
    title: '이용약관',
    isActive: false,
    createdAt: '2024-11-20T15:20:00Z',
    createdBy: '관리자'
  },
  {
    id: '3',
    version: 'v1.1',
    title: '이용약관',
    isActive: false,
    createdAt: '2024-11-15T09:45:00Z',
    createdBy: '관리자'
  },
  {
    id: '4',
    version: 'v1.0',
    title: '이용약관',
    isActive: false,
    createdAt: '2024-11-01T14:00:00Z',
    createdBy: '관리자'
  }
]

export default function TermsListPage() {
  const router = useRouter()
  const [termsVersions] = useState<TermsVersion[]>(mockTermsVersions)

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

  return (
    <div className="space-y-6">
      {/* 페이지 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">약관 관리</h1>
          <p className="mt-1 text-gray-500">
            이용약관을 관리하고 새로운 버전을 생성할 수 있습니다.
          </p>
        </div>
        <Link href="/admin/terms/create">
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
            <h2 className="text-lg font-semibold mb-2">현재 활성 약관</h2>
            {termsVersions.find(v => v.isActive) && (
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
        <h2 className="text-lg font-semibold">버전 히스토리</h2>
        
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
                        // 나중에 활성화 API 호출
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
      </div>
    </div>
  )
}