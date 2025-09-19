'use client'

import { useState, use, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import type { Campaign } from '@/lib/server/mockDb'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import {
  CheckCircle,
  FileText,
  MessageSquare,
  Play,
  Calendar,
  DollarSign,
  Building,
  ArrowLeft,
  Edit,
  Trash2,
  Mail,
  Phone,
  User,
} from 'lucide-react'
import Link from 'next/link'
import { formatDate } from '@/lib/utils'

interface ExtendedCampaign extends Campaign {
  contact?: {
    name: string
    email: string
    phone: string
    department: string
  }
  approvalHistory?: {
    date: string
    action: string
    user: string
    note: string
  }[]
}

export default function CampaignDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const router = useRouter()
  const [campaign, setCampaign] = useState<ExtendedCampaign | null>(null)
  const [loading, setLoading] = useState(true)
  const [feedback, setFeedback] = useState('')
  const [isApproving, setIsApproving] = useState(false)
  const [isRejecting, setIsRejecting] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    fetchCampaign()
  }, [resolvedParams.id])

  const fetchCampaign = async () => {
    try {
      const response = await fetch(`/api/admin/campaigns/${resolvedParams.id}`)
      if (response.ok) {
        const data = await response.json()
        setCampaign(data)
      } else if (response.status === 404) {
        router.push('/admin/campaigns/list')
      }
    } catch (error) {
      console.error('Failed to fetch campaign:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async () => {
    if (!campaign) return
    setIsApproving(true)
    try {
      const response = await fetch(`/api/admin/campaigns/${campaign.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'in_progress' }),
      })
      if (response.ok) {
        router.push('/admin/campaigns/list')
      }
    } catch (error) {
      console.error('Failed to approve campaign:', error)
    } finally {
      setIsApproving(false)
    }
  }

  const handleReject = async () => {
    if (!feedback.trim()) {
      alert('거절 사유를 입력해주세요.')
      return
    }
    setIsRejecting(true)
    // TODO: API call to reject campaign with feedback
    await new Promise((resolve) => setTimeout(resolve, 1000))
    setIsRejecting(false)
    router.push('/admin/campaigns/list')
  }

  const handleDelete = async () => {
    if (!campaign) return
    setIsDeleting(true)
    try {
      const response = await fetch(`/api/admin/campaigns/${campaign.id}`, {
        method: 'DELETE',
      })
      if (response.ok) {
        router.push('/admin/campaigns/list')
      }
    } catch (error) {
      console.error('Failed to delete campaign:', error)
    } finally {
      setIsDeleting(false)
    }
  }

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

  if (!campaign) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">캠페인을 찾을 수 없습니다.</p>
        <Link href="/admin/campaigns/list">
          <Button className="mt-4">캠페인 목록으로</Button>
        </Link>
      </div>
    )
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/campaigns/list">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              목록으로
            </Button>
          </Link>
          <h1 className="text-3xl font-bold">{campaign.name}</h1>
          {getStatusBadge(campaign.status)}
        </div>
        <div className="flex gap-2">
          {campaign.status === 'inquiring' && (
            <>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="default" className="bg-blue-600 hover:bg-blue-700">
                    <CheckCircle className="h-4 w-4 mr-2" />
                    예약 승인 (진행중으로 변경)
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>예약을 승인하시겠습니까?</AlertDialogTitle>
                    <AlertDialogDescription>
                      이 캠페인의 예약을 승인하면 진행중 상태로 변경됩니다.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>취소</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleApprove}
                      disabled={isApproving}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      {isApproving ? '처리중...' : '승인'}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline">
                    <MessageSquare className="h-4 w-4 mr-2" />
                    추가 문의 필요
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>추가 정보를 요청하시겠습니까?</AlertDialogTitle>
                    <AlertDialogDescription>
                      광고주에게 추가 정보를 요청할 내용을 입력해주세요.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <Textarea
                    placeholder="요청 사항을 입력하세요..."
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    className="min-h-[100px]"
                  />
                  <AlertDialogFooter>
                    <AlertDialogCancel>취소</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleReject}
                      disabled={isRejecting}
                    >
                      {isRejecting ? '처리중...' : '전송'}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </>
          )}
          <Link href={`/admin/campaigns/${campaign.id}/edit`}>
            <Button variant="outline">
              <Edit className="h-4 w-4 mr-2" />
              편집
            </Button>
          </Link>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" size="icon">
                <Trash2 className="h-4 w-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>캠페인을 삭제하시겠습니까?</AlertDialogTitle>
                <AlertDialogDescription>
                  이 작업은 되돌릴 수 없습니다. 캠페인과 관련된 모든 데이터가 삭제됩니다.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>취소</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="bg-red-600 hover:bg-red-700"
                >
                  {isDeleting ? '삭제중...' : '삭제'}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>기본 정보</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">광고주 유형</p>
                  <p className="font-medium flex items-center gap-2">
                    <Building className="h-4 w-4" />
                    {campaign.advertiserType === 'enterprise' ? '기업 광고주' : '로컬 광고주'}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">예산</p>
                  <p className="font-medium flex items-center gap-2">
                    ₩{campaign.budget.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">기간</p>
                  <p className="font-medium flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    {campaign.startDate} ~ {campaign.endDate}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">매체 수</p>
                  <p className="font-medium">{campaign.selectedMedia?.length || 0}개</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">등록일</p>
                  <p className="font-medium">{formatDate(campaign.createdAt)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">수정일</p>
                  <p className="font-medium">{formatDate(campaign.updatedAt)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>캠페인 상세</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground mb-2">설명</p>
                <p className="text-sm">{campaign.description || '설명이 없습니다.'}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-2">목표</p>
                <ul className="list-disc list-inside space-y-1">
                  {campaign.objectives?.length ? (
                    campaign.objectives.map((obj, idx) => (
                      <li key={idx} className="text-sm">{obj}</li>
                    ))
                  ) : (
                    <li className="text-sm">목표가 설정되지 않았습니다.</li>
                  )}
                </ul>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-2">타겟 오디언스</p>
                <p className="text-sm">{campaign.targetAudience || '타겟 오디언스가 설정되지 않았습니다.'}</p>
              </div>
            </CardContent>
          </Card>

          {campaign.selectedMedia && campaign.selectedMedia.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>선택된 매체 ({campaign.selectedMedia.length}개)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {campaign.selectedMedia.map((media) => (
                    <div key={media.mediaId} className="flex items-center justify-between p-3 border rounded">
                      <div>
                        <p className="font-medium">{media.mediaName}</p>
                      </div>
                      <div className="text-right">
                        {media.options.map((opt) => (
                          <div key={opt.optionId}>
                            <p className="font-medium">₩{opt.price.toLocaleString()}</p>
                            <p className="text-sm text-muted-foreground">{opt.duration}일</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                  <div className="pt-3 border-t">
                    <div className="flex justify-between">
                      <p className="font-medium">총 비용</p>
                      <p className="text-xl font-bold">
                        ₩{campaign.selectedMedia
                          .reduce((sum, m) =>
                            sum + m.options.reduce((optSum, opt) => optSum + opt.price, 0), 0
                          ).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          {campaign.contact && (
            <Card>
              <CardHeader>
                <CardTitle>
                  <User className="inline-block mr-2 h-4 w-4" />
                  담당자 정보
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-sm text-muted-foreground">이름</p>
                  <p className="font-medium">{campaign.contact.name}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">부서</p>
                  <p className="font-medium">{campaign.contact.department}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground flex items-center gap-1">
                    <Mail className="h-3 w-3" />
                    이메일
                  </p>
                  <p className="font-medium">{campaign.contact.email}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground flex items-center gap-1">
                    <Phone className="h-3 w-3" />
                    연락처
                  </p>
                  <p className="font-medium">{campaign.contact.phone}</p>
                </div>
              </CardContent>
            </Card>
          )}

          {campaign.approvalHistory && campaign.approvalHistory.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>승인 이력</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {campaign.approvalHistory.map((history, index) => (
                    <div key={index} className="border-l-2 pl-4 pb-3">
                      <p className="text-sm text-muted-foreground">{formatDate(history.date)}</p>
                      <p className="font-medium">{history.action}</p>
                      <p className="text-sm">
                        {history.user} - {history.note}
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}