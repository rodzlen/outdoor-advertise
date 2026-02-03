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
import { FileText, MessageSquare, Play, CheckCircle, Eye } from 'lucide-react'
import Link from 'next/link'
import { DataTable, type ColumnDef, type TableAction } from '../../_components/data-table'
import { LoadingTable } from '../../_components/loading'
import { ErrorMessage } from '../../_components/error'
import { useV1AdminsCampaignsRetrieveQuery } from '@/generated/swagger/AdminsCampaign/AdminsCampaign.query'
import type { AdminCampaignItemType, StatusEnumType, V1AdminsCampaignsRetrieveParamsOrderEnumType } from '@/generated/swagger/@types/data-contracts'
import { CampaignFilters } from './_source/components/CampaignFilters'


export default function CampaignsListPage() {
  const router = useRouter()
  const [currentPage, setCurrentPage] = useState(1)
  const [advertiserType, setAdvertiserType] = useState<string>('all')
  const [dateFilter, setDateFilter] = useState<string>('all')
  const [selectedTab, setSelectedTab] = useState<string>('all')

  // 검색 상태 추가
  const [searchTerm, setSearchTerm] = useState('')
  // 정렬 상태 추가
  const [order, setOrder] = useState<V1AdminsCampaignsRetrieveParamsOrderEnumType>('desc')

  // 탭에 따른 상태 매핑
  const getStatusParam = (tab: string) => {
    switch (tab) {
      case 'planning': return '계획중'
      case 'inquiring': return '문의중'
      case 'in_progress': return '진행중'
      case 'completed': return '종료'
      default: return undefined // 전체
    }
  }

  // API 호출 - 검색, 상태, 정렬 파라미터 추가
  const { data, isLoading, error, refetch } = useV1AdminsCampaignsRetrieveQuery({
    variables: {
      query: {
        ...(searchTerm && { keyword: searchTerm }),
        ...(getStatusParam(selectedTab) && { status: getStatusParam(selectedTab) as any }),
        order,
        page: currentPage,
        size: 25,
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
  const campaigns: AdminCampaignItemType[] = data?.results || []
  
  // 상태별 전체 개수 (API에서 제공)
  const statusCounts = data?.campaign_count || {
    total: 0,
    pending: 0,
    inquiring: 0,
    in_progress: 0,
    finished: 0
  }

  // DataTable 컬럼 정의
  const columns: ColumnDef<AdminCampaignItemType>[] = [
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
  const actions: TableAction<AdminCampaignItemType>[] = [
    {
      label: '보기',
      icon: <Eye className="w-4 h-4" />,
      onClick: (row: any) => router.push(`/admin/campaigns/${row.campaign_id}`),
      variant: 'ghost',
    },
  ]

  const CampaignDataTable = ({ campaigns }: { campaigns: AdminCampaignItemType[] }) => (
    <DataTable<AdminCampaignItemType>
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
      <div>
        <h1 className="text-3xl font-bold">캠페인 관리</h1>
      </div>

      {/* 필터 컴포넌트 */}
      <CampaignFilters
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        order={order}
        setOrder={setOrder}
        onFilterChange={() => setCurrentPage(1)}
      />

      {/* 테이블 영역 - 로딩/에러 상태 처리 */}
      {isLoading ? (
        <LoadingTable rows={10} columns={6} />
      ) : error ? (
        <ErrorMessage title="오류 발생" message="캠페인 목록을 불러오는데 실패했습니다." onRetry={() => refetch()} />
      ) : (
        <Tabs defaultValue="all" value={selectedTab} onValueChange={(value) => {
          setSelectedTab(value)
          setCurrentPage(1) // 탭 변경시 1페이지로 리셋
        }} className="space-y-4">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="all">
              전체 ({statusCounts.total})
            </TabsTrigger>
            <TabsTrigger value="planning" className="data-[state=active]:bg-gray-100">
              계획중 ({statusCounts.pending})
            </TabsTrigger>
            <TabsTrigger value="inquiring" className="data-[state=active]:bg-yellow-100">
              문의중 ({statusCounts.inquiring})
            </TabsTrigger>
            <TabsTrigger value="in_progress" className="data-[state=active]:bg-blue-100">
              진행중 ({statusCounts.in_progress})
            </TabsTrigger>
            <TabsTrigger value="completed" className="data-[state=active]:bg-green-100">
              종료 ({statusCounts.finished})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="mt-0">
            <CampaignDataTable campaigns={campaigns} />
          </TabsContent>
          <TabsContent value="planning" className="mt-0">
            <CampaignDataTable campaigns={campaigns} />
          </TabsContent>
          <TabsContent value="inquiring" className="mt-0">
            <CampaignDataTable campaigns={campaigns} />
          </TabsContent>
          <TabsContent value="in_progress" className="mt-0">
            <CampaignDataTable campaigns={campaigns} />
          </TabsContent>
          <TabsContent value="completed" className="mt-0">
            <CampaignDataTable campaigns={campaigns} />
          </TabsContent>
        </Tabs>
      )}
    </div>
  )
}