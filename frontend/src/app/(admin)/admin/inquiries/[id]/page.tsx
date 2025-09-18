'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { useToast } from '@/hooks/use-toast'
import {
  ArrowLeft,
  User,
  Calendar,
  Tag,
  MessageSquare,
  FileText,
  CheckCircle,
  Clock,
  AlertCircle,
  Link,
  Send,
  Save
} from 'lucide-react'
import type { Inquiry } from '@/lib/server/mockDb'
import { format } from 'date-fns'
import { ko } from 'date-fns/locale'

export default function InquiryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const router = useRouter()
  const { toast } = useToast()
  const [inquiry, setInquiry] = useState<Inquiry | null>(null)
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)
  const [adminResponse, setAdminResponse] = useState('')
  const [internalNote, setInternalNote] = useState('')
  const [status, setStatus] = useState<Inquiry['status']>('pending')
  const [priority, setPriority] = useState<Inquiry['priority']>('medium')

  useEffect(() => {
    fetchInquiry()
  }, [resolvedParams.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const fetchInquiry = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/admin/inquiries/${resolvedParams.id}`)
      if (!response.ok) {
        throw new Error('문의를 불러오는데 실패했습니다')
      }
      const data = await response.json()
      setInquiry(data)
      setAdminResponse(data.adminResponse || '')
      setInternalNote(data.internalNote || '')
      setStatus(data.status)
      setPriority(data.priority)
    } catch (error) {
      console.error('Failed to fetch inquiry:', error)
      toast({
        title: '오류',
        description: '문의를 불러오는데 실패했습니다',
        variant: 'destructive'
      })
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateInquiry = async () => {
    try {
      setUpdating(true)
      const response = await fetch(`/api/admin/inquiries/${resolvedParams.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status,
          priority,
          adminResponse,
          internalNote,
        }),
      })

      if (!response.ok) {
        throw new Error('문의 업데이트에 실패했습니다')
      }

      const updatedInquiry = await response.json()
      setInquiry(updatedInquiry)

      toast({
        title: '성공',
        description: '문의가 성공적으로 업데이트되었습니다',
      })
    } catch (error) {
      console.error('Failed to update inquiry:', error)
      toast({
        title: '오류',
        description: '문의 업데이트에 실패했습니다',
        variant: 'destructive'
      })
    } finally {
      setUpdating(false)
    }
  }

  const handleSendResponse = async () => {
    if (!adminResponse.trim()) {
      toast({
        title: '알림',
        description: '답변 내용을 입력해주세요',
        variant: 'destructive'
      })
      return
    }

    await handleUpdateInquiry()
  }

  if (loading) {
    return (
      <div className="container mx-auto py-6">
        <Card className="p-8">
          <div className="text-center">데이터를 불러오는 중...</div>
        </Card>
      </div>
    )
  }

  if (!inquiry) {
    return (
      <div className="container mx-auto py-6">
        <Card className="p-8">
          <div className="text-center">문의를 찾을 수 없습니다</div>
        </Card>
      </div>
    )
  }

  const getStatusBadge = (status: Inquiry['status']) => {
    const variants = {
      pending: { label: '대기중', className: 'bg-yellow-100 text-yellow-800', icon: Clock },
      processing: { label: '처리중', className: 'bg-blue-100 text-blue-800', icon: AlertCircle },
      completed: { label: '완료', className: 'bg-green-100 text-green-800', icon: CheckCircle },
      cancelled: { label: '취소', className: 'bg-gray-100 text-gray-800', icon: AlertCircle }
    }
    const variant = variants[status]
    const Icon = variant.icon
    return (
      <Badge className={`${variant.className} flex items-center gap-1`}>
        <Icon className="h-3 w-3" />
        {variant.label}
      </Badge>
    )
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

  const getTypeLabel = (type: Inquiry['type']) => {
    const labels = {
      reservation: '예약 문의',
      general: '일반 문의',
      price: '가격 문의',
      technical: '기술 문의'
    }
    return labels[type]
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

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* 헤더 */}
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push('/admin/inquiries')}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">문의 상세</h1>
            <p className="text-gray-500 mt-1">#{inquiry.id}</p>
          </div>
        </div>
        <div className="flex gap-2">
          {getStatusBadge(inquiry.status)}
          {getPriorityBadge(inquiry.priority)}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 문의 내용 */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>문의 내용</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-sm text-gray-500">제목</Label>
                <p className="text-lg font-medium">{inquiry.subject}</p>
              </div>

              <div>
                <Label className="text-sm text-gray-500">내용</Label>
                <div className="bg-gray-50 rounded-lg p-4 whitespace-pre-wrap">
                  {inquiry.message}
                </div>
              </div>

              {inquiry.attachments && inquiry.attachments.length > 0 && (
                <div>
                  <Label className="text-sm text-gray-500">첨부파일</Label>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {inquiry.attachments.map((file, index) => (
                      <Badge key={index} variant="outline">
                        <FileText className="h-3 w-3 mr-1" />
                        {file}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 답변 섹션 */}
          <Card>
            <CardHeader>
              <CardTitle>관리자 답변</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="response">답변 내용</Label>
                <Textarea
                  id="response"
                  placeholder="답변을 입력하세요..."
                  value={adminResponse}
                  onChange={(e) => setAdminResponse(e.target.value)}
                  rows={6}
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="note">내부 메모 (사용자에게 보이지 않음)</Label>
                <Textarea
                  id="note"
                  placeholder="내부 메모를 입력하세요..."
                  value={internalNote}
                  onChange={(e) => setInternalNote(e.target.value)}
                  rows={3}
                  className="mt-2"
                />
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={handleSendResponse}
                  disabled={updating}
                  className="flex-1"
                >
                  <Send className="h-4 w-4 mr-2" />
                  답변 전송
                </Button>
                <Button
                  variant="outline"
                  onClick={handleUpdateInquiry}
                  disabled={updating}
                >
                  <Save className="h-4 w-4 mr-2" />
                  저장
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 사이드바 정보 */}
        <div className="space-y-6">
          {/* 상태 관리 */}
          <Card>
            <CardHeader>
              <CardTitle>상태 관리</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="status">상태</Label>
                <Select value={status} onValueChange={(value) => setStatus(value as Inquiry['status'])}>
                  <SelectTrigger id="status" className="mt-2">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">대기중</SelectItem>
                    <SelectItem value="processing">처리중</SelectItem>
                    <SelectItem value="completed">완료</SelectItem>
                    <SelectItem value="cancelled">취소</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* 문의 정보 */}
          <Card>
            <CardHeader>
              <CardTitle>문의 정보</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2">
                <Tag className="h-4 w-4 text-gray-400" />
                <span className="text-sm text-gray-500">유형:</span>
                <span className="text-sm font-medium">{getTypeLabel(inquiry.type)}</span>
              </div>

              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-gray-400" />
                <span className="text-sm text-gray-500">카테고리:</span>
                <span className="text-sm font-medium">{getCategoryLabel(inquiry.category)}</span>
              </div>

              {inquiry.relatedId && inquiry.relatedType && (
                <div className="flex items-center gap-2">
                  <Link className="h-4 w-4 text-gray-400" />
                  <span className="text-sm text-gray-500">관련:</span>
                  <Button
                    variant="link"
                    size="sm"
                    className="p-0 h-auto text-sm"
                    onClick={() => {
                      if (inquiry.relatedType === 'media') {
                        router.push(`/admin/media/${inquiry.relatedId}/view`)
                      } else if (inquiry.relatedType === 'campaign') {
                        router.push(`/admin/campaigns/${inquiry.relatedId}`)
                      }
                    }}
                  >
                    {inquiry.relatedType === 'media' ? '매체' : '캠페인'} #{inquiry.relatedId}
                  </Button>
                </div>
              )}

              <Separator />

              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-gray-400" />
                <span className="text-sm text-gray-500">작성일:</span>
                <span className="text-sm">
                  {format(new Date(inquiry.createdAt), 'yyyy.MM.dd HH:mm', { locale: ko })}
                </span>
              </div>

              {inquiry.respondedAt && (
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-gray-400" />
                  <span className="text-sm text-gray-500">답변일:</span>
                  <span className="text-sm">
                    {format(new Date(inquiry.respondedAt), 'yyyy.MM.dd HH:mm', { locale: ko })}
                  </span>
                </div>
              )}

              {inquiry.completedAt && (
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-gray-400" />
                  <span className="text-sm text-gray-500">완료일:</span>
                  <span className="text-sm">
                    {format(new Date(inquiry.completedAt), 'yyyy.MM.dd HH:mm', { locale: ko })}
                  </span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 작성자 정보 */}
          <Card>
            <CardHeader>
              <CardTitle>작성자 정보</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-gray-400" />
                <span className="text-sm text-gray-500">이름:</span>
                <span className="text-sm font-medium">{inquiry.user?.name || '알 수 없음'}</span>
              </div>

              {inquiry.user?.email && (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-500 ml-6">이메일:</span>
                  <span className="text-sm">{inquiry.user.email}</span>
                </div>
              )}

              {inquiry.user?.phone && (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-500 ml-6">전화번호:</span>
                  <span className="text-sm">{inquiry.user.phone}</span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}