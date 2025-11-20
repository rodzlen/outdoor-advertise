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
import { useV1AdminsBusSinglesUpdatePartialUpdateMutation } from '@/generated/swagger/AdminsBusSingle/AdminsBusSingle.query'
import { useV1AdminsMediasOptionsListQuery, useV1AdminsMediasOptionsCreateCreateMutation } from '@/generated/swagger/AdminsMediaOptions/AdminsMediaOptions.query'
import { useQueryClient } from '@tanstack/react-query'

// 버스 단일 수정 스키마
const busEditSchema = z.object({
  name: z.string().min(1, '매체명을 입력해주세요'),
  title: z.string().min(1, '제목을 입력해주세요'),
  description: z.string().optional(),
  shelter_type: z.enum(['스마트쉘터', '디지털쉘터']),
  type: z.string().optional(),
  orientation: z.string().max(20, '방향은 20자 이내로 입력해주세요').optional(),
  placement: z.string().max(20, '설치위치는 20자 이내로 입력해주세요').optional(),
  address_description: z.string().optional(),
  device: z.number().min(1, '기기 수를 입력해주세요'),
  surface: z.number().min(1, '면 수를 입력해주세요'),
  total_structure_count: z.number().min(1, '총 구조물 수를 입력해주세요'),
  spec: z.string().optional(),
  resolution: z.string().optional(),
  start_at: z.string().optional(),
  end_at: z.string().optional(),
  period_value: z.number().min(1, '계약 기간을 입력해주세요'),
  period_type: z.enum(['개월', '주']),
  is_visible: z.boolean(),
})

type BusEditFormData = z.infer<typeof busEditSchema>

interface BusEditFormProps {
  mediaId: string
  initialData: any
}

export function BusEditForm({ mediaId, initialData }: BusEditFormProps) {
  const router = useRouter()
  const { addNotification } = useNotification()
  const [loading, setLoading] = useState(false)
  const queryClient = useQueryClient()
  const [images, setImages] = useState<File[]>([])
  const [existingImages, setExistingImages] = useState<string[]>([])
  const [busStopOptions, setBusStopOptions] = useState<{ [busStopCode: string]: number[] }>({})
  const [showNewOptionForm, setShowNewOptionForm] = useState<{ [busStopCode: string]: boolean }>({})
  const [newOptionForm, setNewOptionForm] = useState({
    transmission_second: 10,
    transmission_per_day: 100,
    price: 50000,
    description: ''
  })

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<BusEditFormData>({
    resolver: zodResolver(busEditSchema),
  })

  // 매체 옵션 조회
  const { 
    data: mediaOptionsResponse, 
    isLoading: optionsLoading,
    refetch: refetchOptions 
  } = useV1AdminsMediasOptionsListQuery({
    variables: { mediaId: parseInt(mediaId) },
    options: {
      enabled: !!mediaId,
    }
  })

  const updateMutation = useV1AdminsBusSinglesUpdatePartialUpdateMutation({
    options: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['useAdminMediaData'] })
        queryClient.invalidateQueries({ queryKey: ['V_1_ADMINS_BUS_SINGLES_RETRIEVE'] })
        addNotification({
          type: 'success',
          title: '버스 단일 광고가 수정되었습니다.',
          message: `"${watch('name')}" 버스 단일 광고가 성공적으로 수정되었습니다.`,
        })
        router.push(`/admin/media/${mediaId}/view?category=bus`)
      },
      onError: (error) => {
        addNotification({
          type: 'error',
          title: '수정 실패',
          message: '버스 단일 광고 수정에 실패했습니다.',
        })
      },
    },
  })

  // 새 옵션 생성
  const createOptionMutation = useV1AdminsMediasOptionsCreateCreateMutation({
    options: {
      onSuccess: () => {
        refetchOptions()
        addNotification({
          type: 'success',
          title: '새 옵션이 생성되었습니다.',
          message: '정류소에 새로운 광고 옵션이 추가되었습니다.',
        })
      },
      onError: (error) => {
        addNotification({
          type: 'error',
          title: '옵션 생성 실패',
          message: '새 옵션 생성에 실패했습니다.',
        })
      },
    },
  })

  useEffect(() => {
    console.log('=== useEffect 디버깅 ===')
    console.log('initialData:', initialData)
    console.log('initialData.image_url:', initialData?.image_url)
    
    if (initialData) {
      reset({
        name: initialData.name || '',
        title: initialData.title || '',
        description: initialData.description || '',
        shelter_type: initialData.shelter_type || initialData.type || '스마트쉘터',
        type: initialData.type || '',
        orientation: initialData.orientation || '',
        placement: initialData.placement || '',
        address_description: initialData.address_description || '',
        device: initialData.device || 1,
        surface: initialData.surface || 1,
        total_structure_count: initialData.total_structure_count || 1,
        spec: initialData.spec || '',
        resolution: initialData.resolution || '',
        start_at: initialData.start_at || '',
        end_at: initialData.end_at || '',
        period_value: initialData.period_value || 1,
        period_type: initialData.period_type || '개월',
        is_visible: initialData.is_visible !== undefined ? initialData.is_visible : true,
      })
      
      // 기존 이미지 설정
      console.log('이미지 URL 체크:', initialData.image_url)
      if (initialData.image_url && initialData.image_url.length > 0) {
        const filteredImages = initialData.image_url.filter((url: string | null) => url !== null) as string[]
        console.log('필터된 이미지들:', filteredImages)
        setExistingImages(filteredImages)
      } else {
        console.log('기존 이미지 URL이 없거나 비어있음')
        setExistingImages([])
      }
      
      // 정류소별 기본 설정 (빈 배열로 초기화)
      if (initialData.bus_stop_items) {
        const optionsMap: { [busStopCode: string]: number[] } = {}
        initialData.bus_stop_items.forEach((busStop: any) => {
          const busStopCode = busStop.bus_stop_code.toString()
          optionsMap[busStopCode] = []
        })
        setBusStopOptions(optionsMap)
      }
    }
  }, [initialData, reset])

  // 옵션 데이터 로딩 시 정류소별 옵션 매핑
  useEffect(() => {
    if (mediaOptionsResponse?.results && initialData?.bus_stop_items) {
      console.log('=== 옵션 데이터 로딩 ===')
      console.log('옵션 API 응답:', mediaOptionsResponse.results)
      
      const optionsMap: { [busStopCode: string]: number[] } = {}
      
      // 각 정류소별로 연결된 옵션들 찾기
      initialData.bus_stop_items.forEach((busStop: any) => {
        const busStopCode = busStop.bus_stop_code.toString()
        
        // 이 정류소와 연결된 옵션들 필터링 (타입 변환 후 비교)
        const relatedOptions = mediaOptionsResponse.results.filter((option: any) => 
          Number(option.bus_stop_info?.code) === Number(busStop.bus_stop_code)
        )
        
        optionsMap[busStopCode] = relatedOptions.map((option: any) => option.option_id)
      })
      
      console.log('정류소별 옵션 맵:', optionsMap)
      setBusStopOptions(optionsMap)
    }
  }, [mediaOptionsResponse, initialData?.bus_stop_items])

  // 새 옵션 생성 함수
  const handleCreateOption = async (busStopCode: number, optionData: {
    transmission_second: number
    transmission_per_day: number
    price: number
    description?: string
  }) => {
    createOptionMutation.mutate({
      mediaId: parseInt(mediaId),
      data: {
        ...optionData,
        bus_stop_code: busStopCode
      }
    })
  }

  const onSubmit = async (data: BusEditFormData) => {
    try {
      setLoading(true)
      
      // FormData 생성 (multipart/form-data 지원)
      const formData = new FormData()
      formData.append('name', data.name)
      formData.append('title', data.title)
      formData.append('description', data.description || '')
      formData.append('shelter_type', data.shelter_type)
      formData.append('type', data.type || '')
      formData.append('orientation', data.orientation || '')
      formData.append('placement', data.placement || '')
      formData.append('address_description', data.address_description || '')
      formData.append('device', data.device.toString())
      formData.append('surface', data.surface.toString())
      formData.append('total_structure_count', data.total_structure_count.toString())
      formData.append('spec', data.spec || '')
      formData.append('resolution', data.resolution || '')
      formData.append('start_at', data.start_at || '')
      formData.append('end_at', data.end_at || '')
      formData.append('period_value', data.period_value.toString())
      formData.append('period_type', data.period_type)
      formData.append('is_visible', data.is_visible.toString())
      
      // 기존 이미지 URL 유지 (삭제되지 않은 것들)
      console.log('=== 이미지 디버깅 ===')
      console.log('existingImages:', existingImages)
      console.log('new images:', images)
      
      if (existingImages.length > 0) {
        existingImages.forEach((url) => {
          console.log('기존 이미지 추가:', url)
          formData.append('existing_images', url)
        })
      } else {
        console.log('기존 이미지 없음')
      }
      
      // 새로운 이미지 추가
      images.forEach((file) => {
        formData.append('images', file)
      })
      
      // 정류소별 옵션 업데이트
      const busStopOptionUpdates = Object.entries(busStopOptions).map(([busStopCode, optionIds]) => ({
        bus_stop_code: parseInt(busStopCode),
        option_ids: optionIds
      }))
      
      if (busStopOptionUpdates.length > 0) {
        console.log('정류소별 옵션 업데이트:', busStopOptionUpdates)
        formData.append('bus_stop_option_updates', JSON.stringify(busStopOptionUpdates))
      }
      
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
        <h1 className="text-2xl font-bold">버스 단일 광고 수정</h1>
        <p className="mt-1 text-gray-500">버스 단일 광고 정보를 수정할 수 있습니다.</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* 기본 정보 */}
        <Card className="p-6">
          <FormSection
            title="기본 정보"
            description="버스 단일 광고의 기본 정보를 입력해주세요."
          >
            <FormGroup>
              <TextField
                label="매체명"
                name="name"
                required
                placeholder="버스 단일 광고 이름을 입력하세요"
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
                placeholder="버스 단일 광고에 대한 상세한 설명을 입력하세요"
                value={watch('description')}
                onChange={(value) => setValue('description', value)}
                rows={3}
              />
            </FormGroup>
          </FormSection>
        </Card>

        {/* 쉘터 정보 */}
        <Card className="p-6">
          <FormSection
            title="쉘터 정보"
            description="버스 쉘터의 기본 정보를 입력해주세요."
          >
            <FormGroup>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  쉘터 타입 <span className="text-red-500">*</span>
                </label>
                <select
                  className="block w-full rounded-md border-gray-300 shadow-sm focus:border-purple-500 focus:ring-purple-500"
                  value={watch('shelter_type')}
                  onChange={(e) => setValue('shelter_type', e.target.value as '스마트쉘터' | '디지털쉘터')}
                >
                  <option value="스마트쉘터">스마트쉘터</option>
                  <option value="디지털쉘터">디지털쉘터</option>
                </select>
                {errors.shelter_type && (
                  <p className="mt-1 text-sm text-red-600">{errors.shelter_type.message}</p>
                )}
              </div>

              <TextField
                label="타입"
                name="type"
                placeholder="예: 디지털, LED"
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
                placeholder="예: 정류장 앞, 승강장 내부"
                value={watch('placement')}
                onChange={(value) => setValue('placement', value)}
                error={errors.placement?.message}
              />

              <TextAreaField
                label="주소 설명"
                name="address_description"
                placeholder="쉘터 위치에 대한 상세한 설명을 입력하세요"
                value={watch('address_description')}
                onChange={(value) => setValue('address_description', value)}
                rows={2}
              />
            </FormGroup>
          </FormSection>
        </Card>

        {/* 설치 정보 */}
        <Card className="p-6">
          <FormSection
            title="설치 정보"
            description="버스 쉘터의 설치 현황을 입력해주세요."
          >
            <FormGroup>
              <div className="grid grid-cols-3 gap-4">
                <TextField
                  label="기기 수"
                  name="device"
                  type="number"
                  required
                  placeholder="예: 2"
                  value={watch('device')?.toString()}
                  onChange={(value) => setValue('device', Number(value))}
                  error={errors.device?.message}
                />

                <TextField
                  label="면 수"
                  name="surface"
                  type="number"
                  required
                  placeholder="예: 2"
                  value={watch('surface')?.toString()}
                  onChange={(value) => setValue('surface', Number(value))}
                  error={errors.surface?.message}
                />

                <TextField
                  label="총 구조물 수"
                  name="total_structure_count"
                  type="number"
                  required
                  placeholder="예: 1"
                  value={watch('total_structure_count')?.toString()}
                  onChange={(value) => setValue('total_structure_count', Number(value))}
                  error={errors.total_structure_count?.message}
                />
              </div>
            </FormGroup>
          </FormSection>
        </Card>

        {/* 기술 사양 */}
        <Card className="p-6">
          <FormSection
            title="기술 사양"
            description="디스플레이의 기술적 사양을 입력해주세요."
          >
            <FormGroup>
              <div className="grid grid-cols-2 gap-4">
                <TextField
                  label="스펙"
                  name="spec"
                  placeholder="예: 55인치 4K LED"
                  value={watch('spec')}
                  onChange={(value) => setValue('spec', value)}
                />

                <TextField
                  label="해상도"
                  name="resolution"
                  placeholder="예: 1920x1080"
                  value={watch('resolution')}
                  onChange={(value) => setValue('resolution', value)}
                />
              </div>
            </FormGroup>
          </FormSection>
        </Card>

        {/* 운영 정보 */}
        <Card className="p-6">
          <FormSection
            title="운영 정보"
            description="버스 단일 광고의 운영 시간과 계약 정보를 입력해주세요."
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

        {/* 정류소 관리 안내 */}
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
                  정류소 및 옵션 관리
                </h3>
                <div className="mt-2 text-sm text-blue-700">
                  <p>
                    • 버스 정류소별 광고 옵션은 별도 관리 페이지에서 설정할 수 있습니다.
                  </p>
                  <p>
                    • 현재는 기본 정보만 수정 가능하며, 정류소별 옵션 설정은 추후 지원 예정입니다.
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

        {/* 정류소별 옵션 관리 */}
        <Card className="p-6">
          <FormSection
            title="정류소별 옵션 관리"
            description="각 정류소에 연결할 광고 옵션을 선택할 수 있습니다."
          >
            <FormGroup>
              {optionsLoading ? (
                <div className="text-center py-4">
                  <p className="text-gray-500">옵션 정보를 불러오는 중...</p>
                </div>
              ) : initialData?.bus_stop_items && initialData.bus_stop_items.length > 0 ? (
                <div className="space-y-6">
                  {initialData.bus_stop_items.map((busStop: any) => {
                    const busStopCode = busStop.bus_stop_code.toString()
                    const selectedOptions = busStopOptions[busStopCode] || []
                    
                    // 이 정류소와 관련된 옵션들만 필터링 (타입 변환 후 비교)
                    const availableOptions = (mediaOptionsResponse?.results || []).filter((option: any) => 
                      Number(option.bus_stop_info?.code) === Number(busStop.bus_stop_code)
                    )
                    
                    return (
                      <div key={busStopCode} className="border rounded-lg p-4 bg-gray-50">
                        <div className="flex items-center gap-2 mb-4">
                          <span className="text-lg">🚌</span>
                          <h4 className="font-semibold text-gray-800">
                            {busStop.bus_stop_name}
                          </h4>
                          <span className="text-sm text-gray-500">
                            (코드: {busStop.bus_stop_code})
                          </span>
                        </div>
                        
                        <div className="space-y-2">
                          {availableOptions.length > 0 ? (
                            availableOptions.map((option: any) => {
                              const isSelected = selectedOptions.includes(option.option_id)
                              
                              return (
                                <label
                                  key={option.option_id}
                                  className="flex items-center gap-3 p-3 rounded border bg-white hover:bg-gray-50 cursor-pointer"
                                >
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={(e) => {
                                      const updatedOptions = e.target.checked
                                        ? [...selectedOptions, option.option_id]
                                        : selectedOptions.filter(id => id !== option.option_id)
                                      
                                      setBusStopOptions(prev => ({
                                        ...prev,
                                        [busStopCode]: updatedOptions
                                      }))
                                    }}
                                    className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
                                  />
                                  <div className="flex-1">
                                    <span className="font-medium">
                                      {option.transmission_second}초 × {option.transmission_per_day}회/일
                                    </span>
                                    <span className="ml-2 text-blue-600 font-semibold">
                                      {option.price?.toLocaleString()}원
                                    </span>
                                    {option.description && (
                                      <p className="text-sm text-gray-500 mt-1">
                                        {option.description}
                                      </p>
                                    )}
                                  </div>
                                </label>
                              )
                            })
                          ) : (
                            <p className="text-gray-500 text-sm italic">
                              연결된 옵션이 없습니다.
                            </p>
                          )}
                        </div>
                        
                        {/* 새 옵션 추가 폼 */}
                        {showNewOptionForm[busStopCode] && (
                          <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                            <h5 className="font-medium text-blue-800 mb-3">새 옵션 추가</h5>
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                  송출 시간 (초)
                                </label>
                                <input
                                  type="number"
                                  min="1"
                                  value={newOptionForm.transmission_second}
                                  onChange={(e) => setNewOptionForm(prev => ({
                                    ...prev,
                                    transmission_second: parseInt(e.target.value) || 1
                                  }))}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                  일일 송출 횟수
                                </label>
                                <input
                                  type="number"
                                  min="1"
                                  value={newOptionForm.transmission_per_day}
                                  onChange={(e) => setNewOptionForm(prev => ({
                                    ...prev,
                                    transmission_per_day: parseInt(e.target.value) || 1
                                  }))}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                  가격 (원)
                                </label>
                                <input
                                  type="number"
                                  min="0"
                                  value={newOptionForm.price}
                                  onChange={(e) => setNewOptionForm(prev => ({
                                    ...prev,
                                    price: parseInt(e.target.value) || 0
                                  }))}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                  설명 (선택)
                                </label>
                                <input
                                  type="text"
                                  maxLength={50}
                                  value={newOptionForm.description}
                                  onChange={(e) => setNewOptionForm(prev => ({
                                    ...prev,
                                    description: e.target.value
                                  }))}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                  placeholder="옵션 설명 (선택사항)"
                                />
                              </div>
                            </div>
                            <div className="flex gap-2 mt-4">
                              <button
                                type="button"
                                onClick={() => {
                                  handleCreateOption(busStop.bus_stop_code, newOptionForm)
                                  setShowNewOptionForm(prev => ({ ...prev, [busStopCode]: false }))
                                  setNewOptionForm({
                                    transmission_second: 10,
                                    transmission_per_day: 100,
                                    price: 50000,
                                    description: ''
                                  })
                                }}
                                disabled={createOptionMutation.isPending}
                                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                              >
                                {createOptionMutation.isPending ? '생성 중...' : '옵션 생성'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setShowNewOptionForm(prev => ({ ...prev, [busStopCode]: false }))}
                                className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500"
                              >
                                취소
                              </button>
                            </div>
                          </div>
                        )}
                        
                        {/* 새 옵션 추가 버튼 */}
                        <div className="mt-4 flex items-center justify-between">
                          <div className="text-sm text-gray-600">
                            선택된 옵션: {selectedOptions.length}개
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowNewOptionForm(prev => ({ ...prev, [busStopCode]: true }))}
                            disabled={showNewOptionForm[busStopCode]}
                            className="px-3 py-1 text-sm bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50"
                          >
                            + 새 옵션 추가
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <p>연결된 정류소가 없습니다.</p>
                  <p className="text-sm mt-1">정류소는 매체 생성 시에만 설정할 수 있습니다.</p>
                </div>
              )}
            </FormGroup>
          </FormSection>
        </Card>

        {/* 이미지 관리 */}
        <Card className="p-6">
          <FormSection
            title="이미지 관리"
            description="버스 단일 광고 이미지를 추가하거나 수정할 수 있습니다."
          >
            <FormGroup>
              {/* 기존 이미지 목록 */}
              {existingImages.length > 0 && (
                <div className="mb-6">
                  <p className="text-sm font-medium text-gray-700 mb-3">
                    기존 이미지 ({existingImages.length}개)
                  </p>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {existingImages.map((imageUrl, index) => (
                      <div
                        key={index}
                        className="relative aspect-video bg-gray-100 rounded-lg overflow-hidden border group"
                      >
                        <img
                          src={imageUrl}
                          alt={`기존 이미지 ${index + 1}`}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement
                            target.style.display = 'none'
                          }}
                        />
                        
                        {/* 삭제 버튼 */}
                        <button
                          type="button"
                          onClick={() => {
                            const newExistingImages = existingImages.filter((_, i) => i !== index)
                            setExistingImages(newExistingImages)
                          }}
                          className="absolute top-2 right-2 w-6 h-6 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 shadow-lg"
                          title="이미지 삭제"
                        >
                          <X className="w-3 h-3" />
                        </button>
                        
                        {/* 이미지 오버레이 정보 */}
                        <div className="absolute inset-0 bg-black bg-opacity-40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-end p-2">
                          <span className="text-white text-xs font-medium">
                            이미지 {index + 1}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 새로 선택한 이미지 미리보기 */}
              {images.length > 0 && (
                <div className="mb-6">
                  <p className="text-sm font-medium text-gray-700 mb-3">
                    새로 추가할 이미지 ({images.length}개)
                  </p>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {images.map((file, index) => (
                      <div
                        key={index}
                        className="relative aspect-video bg-gray-100 rounded-lg overflow-hidden border group"
                      >
                        <img
                          src={URL.createObjectURL(file)}
                          alt={`새 이미지 ${index + 1}`}
                          className="w-full h-full object-cover"
                        />
                        
                        {/* 삭제 버튼 */}
                        <button
                          type="button"
                          onClick={() => {
                            const newImages = images.filter((_, i) => i !== index)
                            setImages(newImages)
                          }}
                          className="absolute top-2 right-2 w-6 h-6 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 shadow-lg"
                          title="이미지 제거"
                        >
                          <X className="w-3 h-3" />
                        </button>
                        
                        {/* 이미지 오버레이 정보 */}
                        <div className="absolute inset-0 bg-black bg-opacity-40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-end p-2">
                          <span className="text-white text-xs font-medium">
                            {file.name}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {/* 새 이미지 업로드 */}
              <FileUploadField
                label="새 이미지 추가"
                name="images"
                accept="image/*"
                multiple={true}
                maxSize={10} // 10MB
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
              버스 단일 광고 수정
            </Button>
          )}
        </div>
      </form>
    </div>
  )
}