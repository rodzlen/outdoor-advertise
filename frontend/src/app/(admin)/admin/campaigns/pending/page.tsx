'use client'

import { useState } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Search, Eye, CheckCircle, Clock, AlertCircle } from 'lucide-react'
import Link from 'next/link'
import { formatDate } from '@/lib/utils'

// Mock data - 승인 대기 중인 캠페인만
const mockPendingCampaigns = [
  {
    id: '1',
    name: '여름 시즌 프로모션',
    advertiser: '삼성전자',
    advertiserType: 'enterprise',
    status: 'pending',
    budget: 50000000,
    startDate: '2025-02-01',
    endDate: '2025-02-28',
    mediaCount: 5,
    createdAt: '2025-01-15',
    priority: 'high',
    waitingDays: 3,
  },
  {
    id: '5',
    name: '개인 전시회 홍보',
    advertiser: '김민수 작가',
    advertiserType: 'individual',
    status: 'pending',
    budget: 2000000,
    startDate: '2025-03-01',
    endDate: '2025-03-31',
    mediaCount: 1,
    createdAt: '2025-01-18',
    priority: 'medium',
    waitingDays: 1,
  },
]

export default function CampaignsPendingPage() {
  const [searchTerm, setSearchTerm] = useState('')

  const filteredCampaigns = mockPendingCampaigns.filter((campaign) =>
    campaign.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    campaign.advertiser.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'high':
        return (
          <Badge variant="destructive">
            <AlertCircle className="mr-1 h-3 w-3" />
            긴급
          </Badge>
        )
      case 'medium':
        return (
          <Badge variant="default">
            보통
          </Badge>
        )
      case 'low':
        return (
          <Badge variant="secondary">
            낮음
          </Badge>
        )
      default:
        return null
    }
  }

  const getAdvertiserTypeBadge = (type: string) => {
    switch (type) {
      case 'enterprise':
        return <Badge variant="secondary">대기업</Badge>
      case 'local':
        return <Badge variant="secondary">지역업체</Badge>
      case 'individual':
        return <Badge variant="secondary">개인</Badge>
      default:
        return <Badge variant="secondary">{type}</Badge>
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">승인 대기 캠페인</h1>
        <div className="flex items-center gap-4">
          <Badge variant="destructive" className="text-lg px-3 py-1">
            <Clock className="mr-2 h-4 w-4" />
            대기 중: {filteredCampaigns.length}건
          </Badge>
          <Link href="/admin/campaigns/list">
            <Button variant="outline">전체 목록 보기</Button>
          </Link>
        </div>
      </div>

      <Card className="p-4">
        <div className="flex gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="캠페인명 또는 광고주 검색..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
      </Card>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>우선순위</TableHead>
              <TableHead>캠페인명</TableHead>
              <TableHead>광고주</TableHead>
              <TableHead>유형</TableHead>
              <TableHead>예산</TableHead>
              <TableHead>기간</TableHead>
              <TableHead>매체 수</TableHead>
              <TableHead>대기일</TableHead>
              <TableHead>액션</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredCampaigns.map((campaign) => (
              <TableRow key={campaign.id}>
                <TableCell>{getPriorityBadge(campaign.priority)}</TableCell>
                <TableCell className="font-medium">{campaign.name}</TableCell>
                <TableCell>{campaign.advertiser}</TableCell>
                <TableCell>{getAdvertiserTypeBadge(campaign.advertiserType)}</TableCell>
                <TableCell>₩{campaign.budget.toLocaleString()}</TableCell>
                <TableCell>
                  {campaign.startDate} ~ {campaign.endDate}
                </TableCell>
                <TableCell>{campaign.mediaCount}개</TableCell>
                <TableCell>
                  <span className={campaign.waitingDays > 2 ? 'text-red-600 font-medium' : ''}>
                    {campaign.waitingDays}일
                  </span>
                </TableCell>
                <TableCell>
                  <div className="flex gap-2">
                    <Link href={`/admin/campaigns/${campaign.id}`}>
                      <Button size="sm">
                        <Eye className="h-4 w-4 mr-1" />
                        검토
                      </Button>
                    </Link>
                    <Link href={`/admin/campaigns/${campaign.id}`}>
                      <Button size="sm" variant="outline" className="text-green-600 hover:text-green-700">
                        <CheckCircle className="h-4 w-4" />
                      </Button>
                    </Link>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {filteredCampaigns.length === 0 && (
              <TableRow>
                <TableCell colSpan={9} className="text-center text-muted-foreground">
                  승인 대기 중인 캠페인이 없습니다.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      {filteredCampaigns.length > 0 && (
        <Card className="p-4 bg-yellow-50 border-yellow-200">
          <div className="flex items-start gap-2">
            <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
            <div>
              <p className="font-medium text-yellow-800">승인 대기 알림</p>
              <p className="text-sm text-yellow-700 mt-1">
                3일 이상 대기 중인 캠페인이 있습니다. 빠른 검토를 부탁드립니다.
              </p>
            </div>
          </div>
        </Card>
      )}
    </div>
  )
}