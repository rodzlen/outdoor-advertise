'use client'

import { useState } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Search, Eye, CheckCircle, XCircle, Clock, Plus } from 'lucide-react'
import Link from 'next/link'
import { formatDate } from '@/lib/utils'

// Mock data for campaigns
const mockCampaigns = [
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
  },
  {
    id: '2',
    name: '신제품 런칭 캠페인',
    advertiser: 'LG전자',
    advertiserType: 'enterprise',
    status: 'approved',
    budget: 80000000,
    startDate: '2025-01-20',
    endDate: '2025-03-31',
    mediaCount: 8,
    createdAt: '2025-01-10',
  },
  {
    id: '3',
    name: '로컬 카페 홍보',
    advertiser: '스타벅스 강남점',
    advertiserType: 'local',
    status: 'rejected',
    budget: 5000000,
    startDate: '2025-02-15',
    endDate: '2025-03-15',
    mediaCount: 2,
    createdAt: '2025-01-12',
  },
  {
    id: '4',
    name: '브랜드 인지도 캠페인',
    advertiser: '현대자동차',
    advertiserType: 'enterprise',
    status: 'active',
    budget: 120000000,
    startDate: '2025-01-01',
    endDate: '2025-06-30',
    mediaCount: 15,
    createdAt: '2024-12-20',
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
  },
]

export default function CampaignsListPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [advertiserType, setAdvertiserType] = useState<string>('all')
  const [dateFilter, setDateFilter] = useState<string>('all')

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return (
          <Badge className="bg-yellow-100 text-yellow-800">
            <Clock className="mr-1 h-3 w-3" />
            승인 대기
          </Badge>
        )
      case 'approved':
        return (
          <Badge className="bg-blue-100 text-blue-800">
            <CheckCircle className="mr-1 h-3 w-3" />
            승인됨
          </Badge>
        )
      case 'rejected':
        return (
          <Badge className="bg-red-100 text-red-800">
            <XCircle className="mr-1 h-3 w-3" />
            거절됨
          </Badge>
        )
      case 'active':
        return (
          <Badge className="bg-green-100 text-green-800">
            <CheckCircle className="mr-1 h-3 w-3" />
            진행중
          </Badge>
        )
      default:
        return <Badge>{status}</Badge>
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

  const filteredCampaigns = mockCampaigns.filter((campaign) => {
    const matchesSearch =
      campaign.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      campaign.advertiser.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesType =
      advertiserType === 'all' || campaign.advertiserType === advertiserType

    return matchesSearch && matchesType
  })

  const campaignsByStatus = {
    all: filteredCampaigns,
    pending: filteredCampaigns.filter((c) => c.status === 'pending'),
    approved: filteredCampaigns.filter((c) => c.status === 'approved'),
    active: filteredCampaigns.filter((c) => c.status === 'active'),
    rejected: filteredCampaigns.filter((c) => c.status === 'rejected'),
  }

  const CampaignTable = ({ campaigns }: { campaigns: typeof mockCampaigns }) => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>캠페인명</TableHead>
          <TableHead>광고주</TableHead>
          <TableHead>유형</TableHead>
          <TableHead>상태</TableHead>
          <TableHead>예산</TableHead>
          <TableHead>기간</TableHead>
          <TableHead>매체 수</TableHead>
          <TableHead>등록일</TableHead>
          <TableHead>액션</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {campaigns.map((campaign) => (
          <TableRow key={campaign.id}>
            <TableCell className="font-medium">{campaign.name}</TableCell>
            <TableCell>{campaign.advertiser}</TableCell>
            <TableCell>{getAdvertiserTypeBadge(campaign.advertiserType)}</TableCell>
            <TableCell>{getStatusBadge(campaign.status)}</TableCell>
            <TableCell>₩{campaign.budget.toLocaleString()}</TableCell>
            <TableCell>
              {campaign.startDate} ~ {campaign.endDate}
            </TableCell>
            <TableCell>{campaign.mediaCount}개</TableCell>
            <TableCell>{formatDate(campaign.createdAt)}</TableCell>
            <TableCell>
              <Link href={`/admin/campaigns/${campaign.id}`}>
                <Button variant="ghost" size="sm">
                  <Eye className="h-4 w-4" />
                </Button>
              </Link>
            </TableCell>
          </TableRow>
        ))}
        {campaigns.length === 0 && (
          <TableRow>
            <TableCell colSpan={9} className="text-center text-muted-foreground">
              캠페인이 없습니다.
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">캠페인 관리</h1>
        <div className="flex items-center gap-3">
          <Badge variant="destructive" className="text-lg px-3 py-1">
            승인 대기: {campaignsByStatus.pending.length}건
          </Badge>
          <Link href="/admin/campaigns/create">
            <Button className="bg-purple-600 hover:bg-purple-700">
              <Plus className="h-4 w-4 mr-2" />
              캠페인 등록
            </Button>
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
          <Select value={advertiserType} onValueChange={setAdvertiserType}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="광고주 유형" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">전체</SelectItem>
              <SelectItem value="enterprise">대기업</SelectItem>
              <SelectItem value="local">지역업체</SelectItem>
              <SelectItem value="individual">개인</SelectItem>
            </SelectContent>
          </Select>
          <Select value={dateFilter} onValueChange={setDateFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="기간 필터" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">전체 기간</SelectItem>
              <SelectItem value="today">오늘</SelectItem>
              <SelectItem value="week">이번 주</SelectItem>
              <SelectItem value="month">이번 달</SelectItem>
              <SelectItem value="quarter">이번 분기</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      <Tabs defaultValue="all" className="space-y-4">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="all">
            전체 ({campaignsByStatus.all.length})
          </TabsTrigger>
          <TabsTrigger value="pending" className="data-[state=active]:bg-yellow-100">
            승인 대기 ({campaignsByStatus.pending.length})
          </TabsTrigger>
          <TabsTrigger value="approved" className="data-[state=active]:bg-blue-100">
            승인됨 ({campaignsByStatus.approved.length})
          </TabsTrigger>
          <TabsTrigger value="active" className="data-[state=active]:bg-green-100">
            진행중 ({campaignsByStatus.active.length})
          </TabsTrigger>
          <TabsTrigger value="rejected" className="data-[state=active]:bg-red-100">
            거절됨 ({campaignsByStatus.rejected.length})
          </TabsTrigger>
        </TabsList>

        <Card>
          <TabsContent value="all" className="mt-0">
            <CampaignTable campaigns={campaignsByStatus.all} />
          </TabsContent>
          <TabsContent value="pending" className="mt-0">
            <CampaignTable campaigns={campaignsByStatus.pending} />
          </TabsContent>
          <TabsContent value="approved" className="mt-0">
            <CampaignTable campaigns={campaignsByStatus.approved} />
          </TabsContent>
          <TabsContent value="active" className="mt-0">
            <CampaignTable campaigns={campaignsByStatus.active} />
          </TabsContent>
          <TabsContent value="rejected" className="mt-0">
            <CampaignTable campaigns={campaignsByStatus.rejected} />
          </TabsContent>
        </Card>
      </Tabs>
    </div>
  )
}