'use client'

import { useState, use } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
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
  XCircle,
  Clock,
  Calendar,
  DollarSign,
  Building,
  MapPin,
  ArrowLeft,
  Edit,
  Trash2,
  Mail,
  Phone,
  User,
} from 'lucide-react'
import Link from 'next/link'
import { formatDate } from '@/lib/utils'

// Mock data for campaign detail
const mockCampaign = {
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
  updatedAt: '2025-01-15',
  description: '삼성전자의 여름 시즌 신제품 프로모션 캠페인입니다. 주요 타겟은 20-40대 직장인이며, 강남역 일대 주요 전광판을 통해 집중적인 마케팅을 진행할 예정입니다.',
  objectives: [
    '브랜드 인지도 향상',
    '신제품 홍보',
    '매출 20% 증대',
  ],
  targetAudience: '20-40대 직장인, 테크 얼리어답터',
  kpis: {
    impressions: 10000000,
    clicks: 50000,
    conversions: 5000,
  },
  contact: {
    name: '김철수',
    email: 'kim@samsung.com',
    phone: '010-1234-5678',
    department: '마케팅팀',
  },
  media: [
    {
      id: '1',
      name: '강남역 메인 전광판',
      category: 'billboard',
      price: 10000000,
      duration: '1개월',
    },
    {
      id: '2',
      name: '삼성역 코엑스 전광판',
      category: 'billboard',
      price: 15000000,
      duration: '1개월',
    },
    {
      id: '3',
      name: '신논현역 지하철 광고',
      category: 'subway',
      price: 5000000,
      duration: '1개월',
    },
    {
      id: '4',
      name: '역삼역 버스정류장',
      category: 'busStop',
      price: 8000000,
      duration: '1개월',
    },
    {
      id: '5',
      name: '선릉역 오피스 빌딩',
      category: 'billboard',
      price: 12000000,
      duration: '1개월',
    },
  ],
  approvalHistory: [
    {
      date: '2025-01-15',
      action: '캠페인 제출',
      user: '김철수 (삼성전자)',
      note: '초기 제출',
    },
  ],
}

export default function CampaignDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const router = useRouter()
  const [feedback, setFeedback] = useState('')
  const [isApproving, setIsApproving] = useState(false)
  const [isRejecting, setIsRejecting] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const handleApprove = async () => {
    setIsApproving(true)
    // TODO: API call to approve campaign
    await new Promise((resolve) => setTimeout(resolve, 1000))
    setIsApproving(false)
    router.push('/admin/campaigns/list')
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
    setIsDeleting(true)
    // TODO: API call to delete campaign
    await new Promise((resolve) => setTimeout(resolve, 1000))
    setIsDeleting(false)
    router.push('/admin/campaigns/list')
  }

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
          <h1 className="text-3xl font-bold">{mockCampaign.name}</h1>
          {getStatusBadge(mockCampaign.status)}
        </div>
        <div className="flex gap-2">
          {mockCampaign.status === 'pending' && (
            <>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="default" className="bg-green-600 hover:bg-green-700">
                    <CheckCircle className="h-4 w-4 mr-2" />
                    승인
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>캠페인을 승인하시겠습니까?</AlertDialogTitle>
                    <AlertDialogDescription>
                      이 캠페인을 승인하면 광고주가 매체 예약을 진행할 수 있습니다.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>취소</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleApprove}
                      disabled={isApproving}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      {isApproving ? '처리중...' : '승인'}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive">
                    <XCircle className="h-4 w-4 mr-2" />
                    거절
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>캠페인을 거절하시겠습니까?</AlertDialogTitle>
                    <AlertDialogDescription>
                      거절 사유를 입력해주세요. 광고주에게 전달됩니다.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <Textarea
                    placeholder="거절 사유를 입력하세요..."
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    className="min-h-[100px]"
                  />
                  <AlertDialogFooter>
                    <AlertDialogCancel>취소</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleReject}
                      disabled={isRejecting || !feedback.trim()}
                      className="bg-red-600 hover:bg-red-700"
                    >
                      {isRejecting ? '처리중...' : '거절'}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </>
          )}
          <Link href={`/admin/campaigns/${resolvedParams.id}/edit`}>
            <Button variant="outline">
              <Edit className="h-4 w-4 mr-2" />
              수정
            </Button>
          </Link>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive">
                <Trash2 className="h-4 w-4 mr-2" />
                삭제
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>캠페인을 삭제하시겠습니까?</AlertDialogTitle>
                <AlertDialogDescription>
                  이 작업은 되돌릴 수 없습니다. 캠페인과 관련된 모든 데이터가 영구적으로 삭제됩니다.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>취소</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="bg-red-600 hover:bg-red-700"
                >
                  {isDeleting ? '삭제 중...' : '삭제'}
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
                  <p className="text-sm text-muted-foreground">광고주</p>
                  <p className="font-medium flex items-center gap-2">
                    <Building className="h-4 w-4" />
                    {mockCampaign.advertiser}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">광고주 유형</p>
                  <p className="font-medium">
                    {mockCampaign.advertiserType === 'enterprise' ? '대기업' :
                     mockCampaign.advertiserType === 'local' ? '지역업체' : '개인'}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">예산</p>
                  <p className="font-medium flex items-center gap-2">
                    <DollarSign className="h-4 w-4" />
                    ₩{mockCampaign.budget.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">기간</p>
                  <p className="font-medium flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    {mockCampaign.startDate} ~ {mockCampaign.endDate}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">등록일</p>
                  <p className="font-medium">{formatDate(mockCampaign.createdAt)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">수정일</p>
                  <p className="font-medium">{formatDate(mockCampaign.updatedAt)}</p>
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
                <p className="text-sm">{mockCampaign.description}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-2">목표</p>
                <ul className="list-disc list-inside space-y-1">
                  {mockCampaign.objectives.map((obj, idx) => (
                    <li key={idx} className="text-sm">{obj}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-2">타겟 오디언스</p>
                <p className="text-sm">{mockCampaign.targetAudience}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-2">KPI</p>
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-muted/50 p-3 rounded">
                    <p className="text-sm text-muted-foreground">노출수</p>
                    <p className="font-semibold">{mockCampaign.kpis.impressions.toLocaleString()}</p>
                  </div>
                  <div className="bg-muted/50 p-3 rounded">
                    <p className="text-sm text-muted-foreground">클릭수</p>
                    <p className="font-semibold">{mockCampaign.kpis.clicks.toLocaleString()}</p>
                  </div>
                  <div className="bg-muted/50 p-3 rounded">
                    <p className="text-sm text-muted-foreground">전환수</p>
                    <p className="font-semibold">{mockCampaign.kpis.conversions.toLocaleString()}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>선택된 매체 ({mockCampaign.media.length}개)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {mockCampaign.media.map((media) => (
                  <div key={media.id} className="flex items-center justify-between p-3 border rounded">
                    <div>
                      <p className="font-medium">{media.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {media.category === 'billboard' ? '전광판' :
                         media.category === 'subway' ? '지하철' :
                         media.category === 'busStop' ? '버스정류장' : '아파트'} · {media.duration}
                      </p>
                    </div>
                    <p className="font-semibold">₩{media.price.toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>담당자 정보</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{mockCampaign.contact.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{mockCampaign.contact.email}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{mockCampaign.contact.phone}</span>
              </div>
              <div className="flex items-center gap-2">
                <Building className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{mockCampaign.contact.department}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>승인 이력</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {mockCampaign.approvalHistory.map((history, idx) => (
                  <div key={idx} className="border-l-2 border-primary pl-3">
                    <p className="text-sm font-medium">{history.action}</p>
                    <p className="text-xs text-muted-foreground">
                      {history.user} · {formatDate(history.date)}
                    </p>
                    {history.note && (
                      <p className="text-sm mt-1">{history.note}</p>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}