'use client'

import { useState, use, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ArrowLeft, Save, X } from 'lucide-react'
import Link from 'next/link'
import { useNotification } from '../../../_components/notification'
import { LoadingTable } from '../../../_components/loading'
import { ErrorMessage } from '../../../_components/error'
import {
  useV1AdminsCampaignsRetrieve2Query,
  useV1AdminsCampaignsUpdatePartialUpdateMutation,
  useV1AdminsCampaignsMemoPartialUpdateMutation,
  QUERY_KEY_ADMINS_CAMPAIGN_API,
} from '@/generated/swagger/AdminsCampaign/AdminsCampaign.query'

export default function CampaignEditPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const router = useRouter()
  const queryClient = useQueryClient()
  const { addNotification } = useNotification()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const campaignId = Number(resolvedParams.id)

  // API 호출
  const { data, isLoading, error, refetch } = useV1AdminsCampaignsRetrieve2Query({
    variables: {
      campaignId,
    },
  })

  const updateMutation = useV1AdminsCampaignsUpdatePartialUpdateMutation({})
  const memoMutation = useV1AdminsCampaignsMemoPartialUpdateMutation({})

  // Form state
  const [formData, setFormData] = useState({
    budget: '',
    hopeStartDate: '',
    memo: '',
  })

  useEffect(() => {
    if (data) {
      // 데이터로 폼 초기화
      setFormData({
        budget: data.campaign_info.budget?.toString() || '',
        hopeStartDate: data.campaign_info.hope_start_date || '',
        memo: data.memo || '',
      })
    }
  }, [data])

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!data) return

    setIsSubmitting(true)

    try {
      // 예산과 희망 시작일 업데이트
      await updateMutation.mutateAsync({
        campaignId,
        data: {
          budget: parseInt(formData.budget),
          hope_start_date: formData.hopeStartDate || undefined,
        },
      })

      // 메모 업데이트
      if (formData.memo !== data.memo) {
        await memoMutation.mutateAsync({
          campaignId,
          data: {
            memo: formData.memo,
          },
        })
      }

      // 캠페인 상세 정보 쿼리 무효화
      await queryClient.invalidateQueries({
        queryKey: QUERY_KEY_ADMINS_CAMPAIGN_API.V_1_ADMINS_CAMPAIGNS_RETRIEVE_2({
          campaignId,
        }),
      })

      addNotification({
        type: 'success',
        title: '수정 완료',
        message: '캠페인 정보가 성공적으로 수정되었습니다.',
      })
      router.push(`/admin/campaigns/${campaignId}`)
    } catch (error) {
      console.error('Failed to update campaign:', error)
      addNotification({
        type: 'error',
        title: '수정 실패',
        message: '캠페인 수정 중 오류가 발생했습니다.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCancel = () => {
    router.push(`/admin/campaigns/${campaignId}`)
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href={`/admin/campaigns/${campaignId}`}>
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              돌아가기
            </Button>
          </Link>
          <h1 className="text-3xl font-bold">캠페인 편집</h1>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleCancel}
            disabled={isSubmitting}
          >
            <X className="h-4 w-4 mr-2" />
            취소
          </Button>
          <Button
            type="submit"
            form="campaign-form"
            disabled={isSubmitting}
            className="bg-purple-600 hover:bg-purple-700"
          >
            <Save className="h-4 w-4 mr-2" />
            {isSubmitting ? '저장 중...' : '저장'}
          </Button>
        </div>
      </div>

      <form id="campaign-form" onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>캠페인 정보</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>캠페인명</Label>
              <p className="text-lg font-medium">{data.campaign_info.title}</p>
              <p className="text-sm text-muted-foreground">캠페인명은 수정할 수 없습니다.</p>
            </div>
            
            <div>
              <Label>상태</Label>
              <p className="text-lg font-medium">{data.campaign_info.status}</p>
              <p className="text-sm text-muted-foreground">상태는 별도의 버튼을 통해 변경됩니다.</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>수정 가능한 정보</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="budget">예산 (원)</Label>
              <Input
                id="budget"
                type="number"
                value={formData.budget}
                onChange={(e) => handleChange('budget', e.target.value)}
                onWheel={(e) => e.currentTarget.blur()}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="hopeStartDate">희망 시작일</Label>
              <Input
                id="hopeStartDate"
                type="date"
                value={formData.hopeStartDate?.split('T')[0] || ''}
                onChange={(e) => handleChange('hopeStartDate', e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="memo">메모</Label>
              <Textarea
                id="memo"
                value={formData.memo}
                onChange={(e) => handleChange('memo', e.target.value)}
                className="min-h-[100px]"
                placeholder="캠페인 관련 메모를 입력하세요..."
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>담당자 정보</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <p className="text-sm text-muted-foreground">이름</p>
              <p className="font-medium">{data.user_info.name}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">회사</p>
              <p className="font-medium">{data.user_info.company_name}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">이메일</p>
              <p className="font-medium">{data.user_info.email}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">연락처</p>
              <p className="font-medium">{data.user_info.phone}</p>
            </div>
            <p className="text-sm text-muted-foreground mt-4">담당자 정보는 수정할 수 없습니다.</p>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}