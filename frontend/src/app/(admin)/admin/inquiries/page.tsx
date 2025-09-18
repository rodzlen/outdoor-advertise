'use client'

import { useState, useEffect } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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
import { Badge } from '@/components/ui/badge'
import { Search, Filter, Eye, MessageSquare, Calendar, User, Tag } from 'lucide-react'
import { useRouter } from 'next/navigation'
import type { Inquiry } from '@/lib/server/mockDb'
import { format } from 'date-fns'
import { ko } from 'date-fns/locale'

export default function InquiriesListPage() {
  const router = useRouter()
  const [inquiries, setInquiries] = useState<Inquiry[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [priorityFilter, setPriorityFilter] = useState<string>('all')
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

  const filteredInquiries = inquiries.filter(inquiry => {
    const matchesSearch = searchQuery === '' ||
      inquiry.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inquiry.message.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inquiry.user?.name?.toLowerCase().includes(searchQuery.toLowerCase())

    const matchesStatus = statusFilter === 'all' || inquiry.status === statusFilter
    const matchesType = typeFilter === 'all' || inquiry.type === typeFilter
    const matchesPriority = priorityFilter === 'all' || inquiry.priority === priorityFilter

    return matchesSearch && matchesStatus && matchesType && matchesPriority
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

  const getTypeBadge = (type: Inquiry['type']) => {
    const labels = {
      reservation: '예약 문의',
      general: '일반 문의',
      price: '가격 문의',
      technical: '기술 문의'
    }
    return <Badge variant="outline">{labels[type]}</Badge>
  }

  const getPriorityBadge = (priority: Inquiry['priority']) => {
    const variants = {
      low: { label: '낮음', className: 'bg-gray-100 text-gray-600' },
      medium: { label: '보통', className: 'bg-blue-100 text-blue-600' },
      high: { label: '높음', className: 'bg-orange-100 text-orange-600' },
      urgent: { label: '긴급', className: 'bg-red-100 text-red-600' }
    }
    const variant = variants[priority]
    return <Badge className={variant.className}>{variant.label}</Badge>
  }

  const getCategoryLabel = (category: Inquiry['category']) => {
    const labels = {
      media: '매체',
      campaign: '캠페인',
      account: '계정',
      other: '기타'
    }
    return labels[category]
  }

  const handleViewInquiry = (id: string) => {
    router.push(`/admin/inquiries/${id}`)
  }

  const stats = {
    total: inquiries.length,
    pending: inquiries.filter(i => i.status === 'pending').length,
    processing: inquiries.filter(i => i.status === 'processing').length,
    completed: inquiries.filter(i => i.status === 'completed').length
  }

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

      {/* 필터 및 검색 */}
      <Card className="p-6">
        <div className="space-y-4">
          <div className="flex gap-4 flex-wrap">
            <div className="flex-1 min-w-[250px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="제목, 내용, 작성자로 검색"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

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

            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="유형" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">전체 유형</SelectItem>
                <SelectItem value="reservation">예약 문의</SelectItem>
                <SelectItem value="general">일반 문의</SelectItem>
                <SelectItem value="price">가격 문의</SelectItem>
                <SelectItem value="technical">기술 문의</SelectItem>
              </SelectContent>
            </Select>

            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="우선순위" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">전체 우선순위</SelectItem>
                <SelectItem value="low">낮음</SelectItem>
                <SelectItem value="medium">보통</SelectItem>
                <SelectItem value="high">높음</SelectItem>
                <SelectItem value="urgent">긴급</SelectItem>
              </SelectContent>
            </Select>

            <Button variant="outline" size="icon">
              <Filter className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>

      {/* 문의 목록 테이블 */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID</TableHead>
              <TableHead>제목</TableHead>
              <TableHead>작성자</TableHead>
              <TableHead>유형</TableHead>
              <TableHead>카테고리</TableHead>
              <TableHead>우선순위</TableHead>
              <TableHead>상태</TableHead>
              <TableHead>작성일</TableHead>
              <TableHead>작업</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8">
                  데이터를 불러오는 중...
                </TableCell>
              </TableRow>
            ) : filteredInquiries.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8">
                  문의가 없습니다
                </TableCell>
              </TableRow>
            ) : (
              filteredInquiries.map((inquiry) => (
                <TableRow key={inquiry.id} className="cursor-pointer hover:bg-gray-50">
                  <TableCell className="font-medium">{inquiry.id}</TableCell>
                  <TableCell>
                    <div className="max-w-[300px]">
                      <p className="font-medium truncate">{inquiry.subject}</p>
                      <p className="text-sm text-gray-500 truncate">{inquiry.message}</p>
                    </div>
                  </TableCell>
                  <TableCell>{inquiry.user?.name || '알 수 없음'}</TableCell>
                  <TableCell>{getTypeBadge(inquiry.type)}</TableCell>
                  <TableCell>{getCategoryLabel(inquiry.category)}</TableCell>
                  <TableCell>{getPriorityBadge(inquiry.priority)}</TableCell>
                  <TableCell>{getStatusBadge(inquiry.status)}</TableCell>
                  <TableCell>
                    {format(new Date(inquiry.createdAt), 'yyyy.MM.dd', { locale: ko })}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleViewInquiry(inquiry.id)}
                    >
                      <Eye className="h-4 w-4 mr-1" />
                      보기
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  )
}