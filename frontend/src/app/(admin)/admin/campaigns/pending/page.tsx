'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Eye, CheckCircle, Clock, AlertCircle } from 'lucide-react'
import Link from 'next/link'
import { DataTable, type ColumnDef, type TableAction } from '@/app/admin/_source/components/data-table'

// Mock data - 승인 대기 중인 캠페인만
interface PendingCampaign {
  id: string
  name: string
  advertiser: string
  advertiserType: string
  status: string
  budget: number
  startDate: string
  endDate: string
  mediaCount: number
  createdAt: string
  priority: string
  waitingDays: number
}

const mockPendingCampaigns: PendingCampaign[] = [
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
  const router = useRouter()
  const [campaigns] = useState<PendingCampaign[]>(mockPendingCampaigns)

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

  // DataTable 컬럼 정의
  const columns: ColumnDef<PendingCampaign>[] = [
    {
      key: 'priority',
      label: '우선순위',
      sortable: true,
      width: 100,
      render: (value: string) => getPriorityBadge(value),
    },
    {
      key: 'name',
      label: '캠페인명',
      sortable: true,
      searchable: true,
      render: (value: string) => <span className="font-medium">{value}</span>,
    },
    {
      key: 'advertiser',
      label: '광고주',
      sortable: true,
      searchable: true,
    },
    {
      key: 'advertiserType',
      label: '유형',
      sortable: true,
      render: (value: string) => getAdvertiserTypeBadge(value),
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
      key: 'mediaCount',
      label: '매체 수',
      align: 'center' as const,
      render: (value: number) => `${value}개`,
    },
    {
      key: 'waitingDays',
      label: '대기일',
      sortable: true,
      align: 'center' as const,
      render: (value: number) => (
        <span className={value > 2 ? 'text-red-600 font-medium' : ''}>
          {value}일
        </span>
      ),
    },
  ]

  // DataTable 액션 정의
  const actions: TableAction<PendingCampaign>[] = [
    {
      label: '검토',
      icon: <Eye className="h-4 w-4" />,
      onClick: (row) => router.push(`/admin/campaigns/${row.id}`),
      variant: 'default',
    },
    {
      label: '승인',
      icon: <CheckCircle className="h-4 w-4" />,
      onClick: (row) => router.push(`/admin/campaigns/${row.id}`),
      variant: 'outline',
    },
  ]

  const hasUrgentCampaigns = campaigns.some((c) => c.waitingDays > 2)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">승인 대기 캠페인</h1>
        <div className="flex items-center gap-4">
          <Badge variant="destructive" className="text-lg px-3 py-1">
            <Clock className="mr-2 h-4 w-4" />
            대기 중: {campaigns.length}건
          </Badge>
          <Link href="/admin/campaigns/list">
            <Button variant="outline">전체 목록 보기</Button>
          </Link>
        </div>
      </div>

      <DataTable<PendingCampaign>
        columns={columns}
        data={campaigns}
        searchKey="name"
        actions={actions}
        onRowClick={(row) => router.push(`/admin/campaigns/${row.id}`)}
        exportable
        pageSize={25}
        pageSizeOptions={[10, 25, 50]}
        emptyMessage="승인 대기 중인 캠페인이 없습니다."
      />

      {hasUrgentCampaigns && (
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