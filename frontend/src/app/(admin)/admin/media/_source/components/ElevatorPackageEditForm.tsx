'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  TextField,
  TextAreaField,
  FileUploadField,
  FormSection,
  FormGroup,
} from '../../../_components/form-fields'
import { LoadingButton } from '../../../_components/loading'
import { useNotification } from '../../../_components/notification'
import { ArrowLeft, Save, X } from 'lucide-react'
import { useV1AdminsElevatorPackagesUpdatePartialUpdateMutation } from '@/generated/swagger/AdminsElevatorPackage/AdminsElevatorPackage.query'
import { useQueryClient } from '@tanstack/react-query'

// 엘리베이터 패키지 수정 스키마
const elevatorPackageEditSchema = z.object({
  name: z.string().min(1, '매체명을 입력해주세요'),
  title: z.string().min(1, '제목을 입력해주세요'),
  description: z.string().optional(),
  brand: z.string().min(1, '브랜드를 입력해주세요'),
  region_description: z.string().optional(),
  spec: z.number().min(0, '스펙을 입력해주세요'),
  resolution_width: z.number().min(1, '해상도(가로)를 입력해주세요'),
  resolution_height: z.number().min(1, '해상도(세로)를 입력해주세요'),
  start_at: z.string().optional(),
  end_at: z.string().optional(),
  period_value: z.number().min(1, '계약 기간을 입력해주세요'),
  period_type: z.enum(['개월', '주']),
  is_visible: z.boolean(),
})

type ElevatorPackageEditFormData = z.infer<typeof elevatorPackageEditSchema>

interface ElevatorPackageEditFormProps {
  mediaId: string
  initialData: any
}

export function ElevatorPackageEditForm({ mediaId, initialData }: ElevatorPackageEditFormProps) {
  const router = useRouter()
  const { addNotification } = useNotification()
  const [loading, setLoading] = useState(false)
  const queryClient = useQueryClient()
  const [images, setImages] = useState<File[]>([])
  const [existingImages, setExistingImages] = useState<string[]>([])

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<ElevatorPackageEditFormData>({
    resolver: zodResolver(elevatorPackageEditSchema),
  })

  const updateMutation = useV1AdminsElevatorPackagesUpdatePartialUpdateMutation({
    options: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['useAdminMediaData'] })
        queryClient.invalidateQueries({ queryKey: ['V_1_ADMINS_ELEVATOR_PACKAGES_RETRIEVE'] })
        addNotification({
          type: 'success',
          title: '엘리베이터 패키지가 수정되었습니다.',
          message: `"${watch('name')}" 엘리베이터 패키지가 성공적으로 수정되었습니다.`,
        })
        router.push(`/admin/media/${mediaId}/view?category=elevator_pkg`)
      },
      onError: (error) => {
        addNotification({
          type: 'error',
          title: '수정 실패',
          message: '엘리베이터 패키지 수정에 실패했습니다.',
        })
      },
    },
  })

  useEffect(() => {
    if (initialData) {
      reset({
        name: initialData.name || '',
        title: initialData.title || '',
        description: initialData.description || '',
        brand: initialData.brand || '',
        region_description: initialData.region_description || '',
        spec: initialData.spec || 0,
        resolution_width: initialData.resolution_width || 0,
        resolution_height: initialData.resolution_height || 0,
        start_at: initialData.start_at || '',
        end_at: initialData.end_at || '',
        period_value: initialData.period_value || 1,
        period_type: initialData.period_type || '개월',
        is_visible: initialData.is_visible !== undefined ? initialData.is_visible : true,
      })
      
      if (initialData.image_url && initialData.image_url.length > 0) {
        setExistingImages(initialData.image_url.filter((url: string | null) => url !== null) as string[])
      }
    }
  }, [initialData, reset])

  const onSubmit = async (data: ElevatorPackageEditFormData) => {
    try {
      setLoading(true)
      
      const formData = new FormData()
      formData.append('name', data.name)
      formData.append('title', data.title)
      formData.append('description', data.description || '')
      formData.append('brand', data.brand)
      formData.append('region_description', data.region_description || '')
      formData.append('spec', data.spec.toString())
      formData.append('resolution_width', data.resolution_width.toString())
      formData.append('resolution_height', data.resolution_height.toString())
      formData.append('start_at', data.start_at || '')
      formData.append('end_at', data.end_at || '')
      formData.append('period_value', data.period_value.toString())
      formData.append('period_type', data.period_type)
      formData.append('is_visible', data.is_visible.toString())
      
      if (existingImages.length > 0) {
        existingImages.forEach((url) => formData.append('existing_images', url))
      }
      images.forEach((file) => formData.append('images', file))
      
      updateMutation.mutate({
        mediaId: parseInt(mediaId),
        data: formData as any,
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
        <h1 className="text-2xl font-bold">엘리베이터 패키지 수정</h1>
        <p className="mt-1 text-gray-500">엘리베이터 패키지 정보를 수정할 수 있습니다.</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* 기본 정보 */}
        <Card className="p-6">
          <FormSection
            title="기본 정보"
            description="엘리베이터 패키지의 기본 정보를 입력해주세요."
          >
            <FormGroup>
              <TextField
                label="패키지명"
                name="name"
                required
                placeholder="엘리베이터 패키지 이름을 입력하세요"
                value={watch('name')}
                onChange={(value) => setValue('name', value)}
                error={errors.name?.message}
              />

              <TextField
                label="제목"
                name="title"
                required
                placeholder="SEO 메타 제목을 입력하세요"
                value={watch('title')}
                onChange={(value) => setValue('title', value)}
                error={errors.title?.message}
              />

              <TextAreaField
                label="설명"
                name="description"
                placeholder="엘리베이터 패키지에 대한 상세한 설명을 입력하세요"
                value={watch('description')}
                onChange={(value) => setValue('description', value)}
                rows={3}
              />
            </FormGroup>
          </FormSection>
        </Card>

        {/* 패키지 정보 */}
        <Card className="p-6">
          <FormSection
            title="패키지 정보"
            description="엘리베이터 패키지의 특성을 입력해주세요."
          >
            <FormGroup>
              <TextField
                label="브랜드"
                name="brand"
                required
                placeholder="예: 현대건설, 삼성물산"
                value={watch('brand')}
                onChange={(value) => setValue('brand', value)}
                error={errors.brand?.message}
              />

              <TextAreaField
                label="지역 설명"
                name="region_description"
                placeholder="패키지가 커버하는 지역에 대한 설명을 입력하세요"
                value={watch('region_description')}
                onChange={(value) => setValue('region_description', value)}
                rows={2}
              />

              <TextField
                label="스펙"
                name="spec"
                type="number"
                required
                placeholder="예: 55"
                value={watch('spec')?.toString()}
                onChange={(value) => setValue('spec', Number(value))}
                error={errors.spec?.message}
              />
            </FormGroup>
          </FormSection>
        </Card>

        {/* 기술 사양 */}
        <Card className="p-6">
          <FormSection
            title="기술 사양"
            description="패키지 모니터의 기술적 사양을 입력해주세요."
          >
            <FormGroup>
              <div className="grid grid-cols-2 gap-4">
                <TextField
                  label="해상도 (가로 픽셀)"
                  name="resolution_width"
                  type="number"
                  required
                  placeholder="예: 1920"
                  value={watch('resolution_width')?.toString()}
                  onChange={(value) => setValue('resolution_width', Number(value))}
                  error={errors.resolution_width?.message}
                />

                <TextField
                  label="해상도 (세로 픽셀)"
                  name="resolution_height"
                  type="number"
                  required
                  placeholder="예: 1080"
                  value={watch('resolution_height')?.toString()}
                  onChange={(value) => setValue('resolution_height', Number(value))}
                  error={errors.resolution_height?.message}
                />
              </div>
            </FormGroup>
          </FormSection>
        </Card>

        {/* 운영 정보 */}
        <Card className="p-6">
          <FormSection
            title="운영 정보"
            description="엘리베이터 패키지의 운영 시간과 계약 정보를 입력해주세요."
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

        {/* 패키지 구성 정보 안내 */}
        <Card className="p-6">
          <div className="rounded-md bg-blue-50 p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-blue-800">
                  패키지 구성 관리
                </h3>
                <div className="mt-2 text-sm text-blue-700">
                  <p>
                    • 패키지에 포함된 개별 엘리베이터는 별도 관리 페이지에서 설정할 수 있습니다.
                  </p>
                  <p>
                    • 현재는 기본 정보만 수정 가능하며, 패키지 구성 변경은 추후 지원 예정입니다.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* 노출 설정 */}
        <Card className="p-6">
          <FormSection
            title="노출 설정"
            description="매체의 노출 상태를 설정할 수 있습니다."
          >
            <FormGroup>
              <div className="flex items-center justify-between">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    노출 상태
                  </label>
                  <p className="text-sm text-gray-500">
                    활성화하면 사용자에게 노출되고, 비활성화하면 숨겨집니다.
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={watch('is_visible')}
                    onChange={(e) => setValue('is_visible', e.target.checked)}
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                  <span className="ml-3 text-sm font-medium text-gray-900">
                    {watch('is_visible') ? '활성' : '비활성'}
                  </span>
                </label>
              </div>
            </FormGroup>
          </FormSection>
        </Card>

        {/* 이미지 관리 */}
        <Card className="p-6">
          <FormSection
            title="이미지 관리"
            description="엘리베이터 패키지 이미지를 추가하거나 수정할 수 있습니다."
          >
            <FormGroup>
              {existingImages.length > 0 && (
                <div className="mb-6">
                  <p className="text-sm font-medium text-gray-700 mb-3">
                    기존 이미지 ({existingImages.length}개)
                  </p>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {existingImages.map((imageUrl, index) => (
                      <div key={index} className="relative aspect-video bg-gray-100 rounded-lg overflow-hidden border group">
                        <img
                          src={imageUrl}
                          alt={`기존 이미지 ${index + 1}`}
                          className="w-full h-full object-cover"
                          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                        />
                        <button
                          type="button"
                          onClick={() => setExistingImages(existingImages.filter((_, i) => i !== index))}
                          className="absolute top-2 right-2 w-6 h-6 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 shadow-lg"
                          title="이미지 삭제"
                        >
                          <X className="w-3 h-3" />
                        </button>
                        <div className="absolute inset-0 bg-black bg-opacity-40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-end p-2">
                          <span className="text-white text-xs font-medium">이미지 {index + 1}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {images.length > 0 && (
                <div className="mb-6">
                  <p className="text-sm font-medium text-gray-700 mb-3">
                    새로 추가할 이미지 ({images.length}개)
                  </p>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {images.map((file, index) => (
                      <div key={index} className="relative aspect-video bg-gray-100 rounded-lg overflow-hidden border group">
                        <img
                          src={URL.createObjectURL(file)}
                          alt={`새 이미지 ${index + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => setImages(images.filter((_, i) => i !== index))}
                          className="absolute top-2 right-2 w-6 h-6 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 shadow-lg"
                          title="이미지 제거"
                        >
                          <X className="w-3 h-3" />
                        </button>
                        <div className="absolute inset-0 bg-black bg-opacity-40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-end p-2">
                          <span className="text-white text-xs font-medium">{file.name}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <FileUploadField
                label="새 이미지 추가"
                name="images"
                accept="image/*"
                multiple={true}
                maxSize={10}
                value={images}
                onChange={setImages}
                hint={`추가로 업로드할 이미지를 선택하세요. 현재: 기존 ${existingImages.length}개 + 새로운 ${images.length}개 = 총 ${existingImages.length + images.length}개`}
              />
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
              엘리베이터 패키지 수정
            </Button>
          )}
        </div>
      </form>
    </div>
  )
}