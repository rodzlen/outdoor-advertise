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
  Plus,
} from 'lucide-react'
import Link from 'next/link'

import { LoadingTable } from '@/app/(admin)/admin/_components/loading'
import { ErrorMessage } from '@/app/(admin)/admin/_components/error'
import { useNotification } from '@/app/(admin)/admin/_components/notification'
import { AddMediaModal } from './_source/components/AddMediaModal'
import { EditMediaModal } from './_source/components/EditMediaModal'
import {
  useV1AdminsCampaignsRetrieve2Query,
  useV1AdminsCampaignsRegisterCreateMutation,
  useV1AdminsCampaignsFinishCreateMutation,
  useV1AdminsCampaignsMediaDeleteCreateMutation,
  QUERY_KEY_ADMINS_CAMPAIGN_API,
} from '@/generated/swagger/AdminsCampaign/AdminsCampaign.query'

import type {
  AdminCampaignDetailType,
  StatusEnumType,
} from '@/generated/swagger/@types/data-contracts'

import { useQueryClient } from '@tanstack/react-query'

export default function CampaignDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const router = useRouter()

  const queryClient = useQueryClient()

  const { addNotification } = useNotification()
  const [feedback, setFeedback] = useState('')
  const [isApproving, setIsApproving] = useState(false)
  const [isRejecting, setIsRejecting] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isAddMediaModalOpen, setIsAddMediaModalOpen] = useState(false)
  const [editMediaModal, setEditMediaModal] = useState<{
    isOpen: boolean
    mediaInfo: {
      media_id: number
      name: string
      options: Array<{
        option_id: number
        price: number
        origin_period_value: number
        period_value: number
        period_type: string
        description?: string
      }>
    } | null
  }>({
    isOpen: false,
    mediaInfo: null,
  })

  // API 호출
  const { data, isLoading, error, refetch } = useV1AdminsCampaignsRetrieve2Query({
    variables: {
      campaignId: Number(resolvedParams.id),
    },
  })

  // Mutation 훅
  const registerMutation = useV1AdminsCampaignsRegisterCreateMutation({})
  const finishMutation = useV1AdminsCampaignsFinishCreateMutation({})
  const deleteMediaMutation = useV1AdminsCampaignsMediaDeleteCreateMutation({})

  // 상태를 한글에서 영문으로 변환하는 헬퍼 함수
  const getStatusType = (status?: StatusEnumType): string => {
    switch (status) {
      case '계획중':
        return 'planning'
      case '문의중':
        return 'inquiring'
      case '진행중':
        return 'active'
      case '종료':
        return 'completed'
      default:
        return 'unknown'
    }
  }

  // 매체 편집 가능 여부를 확인하는 헬퍼 함수
  const isMediaEditable = (status?: StatusEnumType): boolean => {
    return status === '문의중'
  }

  const handleApprove = async () => {
    if (!data) return
    setIsApproving(true)
    try {
      await registerMutation.mutateAsync({
        campaignId: Number(resolvedParams.id),
      })

      // 캠페인 상세 정보 및 목록 쿼리 무효화 및 리페치
      await queryClient.invalidateQueries({
        queryKey: QUERY_KEY_ADMINS_CAMPAIGN_API.V_1_ADMINS_CAMPAIGNS_RETRIEVE_2({
          campaignId: Number(resolvedParams.id),
        }),
      })
      // 목록 쿼리를 무효화하고 리페치 완료를 기다림
      await queryClient.refetchQueries({
        queryKey: QUERY_KEY_ADMINS_CAMPAIGN_API.V_1_ADMINS_CAMPAIGNS_RETRIEVE(),
      })

      addNotification({
        type: 'success',
        title: '캠페인이 승인되었습니다.',
        message: '캠페인이 진행중 상태로 변경되었습니다.',
      })
      router.push('/admin/campaigns/list')
    } catch (error) {
      console.error('Failed to approve campaign:', error)

      addNotification({
        type: 'error',
        title: '승인 실패',
        message: '캠페인 승인에 실패했습니다.',
      })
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

  const handleFinish = async () => {
    if (!data) return
    setIsDeleting(true)
    try {
      await finishMutation.mutateAsync({
        campaignId: Number(resolvedParams.id),
      })

      // 캠페인 상세 정보 및 목록 쿼리 무효화 및 리페치
      await queryClient.invalidateQueries({
        queryKey: QUERY_KEY_ADMINS_CAMPAIGN_API.V_1_ADMINS_CAMPAIGNS_RETRIEVE_2({
          campaignId: Number(resolvedParams.id),
        }),
      })
      // 목록 쿼리를 무효화하고 리페치 완료를 기다림
      await queryClient.refetchQueries({
        queryKey: QUERY_KEY_ADMINS_CAMPAIGN_API.V_1_ADMINS_CAMPAIGNS_RETRIEVE(),
      })

      addNotification({
        type: 'success',
        title: '캠페인이 종료되었습니다.',
        message: '캠페인이 성공적으로 종료 상태로 변경되었습니다.',
      })
      router.push('/admin/campaigns/list')
    } catch (error) {
      console.error('Failed to finish campaign:', error)
      addNotification({
        type: 'error',
        title: '종료 실패',
        message: '캠페인 종료에 실패했습니다.',
      })
    } finally {
      setIsDeleting(false)
    }
  }

  const handleAddMediaSuccess = async () => {
    // 캠페인 상세 정보 새로고침
    await queryClient.invalidateQueries({
      queryKey: QUERY_KEY_ADMINS_CAMPAIGN_API.V_1_ADMINS_CAMPAIGNS_RETRIEVE_2({
        campaignId: Number(resolvedParams.id),
      }),
    })

    addNotification({
      type: 'success',
      title: '매체가 추가되었습니다.',
      message: '선택한 매체가 캠페인에 성공적으로 추가되었습니다.',
    })
  }

  const handleEditMedia = (media: any) => {
    setEditMediaModal({
      isOpen: true,
      mediaInfo: {
        media_id: media.media_id,
        name: media.name,
        options: media.options.map((option: any) => ({
          option_id: option.option_id,
          price: option.price,
          origin_period_value: option.origin_period_value,
          period_value: option.period_value,
          period_type: option.period_type,
          description: option.description,
        })),
      },
    })
  }

  const handleEditMediaSuccess = async () => {
    // 캠페인 상세 정보 새로고침
    await queryClient.invalidateQueries({
      queryKey: QUERY_KEY_ADMINS_CAMPAIGN_API.V_1_ADMINS_CAMPAIGNS_RETRIEVE_2({
        campaignId: Number(resolvedParams.id),
      }),
    })
  }

  const handleDeleteMedia = async (mediaId: number) => {
    try {
      // API 호출 시 body에 media_ids를 포함 (백엔드 수정 후 사용 예정)
      await deleteMediaMutation.mutateAsync({
        campaignId: Number(resolvedParams.id),
        // @ts-ignore - 백엔드에서 request body 타입 추가 후 제거 예정
        data: {
          media_ids: [mediaId],
        },
      })

      // 캠페인 상세 정보 새로고침
      await queryClient.invalidateQueries({
        queryKey: QUERY_KEY_ADMINS_CAMPAIGN_API.V_1_ADMINS_CAMPAIGNS_RETRIEVE_2({
          campaignId: Number(resolvedParams.id),
        }),
      })

      addNotification({
        type: 'success',
        title: '매체가 삭제되었습니다.',
        message: '선택한 매체가 캠페인에서 성공적으로 제거되었습니다.',
      })
    } catch (error) {
      console.error('Failed to delete media:', error)
      addNotification({
        type: 'error',
        title: '삭제 실패',
        message: '매체 삭제에 실패했습니다.',
      })
    }
  }

  if (isLoading) {
    return <LoadingTable rows={10} columns={2} />
  }

  if (error || !data) {
    return (
      <ErrorMessage
        title="오류 발생"
        message="캠페인 정보를 불러오는데 실패했습니다."
        onRetry={() => refetch()}
      />
    )
  }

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

  // 캠페인 상태 확인
  const campaignStatus = data.campaign_info.status as StatusEnumType

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/campaigns/list">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              목록으로
            </Button>
          </Link>
          <h1 className="text-3xl font-bold">{data.campaign_info.title}</h1>
          {getStatusBadge(campaignStatus)}
        </div>
        <div className="flex gap-2">
          {campaignStatus === '진행중' && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="default" className="rounded-lg bg-red-600 hover:bg-red-700">
                  <CheckCircle className="mr-2 h-4 w-4" />
                  캠페인 종료
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>캠페인을 종료하시겠습니까?</AlertDialogTitle>
                  <AlertDialogDescription>
                    이 캠페인을 종료하면 더 이상 진행할 수 없습니다.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>취소</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleFinish}
                    disabled={isDeleting}
                    className="bg-red-600 hover:bg-red-700"
                  >
                    {isDeleting ? '처리중...' : '종료'}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}

          {campaignStatus === '문의중' && (
            <>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="default" className="rounded-lg bg-blue-600 hover:bg-blue-700">
                    <CheckCircle className="mr-2 h-4 w-4" />
                    예약 승인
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
                <AlertDialogContent>
                  <Textarea
                    placeholder="요청 사항을 입력하세요..."
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    className="min-h-[100px]"
                  />
                  <AlertDialogFooter>
                    <AlertDialogCancel>취소</AlertDialogCancel>
                    <AlertDialogAction onClick={handleReject} disabled={isRejecting}>
                      {isRejecting ? '처리중...' : '전송'}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </>
          )}
          <Link href={`/admin/campaigns/${data.campaign_info.campaign_id}/edit`}>
            <Button variant="outline" className="rounded-lg">
              <Edit className="mr-2 h-4 w-4" />
              편집
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>기본 정보</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-muted-foreground text-sm">광고회사</p>
                  <p className="flex items-center gap-2 font-medium">
                    <Building className="h-4 w-4" />
                    {data.user_info.company_name}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground text-sm">예산</p>
                  <p className="flex items-center gap-2 font-medium">
                    ₩{data.campaign_info.budget?.toLocaleString() || '-'}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground text-sm">희망 시작일</p>
                  <p className="flex items-center gap-2 font-medium">
                    <Calendar className="h-4 w-4" />

                    {data.campaign_info.hope_start_date
                      ? new Date(data.campaign_info.hope_start_date).toLocaleDateString('ko-KR')
                      : '-'}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground text-sm">매체 수</p>
                  <p className="font-medium">{data.campaign_info.media_count || 0}개</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-sm">등록일</p>
                  <p className="font-medium">
                    {data.campaign_info.registered_at
                      ? new Date(data.campaign_info.registered_at).toLocaleDateString('ko-KR')
                      : '-'}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground text-sm">수정일</p>
                  <p className="font-medium">
                    {new Date(data.campaign_info.updated_at).toLocaleDateString('ko-KR')}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>메모</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm whitespace-pre-wrap">{data.memo || '메모가 없습니다.'}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>선택된 매체 ({data.media_info?.length || 0}개)</CardTitle>
              {isMediaEditable(data.campaign_info.status as StatusEnumType) && (
                <Button size="sm" variant="outline" onClick={() => setIsAddMediaModalOpen(true)}>
                  <Plus className="mr-1 h-3 w-3" />
                  매체 추가
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {data.media_info && data.media_info.length > 0 ? (
                <div className="space-y-3">
                  {data.media_info.map((media) => (
                    <div
                      key={media.media_id}
                      className="group relative flex items-center justify-between rounded border p-3 transition-colors hover:bg-gray-50"
                    >
                      <div className="flex-1">
                        <p className="font-medium">{media.name}</p>
                        <p className="text-muted-foreground text-sm">
                          {media.options[0].description}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="text-right">
                          {media.options.map((opt, idx) => (
                            <div key={idx}>
                              <p className="font-medium">
                                ₩
                                {(
                                  (opt.price / opt.origin_period_value) *
                                  opt.period_value
                                ).toLocaleString()}
                              </p>
                              <p className="text-muted-foreground text-sm">
                                {(opt.price / opt.origin_period_value).toLocaleString()}원 /{' '}
                                {opt.period_value}
                                {opt.period_type === '개월' ? '개월' : '주'}
                              </p>
                            </div>
                          ))}
                        </div>
                        {isMediaEditable(data.campaign_info.status as StatusEnumType) && (
                          <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleEditMedia(media)}
                            >
                              <Edit className="h-3 w-3" />
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button size="sm" variant="ghost">
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>매체를 삭제하시겠습니까?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    "{media.name}" 매체를 이 캠페인에서 제거합니다. 이 작업은 되돌릴
                                    수 없습니다.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>취소</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => handleDeleteMedia(media.media_id)}
                                    className="bg-red-600 hover:bg-red-700"
                                  >
                                    삭제
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  <div className="border-t pt-3">
                    <div className="flex justify-between">
                      <p className="font-medium">총 비용</p>
                      <p className="text-xl font-bold">
                        ₩
                        {data.media_info
                          .reduce(
                            (sum, m) =>
                              sum +
                              m.options.reduce(
                                (optSum, opt) =>
                                  optSum + (opt.price / opt.origin_period_value) * opt.period_value,
                                0
                              ),
                            0
                          )
                          .toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-8 text-center text-sm text-gray-500">
                  아직 선택된 매체가 없습니다. 매체를 추가해보세요.
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>
                <User className="mr-2 inline-block h-4 w-4" />
                담당자 정보
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-muted-foreground text-sm">이름</p>
                <p className="font-medium">{data.user_info.name}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-sm">회사</p>
                <p className="font-medium">{data.user_info.company_name}</p>
              </div>
              <div>
                <p className="text-muted-foreground flex items-center gap-1 text-sm">
                  <Mail className="h-3 w-3" />
                  이메일
                </p>
                <p className="font-medium">{data.user_info.email}</p>
              </div>
              <div>
                <p className="text-muted-foreground flex items-center gap-1 text-sm">
                  <Phone className="h-3 w-3" />
                  연락처
                </p>
                <p className="font-medium">{data.user_info.phone}</p>
              </div>
            </CardContent>
          </Card>

          {data.campaign_history && data.campaign_history.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>캠페인 이력</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {data.campaign_history.map((history) => (
                    <div key={history.campaign_history_id} className="border-l-2 pb-3 pl-4">
                      <p className="text-muted-foreground text-sm">
                        {new Date(history.created_at).toLocaleDateString('ko-KR', {
                          year: 'numeric',
                          month: '2-digit',
                          day: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                      <p className="font-medium">
                        {history.object} {history.adverb} {history.predicate}
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* 매체 추가 모달 */}
      <AddMediaModal
        open={isAddMediaModalOpen}
        onClose={() => setIsAddMediaModalOpen(false)}
        campaignId={Number(resolvedParams.id)}
        onSuccess={handleAddMediaSuccess}
      />

      {/* 매체 수정 모달 */}
      {editMediaModal.isOpen && editMediaModal.mediaInfo && (
        <EditMediaModal
          open={editMediaModal.isOpen}
          onClose={() => setEditMediaModal({ isOpen: false, mediaInfo: null })}
          campaignId={Number(resolvedParams.id)}
          mediaInfo={editMediaModal.mediaInfo}
          onSuccess={handleEditMediaSuccess}
        />
      )}
    </div>
  )
}
