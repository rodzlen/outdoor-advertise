'use client'

import { useState } from 'react'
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
import { DataTable, type ColumnDef, type TableAction } from '../../_components/data-table'
import { LoadingTable } from '../../_components/loading'
import { ErrorMessage } from '../../_components/error'
import { useV1AdminsCampaignsListQuery } from '@/generated/swagger/AdminsCampaign/AdminsCampaign.query'
import type { AdminCampaignType, StatusEnumType } from '@/generated/swagger/@types/data-contracts'
import { CampaignFilters } from './_source/components/CampaignFilters'


export default function CampaignsListPage() {
  const router = useRouter()
  const [currentPage, setCurrentPage] = useState(1)
  const [advertiserType, setAdvertiserType] = useState<string>('all')
  const [dateFilter, setDateFilter] = useState<string>('all')

  // 검색 상태 추가
  const [searchTerm, setSearchTerm] = useState('')

  // API 호출 - 검색 파라미터 추가
  const { data, isLoading, error, refetch } = useV1AdminsCampaignsListQuery({
    variables: {
      query: {
        page: currentPage,
        size: 25, // 페이지당 25개
        ...(searchTerm && { title: searchTerm }),
      }
    }
  })

  const getStatusBadge = (status?: StatusEnumType) => {
    switch (status) {
      case '계획중':
        return (
          <Badge className="bg-gray-100 text-gray-800">
            <FileText className="mr-1 h-3 w-3" />
            계획중
          </Badge>
        )
      case '문의중':
        return (
          <Badge className="bg-yellow-100 text-yellow-800">
            <MessageSquare className="mr-1 h-3 w-3" />
            문의중
          </Badge>
        )
      case '진행중':
        return (
          <Badge className="bg-blue-100 text-blue-800">
            <Play className="mr-1 h-3 w-3" />
            진행중
          </Badge>
        )
      case '종료':
        return (
          <Badge className="bg-green-100 text-green-800">
            <CheckCircle className="mr-1 h-3 w-3" />
            종료
          </Badge>
        )
      default:
        return <Badge>{status || '상태없음'}</Badge>
    }
  }

  // API 응답을 테이블에서 사용할 수 있는 형태로 변환
  const campaigns: AdminCampaignType[] = data?.results || []

  // 상태별로 캠페인 필터링
  const campaignsByStatus = {
    all: campaigns,
    planning: campaigns.filter((c) => c.status === '계획중'),
    inquiring: campaigns.filter((c) => c.status === '문의중'),
    in_progress: campaigns.filter((c) => c.status === '진행중'),
    completed: campaigns.filter((c) => c.status === '종료'),
  }

  // DataTable 컬럼 정의
  const columns: ColumnDef<AdminCampaignType>[] = [
    {
      key: 'title',
      label: '캠페인명',
      sortable: false,
      searchable: true,
      render: (value: any, row: any) => (
        <Link
          href={`/admin/campaigns/${row.campaign_id}`}
          className="font-medium hover:text-purple-600 hover:underline cursor-pointer"
        >
          {value}
        </Link>
      ),
    },
    {
      key: 'company_name',
      label: '광고회사',
      sortable: false,
      searchable: true,
      render: (value: any) => value || '-',
    },
    {
      key: 'status',
      label: '상태',
      sortable: false,
      render: (value: any) => getStatusBadge(value as StatusEnumType),
    },
    {
      key: 'budget',
      label: '예산',
      sortable: false,
      align: 'right' as const,
      render: (value: any) => {
        if (value === null || value === undefined) return '-'
        return `₩${Number(value).toLocaleString()}`
      },
    },
    {
      key: 'media_count',
      label: '매체 수',
      sortable: false,
      align: 'center' as const,
      render: (value: any) => `${value || 0}개`,
    },
    {
      key: 'registered_at',
      label: '등록일',
      sortable: false,
      render: (value: any) => {
        if (!value) return '-'
        return new Date(value).toLocaleDateString('ko-KR', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit'
        })
      },
    },
  ]

  // DataTable 액션 정의
  const actions: TableAction<AdminCampaignType>[] = [
    {
      label: '보기',
      icon: <Eye className="w-4 h-4" />,
      onClick: (row: any) => router.push(`/admin/campaigns/${row.campaign_id}`),
      variant: 'ghost',
    },
  ]

  const CampaignDataTable = ({ campaigns }: { campaigns: AdminCampaignType[] }) => (
    <DataTable<AdminCampaignType>
      columns={columns}
      data={campaigns as any}
      actions={actions}
      onRowClick={(row: any) => router.push(`/admin/campaigns/${row.campaign_id}`)}
      exportable
      pageSize={25}
      pageSizeOptions={[10, 25, 50, 100]}
      loading={isLoading}
      emptyMessage="캠페인이 없습니다."
      totalCount={data?.count || 0}
      currentPage={currentPage}
      onPageChange={setCurrentPage}
      serverSidePagination
      rowKey="campaign_id"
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

      {/* 필터 컴포넌트 */}
      <CampaignFilters
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        onFilterChange={() => setCurrentPage(1)}
      />

      {/* 테이블 영역 - 로딩/에러 상태 처리 */}
      {isLoading ? (
        <LoadingTable rows={10} columns={6} />
      ) : error ? (
        <ErrorMessage title="오류 발생" message="캠페인 목록을 불러오는데 실패했습니다." onRetry={() => refetch()} />
      ) : (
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
      )}
    </div>
  )
}