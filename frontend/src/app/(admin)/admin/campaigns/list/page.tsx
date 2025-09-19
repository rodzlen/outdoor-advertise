'use client'

import { useState, useEffect } from 'react'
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
import { Search, Eye, FileText, MessageSquare, Play, CheckCircle, Plus } from 'lucide-react'
import Link from 'next/link'
import { formatDate } from '@/lib/utils'
import type { Campaign } from '@/lib/server/mockDb'


export default function CampaignsListPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [advertiserType, setAdvertiserType] = useState<string>('all')
  const [dateFilter, setDateFilter] = useState<string>('all')
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchCampaigns()
  }, [])

  const fetchCampaigns = async () => {
    try {
      const response = await fetch('/api/admin/campaigns')
      if (response.ok) {
        const data = await response.json()
        setCampaigns(data)
      }
    } catch (error) {
      console.error('Failed to fetch campaigns:', error)
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status: Campaign['status']) => {
    switch (status) {
      case 'planning':
        return (
          <Badge className="bg-gray-100 text-gray-800">
            <FileText className="mr-1 h-3 w-3" />
            계획중
          </Badge>
        )
      case 'inquiring':
        return (
          <Badge className="bg-yellow-100 text-yellow-800">
            <MessageSquare className="mr-1 h-3 w-3" />
            문의중
          </Badge>
        )
      case 'in_progress':
        return (
          <Badge className="bg-blue-100 text-blue-800">
            <Play className="mr-1 h-3 w-3" />
            진행중
          </Badge>
        )
      case 'completed':
        return (
          <Badge className="bg-green-100 text-green-800">
            <CheckCircle className="mr-1 h-3 w-3" />
            종료
          </Badge>
        )
      default:
        return <Badge>{status}</Badge>
    }
  }

  const getAdvertiserTypeBadge = (type: Campaign['advertiserType']) => {
    switch (type) {
      case 'enterprise':
        return <Badge variant="secondary">기업 광고주</Badge>
      case 'local':
        return <Badge variant="secondary">로컬 광고주</Badge>
      default:
        return <Badge variant="secondary">{type}</Badge>
    }
  }

  const filteredCampaigns = campaigns.filter((campaign) => {
    const matchesSearch =
      campaign.name.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesType =
      advertiserType === 'all' || campaign.advertiserType === advertiserType

    return matchesSearch && matchesType
  })

  const campaignsByStatus = {
    all: filteredCampaigns,
    planning: filteredCampaigns.filter((c) => c.status === 'planning'),
    inquiring: filteredCampaigns.filter((c) => c.status === 'inquiring'),
    in_progress: filteredCampaigns.filter((c) => c.status === 'in_progress'),
    completed: filteredCampaigns.filter((c) => c.status === 'completed'),
  }

  const CampaignTable = ({ campaigns }: { campaigns: Campaign[] }) => (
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
        </TableRow>
      </TableHeader>
      <TableBody>
        {campaigns.map((campaign) => (
          <TableRow key={campaign.id}>
            <TableCell className="font-medium">
              <Link
                href={`/admin/campaigns/${campaign.id}`}
                className="hover:text-purple-600 hover:underline cursor-pointer"
              >
                {campaign.name}
              </Link>
            </TableCell>
            <TableCell>{campaign.advertiser || '-'}</TableCell>
            <TableCell>{getAdvertiserTypeBadge(campaign.advertiserType)}</TableCell>
            <TableCell>{getStatusBadge(campaign.status)}</TableCell>
            <TableCell>₩{campaign.budget.toLocaleString()}</TableCell>
            <TableCell>
              {campaign.startDate} ~ {campaign.endDate}
            </TableCell>
            <TableCell>{campaign.selectedMedia?.length || 0}개</TableCell>
            <TableCell>{formatDate(campaign.createdAt)}</TableCell>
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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
          <p className="mt-4 text-muted-foreground">캠페인 데이터를 불러오는 중...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">캠페인 관리</h1>
        <div className="flex items-center gap-3">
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
              <SelectItem value="enterprise">기업 광고주</SelectItem>
              <SelectItem value="local">로컬 광고주</SelectItem>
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
          <TabsTrigger value="planning" className="data-[state=active]:bg-gray-100">
            계획중 ({campaignsByStatus.planning.length})
          </TabsTrigger>
          <TabsTrigger value="inquiring" className="data-[state=active]:bg-yellow-100">
            문의중 ({campaignsByStatus.inquiring.length})
          </TabsTrigger>
          <TabsTrigger value="in_progress" className="data-[state=active]:bg-blue-100">
            진행중 ({campaignsByStatus.in_progress.length})
          </TabsTrigger>
          <TabsTrigger value="completed" className="data-[state=active]:bg-green-100">
            종료 ({campaignsByStatus.completed.length})
          </TabsTrigger>
        </TabsList>

        <Card>
          <TabsContent value="all" className="mt-0">
            <CampaignTable campaigns={campaignsByStatus.all} />
          </TabsContent>
          <TabsContent value="planning" className="mt-0">
            <CampaignTable campaigns={campaignsByStatus.planning} />
          </TabsContent>
          <TabsContent value="inquiring" className="mt-0">
            <CampaignTable campaigns={campaignsByStatus.inquiring} />
          </TabsContent>
          <TabsContent value="in_progress" className="mt-0">
            <CampaignTable campaigns={campaignsByStatus.in_progress} />
          </TabsContent>
          <TabsContent value="completed" className="mt-0">
            <CampaignTable campaigns={campaignsByStatus.completed} />
          </TabsContent>
        </Card>
      </Tabs>
    </div>
  )
}