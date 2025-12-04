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
import { useV1AdminsElevatorsUpdatePartialUpdateMutation } from '@/generated/swagger/AdminsElevator/AdminsElevator.query'
import { useQueryClient } from '@tanstack/react-query'

// 엘리베이터 수정 스키마
const elevatorEditSchema = z.object({
  name: z.string().min(1, '매체명을 입력해주세요'),
  title: z.string().min(1, '제목을 입력해주세요'),
  type: z.string().optional(),
  orientation: z.string().optional(),
  placement: z.string().optional(),
  description: z.string().optional(),
  complex_name: z.string().min(1, '단지명을 입력해주세요'),
  brand: z.string().min(1, '브랜드를 입력해주세요'),
  building_type: z.string().min(1, '건물 유형을 입력해주세요'),
  occupancy_year: z.number().min(1900, '입주년도를 올바르게 입력해주세요'),
  households: z.number().min(1, '세대수를 입력해주세요'),
  ev_internal_monitor: z.number().min(0, '엘리베이터 내부 모니터 수를 입력해주세요').optional(),
  waiting_area_monitor: z.number().min(0, '대기공간 모니터 수를 입력해주세요').optional(),
  total_structure: z.number().min(1, '총 동수를 입력해주세요'),
  unit_price: z.number().min(0, '단가를 입력해주세요'),
  spec: z.number().min(0, '스펙을 입력해주세요'),
  resolution_width: z.number().min(1, '해상도(가로)를 입력해주세요'),
  resolution_height: z.number().min(1, '해상도(세로)를 입력해주세요'),
  start_at: z.string().optional(),
  end_at: z.string().optional(),
  period_value: z.number().min(1, '계약 기간을 입력해주세요'),
  period_type: z.enum(['개월', '주']),
  is_visible: z.boolean(),
  image_alt: z.string().optional(),
  locations: z.array(z.object({ 
    location_code: z.string() 
  })).optional(),
  coordinates: z.array(z.object({
    lat: z.string(),
    lon: z.string(),
    address: z.string()
  })).optional(),
  option_ids: z.array(z.object({ 
    option_id: z.number() 
  })).optional(),
})

type ElevatorEditFormData = z.infer<typeof elevatorEditSchema>

interface ElevatorEditFormProps {
  mediaId: string
  initialData: any
}

export function ElevatorEditForm({ mediaId, initialData }: ElevatorEditFormProps) {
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
  } = useForm<ElevatorEditFormData>({
    resolver: zodResolver(elevatorEditSchema),
  })

  const updateMutation = useV1AdminsElevatorsUpdatePartialUpdateMutation({
    options: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['useAdminMediaData'] })
        queryClient.invalidateQueries({ queryKey: ['V_1_ADMINS_ELEVATORS_RETRIEVE'] })
        addNotification({
          type: 'success',
          title: '엘리베이터가 수정되었습니다.',
          message: `"${watch('name')}" 엘리베이터가 성공적으로 수정되었습니다.`,
        })
        router.push(`/admin/media/${mediaId}/view?category=elevator`)
      },
      onError: (error) => {
        addNotification({
          type: 'error',
          title: '수정 실패',
          message: '엘리베이터 수정에 실패했습니다.',
        })
      },
    },
  })

  useEffect(() => {
    if (initialData) {
      reset({
        name: initialData.name || '',
        title: initialData.title || '',
        type: initialData.type || '',
        orientation: initialData.orientation || '',
        placement: initialData.placement || '',
        description: initialData.description || '',
        complex_name: initialData.complex_name || '',
        brand: initialData.brand || '',
        building_type: initialData.building_type || '',
        occupancy_year: initialData.occupancy_year || new Date().getFullYear(),
        households: initialData.households || 0,
        ev_internal_monitor: initialData.ev_internal_monitor || 0,
        waiting_area_monitor: initialData.waiting_area_monitor || 0,
        total_structure: initialData.total_structure || 0,
        unit_price: initialData.unit_price || 0,
        spec: initialData.spec || 0,
        resolution_width: initialData.resolution_width || 0,
        resolution_height: initialData.resolution_height || 0,
        start_at: initialData.start_at || '',
        end_at: initialData.end_at || '',
        period_value: initialData.period_value || 1,
        period_type: initialData.period_type || '개월',
        is_visible: initialData.is_visible !== undefined ? initialData.is_visible : true,
        image_alt: initialData.image_alt || '',
        locations: initialData.media_locations?.map((loc: any) => ({ 
          location_code: loc.location_code 
        })) || [],
        coordinates: initialData.coordinates || [],
        option_ids: initialData.media_options?.map((opt: any) => ({ 
          option_id: opt.option_id 
        })) || [],
      })
      
      // 기존 이미지 설정
      if (initialData.image_url && initialData.image_url.length > 0) {
        setExistingImages(initialData.image_url.filter((url: string | null) => url !== null) as string[])
      }
    }
  }, [initialData, reset])

  const onSubmit = async (data: ElevatorEditFormData) => {
    try {
      setLoading(true)
      
      // FormData 생성
      const formData = new FormData()
      formData.append('name', data.name)
      formData.append('title', data.title)
      formData.append('type', data.type || '')
      formData.append('orientation', data.orientation || '')
      formData.append('placement', data.placement || '')
      formData.append('description', data.description || '')
      formData.append('complex_name', data.complex_name)
      formData.append('brand', data.brand)
      formData.append('building_type', data.building_type)
      formData.append('occupancy_year', data.occupancy_year.toString())
      formData.append('households', data.households.toString())
      formData.append('ev_internal_monitor', (data.ev_internal_monitor || 0).toString())
      formData.append('waiting_area_monitor', (data.waiting_area_monitor || 0).toString())
      formData.append('total_structure', data.total_structure.toString())
      formData.append('unit_price', data.unit_price.toString())
      formData.append('spec', data.spec.toString())
      formData.append('resolution_width', data.resolution_width.toString())
      formData.append('resolution_height', data.resolution_height.toString())
      formData.append('start_at', data.start_at || '')
      formData.append('end_at', data.end_at || '')
      formData.append('period_value', data.period_value.toString())
      formData.append('period_type', data.period_type)
      formData.append('is_visible', data.is_visible.toString())
      
      // 선택적 필드들
      if (data.image_alt) {
        formData.append('image_alt', data.image_alt)
      }
      
      // 위치 정보 (기존 값 유지)
      if (data.locations && data.locations.length > 0) {
        formData.append('locations', JSON.stringify(data.locations))
      }
      
      // 좌표 정보 (기존 값 유지)
      if (data.coordinates && data.coordinates.length > 0) {
        formData.append('coordinates', JSON.stringify(data.coordinates))
      }
      
      // 옵션 ID 정보 (기존 값 유지)
      if (data.option_ids && data.option_ids.length > 0) {
        formData.append('option_ids', JSON.stringify(data.option_ids))
      }
      
      // 이미지 처리
      console.log('전송할 기존 이미지:', existingImages)
      if (existingImages.length > 0) {
        existingImages.forEach((url) => formData.append('image_url', url))
      } else {
        // 빈 배열인 경우 명시적으로 빈 문자열 전송
        formData.append('image_url', '')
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
        <h1 className="text-2xl font-bold">엘리베이터 단일 수정</h1>
        <p className="mt-1 text-gray-500">엘리베이터 정보를 수정할 수 있습니다.</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* 기본 정보 */}
        <Card className="p-6">
          <FormSection
            title="기본 정보"
            description="엘리베이터의 기본 정보를 입력해주세요."
          >
            <FormGroup>
              <TextField
                label="매체명"
                name="name"
                required
                placeholder="엘리베이터 이름을 입력하세요"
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

              <TextField
                label="타입"
                name="type"
                placeholder="예: 디지털, 대기실 전용"
                value={watch('type')}
                onChange={(value) => setValue('type', value)}
                error={errors.type?.message}
              />

              <TextField
                label="방향"
                name="orientation"
                placeholder="예: 북향, 남향, 동향, 서향"
                value={watch('orientation')}
                onChange={(value) => setValue('orientation', value)}
                error={errors.orientation?.message}
              />

              <TextField
                label="설치위치"
                name="placement"
                placeholder="예: 엘리베이터 내부, 대기실"
                value={watch('placement')}
                onChange={(value) => setValue('placement', value)}
                error={errors.placement?.message}
              />

              <TextAreaField
                label="설명"
                name="description"
                placeholder="엘리베이터에 대한 상세한 설명을 입력하세요"
                value={watch('description')}
                onChange={(value) => setValue('description', value)}
                rows={3}
              />
            </FormGroup>
          </FormSection>
        </Card>

        {/* 단지 정보 */}
        <Card className="p-6">
          <FormSection
            title="단지 정보"
            description="엘리베이터가 설치된 단지의 정보를 입력해주세요."
          >
            <FormGroup>
              <TextField
                label="단지명"
                name="complex_name"
                required
                placeholder="예: 힐스테이트 아파트"
                value={watch('complex_name')}
                onChange={(value) => setValue('complex_name', value)}
                error={errors.complex_name?.message}
              />

              <TextField
                label="브랜드"
                name="brand"
                required
                placeholder="예: 현대건설"
                value={watch('brand')}
                onChange={(value) => setValue('brand', value)}
                error={errors.brand?.message}
              />

              <TextField
                label="건물 유형"
                name="building_type"
                required
                placeholder="예: 아파트, 오피스텔"
                value={watch('building_type')}
                onChange={(value) => setValue('building_type', value)}
                error={errors.building_type?.message}
              />

              <div className="grid grid-cols-2 gap-4">
                <TextField
                  label="입주년도"
                  name="occupancy_year"
                  type="number"
                  required
                  placeholder="예: 2020"
                  value={watch('occupancy_year')?.toString()}
                  onChange={(value) => setValue('occupancy_year', Number(value))}
                  error={errors.occupancy_year?.message}
                />

                <TextField
                  label="세대수"
                  name="households"
                  type="number"
                  required
                  placeholder="예: 500"
                  value={watch('households')?.toString()}
                  onChange={(value) => setValue('households', Number(value))}
                  error={errors.households?.message}
                />
              </div>

              <TextField
                label="총 동수"
                name="total_structure"
                type="number"
                required
                placeholder="예: 5"
                value={watch('total_structure')?.toString()}
                onChange={(value) => setValue('total_structure', Number(value))}
                error={errors.total_structure?.message}
              />
            </FormGroup>
          </FormSection>
        </Card>

        {/* 모니터 정보 */}
        <Card className="p-6">
          <FormSection
            title="모니터 정보"
            description="엘리베이터 모니터 설치 현황을 입력해주세요."
          >
            <FormGroup>
              <div className="grid grid-cols-2 gap-4">
                <TextField
                  label="엘리베이터 내부 모니터 수"
                  name="ev_internal_monitor"
                  type="number"
                  placeholder="예: 2"
                  value={watch('ev_internal_monitor')?.toString()}
                  onChange={(value) => setValue('ev_internal_monitor', Number(value))}
                  error={errors.ev_internal_monitor?.message}
                />

                <TextField
                  label="대기공간 모니터 수"
                  name="waiting_area_monitor"
                  type="number"
                  placeholder="예: 1"
                  value={watch('waiting_area_monitor')?.toString()}
                  onChange={(value) => setValue('waiting_area_monitor', Number(value))}
                  error={errors.waiting_area_monitor?.message}
                />
              </div>
            </FormGroup>
          </FormSection>
        </Card>

        {/* 기술 사양 */}
        <Card className="p-6">
          <FormSection
            title="기술 사양"
            description="모니터의 기술적 사양을 입력해주세요."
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

              <div className="grid grid-cols-2 gap-4">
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

                <TextField
                  label="단가 (원)"
                  name="unit_price"
                  type="number"
                  required
                  placeholder="예: 50000"
                  value={watch('unit_price')?.toString()}
                  onChange={(value) => setValue('unit_price', Number(value))}
                  error={errors.unit_price?.message}
                />
              </div>
            </FormGroup>
          </FormSection>
        </Card>

        {/* 운영 정보 */}
        <Card className="p-6">
          <FormSection
            title="운영 정보"
            description="엘리베이터의 운영 시간과 계약 정보를 입력해주세요."
          >
            <FormGroup>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    운영 시작 시간
                  </label>
                  <input
                    type="time"
                    value={watch('start_at') || ''}
                    onChange={(e) => {
                      const timeValue = e.target.value
                      if (timeValue) {
                        setValue('start_at', `${timeValue}:00`)
                      } else {
                        setValue('start_at', '')
                      }
                    }}
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-purple-500 focus:ring-purple-500"
                  />
                  {errors.start_at && (
                    <p className="mt-1 text-sm text-red-600">{errors.start_at.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    운영 종료 시간
                  </label>
                  <input
                    type="time"
                    value={watch('end_at') || ''}
                    onChange={(e) => {
                      const timeValue = e.target.value
                      if (timeValue) {
                        setValue('end_at', `${timeValue}:00`)
                      } else {
                        setValue('end_at', '')
                      }
                    }}
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-purple-500 focus:ring-purple-500"
                  />
                  {errors.end_at && (
                    <p className="mt-1 text-sm text-red-600">{errors.end_at.message}</p>
                  )}
                </div>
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
            description="엘리베이터 이미지를 추가하거나 수정할 수 있습니다."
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
                          className="absolute top-2 right-2 w-6 h-6 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 shadow-lg z-10"
                          title="이미지 삭제"
                        >
                          <X className="w-3 h-3" />
                        </button>
                        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-end p-2 pointer-events-none">
                          <span className="text-white text-xs font-medium drop-shadow-lg">이미지 {index + 1}</span>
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
                          className="absolute top-2 right-2 w-6 h-6 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 shadow-lg z-10"
                          title="이미지 제거"
                        >
                          <X className="w-3 h-3" />
                        </button>
                        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-end p-2 pointer-events-none">
                          <span className="text-white text-xs font-medium drop-shadow-lg">{file.name}</span>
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
              
              {/* 이미지 대체 텍스트 */}
              <TextField
                label="이미지 대체 텍스트"
                name="image_alt"
                placeholder="이미지 설명 (SEO용)"
                value={watch('image_alt')}
                onChange={(value) => setValue('image_alt', value)}
                hint="이미지를 볼 수 없을 때 표시되는 텍스트입니다."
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
              엘리베이터 수정
            </Button>
          )}
        </div>
      </form>
    </div>
  )
}