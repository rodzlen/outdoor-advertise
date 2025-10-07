'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Eye, MessageSquare, Calendar, User, Tag } from 'lucide-react'
import type { Inquiry } from '@/lib/server/mockDb'
import { format } from 'date-fns'
import { ko } from 'date-fns/locale'
import { DataTable, type ColumnDef, type TableAction } from '@/app/admin/_source/components/data-table'

export default function InquiriesListPage() {
  const router = useRouter()
  const [inquiries, setInquiries] = useState<Inquiry[]>([])
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchInquiries()
  }, [])

  const fetchInquiries = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/admin/inquiries')
      const data = await response.json()
      setInquiries(data.inquiries || [])
    } catch (error) {
      console.error('Failed to fetch inquiries:', error)
    } finally {
      setLoading(false)
    }
  }

  // 상태 필터링
  const filteredInquiries = inquiries.filter(inquiry => {
    const matchesStatus = statusFilter === 'all' || inquiry.status === statusFilter
    return matchesStatus
  })

  const getStatusBadge = (status: Inquiry['status']) => {
    const variants = {
      pending: { label: '대기중', className: 'bg-yellow-100 text-yellow-800' },
      processing: { label: '처리중', className: 'bg-blue-100 text-blue-800' },
      completed: { label: '완료', className: 'bg-green-100 text-green-800' },
      cancelled: { label: '취소', className: 'bg-gray-100 text-gray-800' }
    }
    const variant = variants[status]
    return <Badge className={variant.className}>{variant.label}</Badge>
  }

  const stats = {
    total: inquiries.length,
    pending: inquiries.filter(i => i.status === 'pending').length,
    processing: inquiries.filter(i => i.status === 'processing').length,
    completed: inquiries.filter(i => i.status === 'completed').length
  }

  // DataTable 컬럼 정의
  const columns: ColumnDef<Inquiry>[] = [
    {
      key: 'id',
      label: 'ID',
      sortable: true,
      width: 100,
      render: (value: string) => <span className="font-medium">{value}</span>,
    },
    {
      key: 'subject',
      label: '제목',
      sortable: true,
      searchable: true,
      render: (value: string, row) => (
        <div className="max-w-[300px]">
          <p className="font-medium truncate">{value}</p>
          <p className="text-sm text-gray-500 truncate">{row.message}</p>
        </div>
      ),
    },
    {
      key: 'user',
      label: '문의자',
      sortable: true,
      searchable: true,
      render: (value: Inquiry['user']) => value?.name || '알 수 없음',
    },
    {
      key: 'status',
      label: '상태',
      sortable: true,
      render: (value: Inquiry['status']) => getStatusBadge(value),
    },
    {
      key: 'createdAt',
      label: '작성일',
      sortable: true,
      render: (value: string) => format(new Date(value), 'yyyy.MM.dd', { locale: ko }),
    },
  ]

  // DataTable 액션 정의
  const actions: TableAction<Inquiry>[] = [
    {
      label: '보기',
      icon: <Eye className="w-4 h-4" />,
      onClick: (row) => router.push(`/admin/inquiries/${row.id}`),
      variant: 'ghost',
    },
  ]

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* 헤더 */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">예약 문의 관리</h1>
          <p className="text-gray-500 mt-1">사용자 문의를 확인하고 답변하세요</p>
        </div>
      </div>

      {/* 통계 카드 */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">전체 문의</p>
              <p className="text-2xl font-bold">{stats.total}</p>
            </div>
            <MessageSquare className="h-8 w-8 text-gray-400" />
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">대기중</p>
              <p className="text-2xl font-bold text-yellow-600">{stats.pending}</p>
            </div>
            <Calendar className="h-8 w-8 text-yellow-400" />
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">처리중</p>
              <p className="text-2xl font-bold text-blue-600">{stats.processing}</p>
            </div>
            <User className="h-8 w-8 text-blue-400" />
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">완료</p>
              <p className="text-2xl font-bold text-green-600">{stats.completed}</p>
            </div>
            <Tag className="h-8 w-8 text-green-400" />
          </div>
        </Card>
      </div>

      {/* 필터 */}
      <Card className="p-4">
        <div className="flex gap-4">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="상태" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">전체 상태</SelectItem>
              <SelectItem value="pending">대기중</SelectItem>
              <SelectItem value="processing">처리중</SelectItem>
              <SelectItem value="completed">완료</SelectItem>
              <SelectItem value="cancelled">취소</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      {/* 문의 목록 DataTable */}
      <DataTable<Inquiry>
        columns={columns}
        data={filteredInquiries}
        searchKey="subject"
        actions={actions}
        onRowClick={(row) => router.push(`/admin/inquiries/${row.id}`)}
        exportable
        pageSize={25}
        pageSizeOptions={[10, 25, 50, 100]}
        loading={loading}
        emptyMessage="문의가 없습니다."
      />
    </div>
  )
}