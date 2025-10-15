'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { FileText, MessageSquare, Play, CheckCircle, Plus, Eye } from 'lucide-react'
import Link from 'next/link'
import { formatDate } from '@/lib/utils'
import type { Campaign } from '@/types/entities'
import { DataTable, type ColumnDef, type TableAction } from '../../_components/data-table'


export default function CampaignsListPage() {
  const router = useRouter()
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
      case 'active':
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

  // 광고주 유형 필터링
  const filteredCampaigns = campaigns.filter((campaign) => {
    const matchesType =
      advertiserType === 'all' || campaign.advertiserType === advertiserType
    return matchesType
  })

  const campaignsByStatus = {
    all: filteredCampaigns,
    planning: filteredCampaigns.filter((c) => c.status === 'planning'),
    inquiring: filteredCampaigns.filter((c) => c.status === 'inquiring'),
    in_progress: filteredCampaigns.filter((c) => c.status === 'active'),
    completed: filteredCampaigns.filter((c) => c.status === 'completed'),
  }

  // DataTable 컬럼 정의
  const columns: ColumnDef<Campaign>[] = [
    {
      key: 'name',
      label: '캠페인명',
      sortable: true,
      searchable: true,
      render: (value: string, row) => (
        <Link
          href={`/admin/campaigns/${row.id}`}
          className="font-medium hover:text-purple-600 hover:underline cursor-pointer"
        >
          {value}
        </Link>
      ),
    },
    {
      key: 'advertiser',
      label: '광고주',
      sortable: true,
      searchable: true,
      render: (value: string | undefined) => value || '-',
    },
    {
      key: 'advertiserType',
      label: '유형',
      sortable: true,
      render: (value: Campaign['advertiserType']) => getAdvertiserTypeBadge(value),
    },
    {
      key: 'status',
      label: '상태',
      sortable: true,
      render: (value: Campaign['status']) => getStatusBadge(value),
    },
    {
      key: 'budget',
      label: '예산',
      sortable: true,
      align: 'right' as const,
      render: (value: number) => `₩${value.toLocaleString()}`,
    },
    {
      key: 'startDate',
      label: '기간',
      render: (_, row) => `${row.startDate} ~ ${row.endDate}`,
    },
    {
      key: 'selectedMedia',
      label: '매체 수',
      align: 'center' as const,
      render: (value: Campaign['selectedMedia']) => `${(value || []).length}개`,
    },
    {
      key: 'createdAt',
      label: '등록일',
      sortable: true,
      render: (value: string) => formatDate(value),
    },
  ]

  // DataTable 액션 정의
  const actions: TableAction<Campaign>[] = [
    {
      label: '보기',
      icon: <Eye className="w-4 h-4" />,
      onClick: (row) => router.push(`/admin/campaigns/${row.id}`),
      variant: 'ghost',
    },
  ]

  const CampaignDataTable = ({ campaigns }: { campaigns: Campaign[] }) => (
    <DataTable<Campaign>
      columns={columns}
      data={campaigns}
      searchKey="name"
      actions={actions}
      onRowClick={(row) => router.push(`/admin/campaigns/${row.id}`)}
      exportable
      pageSize={25}
      pageSizeOptions={[10, 25, 50, 100]}
      loading={loading}
      emptyMessage="캠페인이 없습니다."
    />
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">캠페인 관리</h1>
        <div className="flex items-center gap-3">
          <Link href="/admin/campaigns/create">
            <Button className="bg-brand-primary hover:bg-brand-primary-light rounded-full">
              <Plus className="h-4 w-4 mr-2" />
              캠페인 등록
            </Button>
          </Link>
        </div>
      </div>

      <Card className="p-4">
        <div className="flex gap-4">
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

        <TabsContent value="all" className="mt-0">
          <CampaignDataTable campaigns={campaignsByStatus.all} />
        </TabsContent>
        <TabsContent value="planning" className="mt-0">
          <CampaignDataTable campaigns={campaignsByStatus.planning} />
        </TabsContent>
        <TabsContent value="inquiring" className="mt-0">
          <CampaignDataTable campaigns={campaignsByStatus.inquiring} />
        </TabsContent>
        <TabsContent value="in_progress" className="mt-0">
          <CampaignDataTable campaigns={campaignsByStatus.in_progress} />
        </TabsContent>
        <TabsContent value="completed" className="mt-0">
          <CampaignDataTable campaigns={campaignsByStatus.completed} />
        </TabsContent>
      </Tabs>
    </div>
  )
}