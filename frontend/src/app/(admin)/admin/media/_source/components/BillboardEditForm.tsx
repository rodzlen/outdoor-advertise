'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  TextField,
  TextAreaField,
  FormSection,
  FormGroup,
} from '../../../_components/form-fields'
import { LoadingButton } from '../../../_components/loading'
import { useNotification } from '../../../_components/notification'
import { ArrowLeft, Save } from 'lucide-react'
import { useV1AdminsBillboardsUpdatePartialUpdateMutation } from '@/generated/swagger/AdminsBillboard/AdminsBillboard.query'

// 전광판 수정 스키마
const billboardEditSchema = z.object({
  name: z.string().min(1, '매체명을 입력해주세요'),
  type: z.string().min(1, '타입을 입력해주세요'),
  width: z.number().min(0, '가로 크기를 입력해주세요'),
  height: z.number().min(0, '세로 크기를 입력해주세요'),
  pixel_weight: z.number().min(1, '해상도(가로)를 입력해주세요'),
  pixel_height: z.number().min(1, '해상도(세로)를 입력해주세요'),
  device_amount: z.number().min(1, '기기 수를 입력해주세요'),
  surface_amount: z.number().min(1, '면 수를 입력해주세요'),
  description: z.string().optional(),
  start_at: z.string().optional(),
  end_at: z.string().optional(),
  period_value: z.number().min(1, '계약 기간을 입력해주세요'),
  period_type: z.enum(['개월', '주']),
})

type BillboardEditFormData = z.infer<typeof billboardEditSchema>

interface BillboardEditFormProps {
  mediaId: string
  initialData: any
}

export function BillboardEditForm({ mediaId, initialData }: BillboardEditFormProps) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { addNotification } = useNotification()
  const [loading, setLoading] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<BillboardEditFormData>({
    resolver: zodResolver(billboardEditSchema),
  })

  const updateMutation = useV1AdminsBillboardsUpdatePartialUpdateMutation({
    options: {
      onSuccess: () => {
        // 관련 쿼리 캐시 무효화
        queryClient.invalidateQueries({ queryKey: ['useAdminMediaData'] })
        queryClient.invalidateQueries({ queryKey: ['V_1_ADMINS_BILLBOARDS_RETRIEVE'] })
        
        addNotification({
          type: 'success',
          title: '전광판이 수정되었습니다.',
          message: `"${watch('name')}" 전광판이 성공적으로 수정되었습니다.`,
        })
        router.push(`/admin/media/${mediaId}/view?category=billboard`)
      },
      onError: (error) => {
        addNotification({
          type: 'error',
          title: '수정 실패',
          message: '전광판 수정에 실패했습니다.',
        })
      },
    },
  })

  useEffect(() => {
    if (initialData) {
      reset({
        name: initialData.name || '',
        type: initialData.type || '',
        width: initialData.width || 0,
        height: initialData.height || 0,
        pixel_weight: initialData.pixel_weight || 0,
        pixel_height: initialData.pixel_height || 0,
        device_amount: initialData.device_amount || 0,
        surface_amount: initialData.surface_amount || 0,
        description: initialData.description || '',
        start_at: initialData.start_at || '',
        end_at: initialData.end_at || '',
        period_value: initialData.period_value || 1,
        period_type: initialData.period_type || '개월',
      })
    }
  }, [initialData, reset])

  const onSubmit = async (data: BillboardEditFormData) => {
    try {
      setLoading(true)
      updateMutation.mutate({
        mediaId: parseInt(mediaId),
        data: {
          name: data.name,
          type: data.type,
          width: data.width,
          height: data.height,
          pixel_weight: data.pixel_weight,
          pixel_height: data.pixel_height,
          device_amount: data.device_amount,
          surface_amount: data.surface_amount,
          description: data.description,
          start_at: data.start_at,
          end_at: data.end_at,
          period_value: data.period_value,
          period_type: data.period_type,
        },
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6">
        <Button variant="ghost" onClick={() => router.back()} className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          뒤로 가기
        </Button>
        <h1 className="text-2xl font-bold">전광판 수정</h1>
        <p className="mt-1 text-gray-500">전광판 정보를 수정할 수 있습니다.</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* 기본 정보 */}
        <Card className="p-6">
          <FormSection
            title="기본 정보"
            description="전광판의 기본 정보를 입력해주세요."
          >
            <FormGroup>
              <TextField
                label="매체명"
                name="name"
                required
                placeholder="전광판 이름을 입력하세요"
                value={watch('name')}
                onChange={(value) => setValue('name', value)}
                error={errors.name?.message}
              />

              <TextField
                label="타입"
                name="type"
                required
                placeholder="예: 세로형, 가로형"
                value={watch('type')}
                onChange={(value) => setValue('type', value)}
                error={errors.type?.message}
              />

              <TextAreaField
                label="설명"
                name="description"
                placeholder="전광판에 대한 상세한 설명을 입력하세요"
                value={watch('description')}
                onChange={(value) => setValue('description', value)}
                rows={3}
              />
            </FormGroup>
          </FormSection>
        </Card>

        {/* 사양 정보 */}
        <Card className="p-6">
          <FormSection
            title="사양 정보"
            description="전광판의 크기와 해상도 정보를 입력해주세요."
          >
            <FormGroup>
              <div className="grid grid-cols-2 gap-4">
                <TextField
                  label="가로 크기 (m)"
                  name="width"
                  type="number"
                  required
                  placeholder="예: 13.0"
                  value={watch('width')?.toString()}
                  onChange={(value) => setValue('width', Number(value))}
                  error={errors.width?.message}
                />

                <TextField
                  label="세로 크기 (m)"
                  name="height"
                  type="number"
                  required
                  placeholder="예: 17.3"
                  value={watch('height')?.toString()}
                  onChange={(value) => setValue('height', Number(value))}
                  error={errors.height?.message}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <TextField
                  label="해상도 (가로 픽셀)"
                  name="pixel_weight"
                  type="number"
                  required
                  placeholder="예: 1280"
                  value={watch('pixel_weight')?.toString()}
                  onChange={(value) => setValue('pixel_weight', Number(value))}
                  error={errors.pixel_weight?.message}
                />

                <TextField
                  label="해상도 (세로 픽셀)"
                  name="pixel_height"
                  type="number"
                  required
                  placeholder="예: 1696"
                  value={watch('pixel_height')?.toString()}
                  onChange={(value) => setValue('pixel_height', Number(value))}
                  error={errors.pixel_height?.message}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <TextField
                  label="기기 수"
                  name="device_amount"
                  type="number"
                  required
                  placeholder="예: 1"
                  value={watch('device_amount')?.toString()}
                  onChange={(value) => setValue('device_amount', Number(value))}
                  error={errors.device_amount?.message}
                />

                <TextField
                  label="면 수"
                  name="surface_amount"
                  type="number"
                  required
                  placeholder="예: 1"
                  value={watch('surface_amount')?.toString()}
                  onChange={(value) => setValue('surface_amount', Number(value))}
                  error={errors.surface_amount?.message}
                />
              </div>
            </FormGroup>
          </FormSection>
        </Card>

        {/* 운영 정보 */}
        <Card className="p-6">
          <FormSection
            title="운영 정보"
            description="전광판의 운영 시간과 계약 정보를 입력해주세요."
          >
            <FormGroup>
              <div className="grid grid-cols-2 gap-4">
                <TextField
                  label="운영 시작 시간"
                  name="start_at"
                  placeholder="예: 06:00:00"
                  value={watch('start_at')}
                  onChange={(value) => setValue('start_at', value)}
                />

                <TextField
                  label="운영 종료 시간"
                  name="end_at"
                  placeholder="예: 22:00:00"
                  value={watch('end_at')}
                  onChange={(value) => setValue('end_at', value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <TextField
                  label="계약 기간"
                  name="period_value"
                  type="number"
                  required
                  placeholder="예: 1"
                  value={watch('period_value')?.toString()}
                  onChange={(value) => setValue('period_value', Number(value))}
                  error={errors.period_value?.message}
                />

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    계약 단위 <span className="text-red-500">*</span>
                  </label>
                  <select
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-purple-500 focus:ring-purple-500"
                    value={watch('period_type')}
                    onChange={(e) => setValue('period_type', e.target.value as '개월' | '주')}
                  >
                    <option value="개월">개월</option>
                    <option value="주">주</option>
                  </select>
                  {errors.period_type && (
                    <p className="mt-1 text-sm text-red-600">{errors.period_type.message}</p>
                  )}
                </div>
              </div>
            </FormGroup>
          </FormSection>
        </Card>

        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            disabled={loading}
          >
            취소
          </Button>
          {loading ? (
            <LoadingButton>수정 중...</LoadingButton>
          ) : (
            <Button type="submit" className="bg-purple-600 hover:bg-purple-700">
              <Save className="mr-2 h-4 w-4" />
              전광판 수정
            </Button>
          )}
        </div>
      </form>
    </div>
  )
}