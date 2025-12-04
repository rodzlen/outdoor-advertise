'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { TextField, TextAreaField, FileUploadField, FormSection, FormGroup } from '../../../_components/form-fields'
import { LoadingButton } from '../../../_components/loading'
import { useNotification } from '../../../_components/notification'
import { ArrowLeft, Save, X } from 'lucide-react'
import { useV1AdminsBusPackagesUpdatePartialUpdateMutation } from '@/generated/swagger/AdminsBusPackage/AdminsBusPackage.query'
import { useV1AdminsMediasOptionsListQuery, useV1AdminsMediasOptionsCreateCreateMutation } from '@/generated/swagger/AdminsMediaOptions/AdminsMediaOptions.query'
import { useV1AdminsBusStopsSearchListQuery } from '@/generated/swagger/AdminsBusStop/AdminsBusStop.query'
import { useQueryClient } from '@tanstack/react-query'

// 버스 패키지 수정 스키마
const busPackageEditSchema = z.object({
  name: z.string().min(1, '매체명을 입력해주세요'),
  title: z.string().min(1, '제목을 입력해주세요'),
  description: z.string().optional(),
  address_description: z.string().optional(),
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
})

type BusPackageEditFormData = z.infer<typeof busPackageEditSchema>

interface BusPackageEditFormProps {
  mediaId: string
  initialData: any
}

export function BusPackageEditForm({ mediaId, initialData }: BusPackageEditFormProps) {
  const router = useRouter()
  const { addNotification } = useNotification()
  const [loading, setLoading] = useState(false)
  const queryClient = useQueryClient()
  const [images, setImages] = useState<File[]>([])
  const [existingImages, setExistingImages] = useState<string[]>([])
  const [selectedOptions, setSelectedOptions] = useState<number[]>([])
  const [showNewOptionForm, setShowNewOptionForm] = useState(false)
  const [newOptionForm, setNewOptionForm] = useState({
    transmission_second: 10,
    transmission_per_day: 100,
    price: 50000,
    description: ''
  })
  const [selectedBusStops, setSelectedBusStops] = useState<{bus_stop_id: number, code: number, name: string}[]>([])
  const [busStopSearchForm, setBusStopSearchForm] = useState({
    search: ''
  })
  const [showBusStopSearch, setShowBusStopSearch] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<BusPackageEditFormData>({
    resolver: zodResolver(busPackageEditSchema),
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

  // 새 옵션 생성
  const createOptionMutation = useV1AdminsMediasOptionsCreateCreateMutation({
    options: {
      onSuccess: () => {
        refetchOptions()
        setShowNewOptionForm(false)
        setNewOptionForm({
          transmission_second: 10,
          transmission_per_day: 100,
          price: 50000,
          description: ''
        })
        addNotification({
          type: 'success',
          title: '옵션이 생성되었습니다.',
          message: '새로운 옵션이 성공적으로 생성되었습니다.',
        })
      },
      onError: (error) => {
        addNotification({
          type: 'error',
          title: '옵션 생성 실패',
          message: '옵션 생성 중 오류가 발생했습니다.',
        })
      },
    },
  })

  // 버스 정류소 검색
  const { 
    data: busStopsSearchResponse, 
    isLoading: busStopsLoading,
    refetch: refetchBusStops 
  } = useV1AdminsBusStopsSearchListQuery({
    variables: { 
      query: {
        search: busStopSearchForm.search || undefined,
        size: 50
      }
    },
    options: {
      enabled: showBusStopSearch && !!busStopSearchForm.search,
    }
  })

  const updateMutation = useV1AdminsBusPackagesUpdatePartialUpdateMutation({
    options: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['useAdminMediaData'] })
        queryClient.invalidateQueries({ queryKey: ['V_1_ADMINS_BUS_PACKAGES_RETRIEVE'] })
        addNotification({
          type: 'success',
          title: '버스 패키지가 수정되었습니다.',
          message: `"${watch('name')}" 버스 패키지가 성공적으로 수정되었습니다.`,
        })
        router.push(`/admin/media/${mediaId}/view?category=bus_pkg`)
      },
      onError: (error) => {
        addNotification({
          type: 'error',
          title: '수정 실패',
          message: '버스 패키지 수정에 실패했습니다.',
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
        address_description: initialData.address_description || '',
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
      })
      
      // 기존 이미지 설정
      if (initialData.image_url && initialData.image_url.length > 0) {
        setExistingImages(initialData.image_url.filter((url: string | null) => url !== null) as string[])
      }

      // 기존 버스 정류소 설정
      if (initialData.bus_stop_items && initialData.bus_stop_items.length > 0) {
        setSelectedBusStops(initialData.bus_stop_items.map((item: any) => ({
          bus_stop_id: item.bus_stop_id,
          code: item.code,
          name: item.name
        })))
      }
    }
  }, [initialData, reset])

  // 기존 옵션 설정
  useEffect(() => {
    if (mediaOptionsResponse?.results) {
      const existingOptionIds = mediaOptionsResponse.results.map((option: any) => option.id)
      setSelectedOptions(existingOptionIds)
    }
  }, [mediaOptionsResponse])

  const handleCreateNewOption = async () => {
    if (createOptionMutation.isPending) return
    
    createOptionMutation.mutate({
      mediaId: parseInt(mediaId),
      data: {
        transmission_second: newOptionForm.transmission_second,
        transmission_per_day: newOptionForm.transmission_per_day,
        price: newOptionForm.price,
        description: newOptionForm.description,
      },
    })
  }

  const handleOptionToggle = (optionId: number) => {
    setSelectedOptions(prev => 
      prev.includes(optionId) 
        ? prev.filter(id => id !== optionId)
        : [...prev, optionId]
    )
  }

  const handleBusStopAdd = (busStop: {bus_stop_id: number, code: number, name: string}) => {
    if (!selectedBusStops.find(stop => stop.bus_stop_id === busStop.bus_stop_id)) {
      setSelectedBusStops(prev => [...prev, busStop])
    }
  }

  const handleBusStopRemove = (busStopId: number) => {
    setSelectedBusStops(prev => prev.filter(stop => stop.bus_stop_id !== busStopId))
  }

  const handleBusStopSearch = () => {
    refetchBusStops()
  }

  const onSubmit = async (data: BusPackageEditFormData) => {
    try {
      setLoading(true)
      
      // FormData 생성 (multipart/form-data 지원)
      const formData = new FormData()
      formData.append('name', data.name)
      formData.append('title', data.title)
      formData.append('description', data.description || '')
      formData.append('address_description', data.address_description || '')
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
      
      // 기존 이미지 URL 유지 (삭제되지 않은 것들)
      console.log('전송할 기존 이미지:', existingImages)
      if (existingImages.length > 0) {
        existingImages.forEach((url) => {
          formData.append('image_url', url)
        })
      } else {
        // 빈 배열인 경우 명시적으로 빈 문자열 전송
        formData.append('image_url', '')
      }
      
      // 새로운 이미지 추가
      images.forEach((file) => {
        formData.append('images', file)
      })

      // 선택된 옵션 ID 추가 (OptionIdInputRequestType[] 형식)
      const optionIds = selectedOptions
        .filter(id => id != null)
        .map(optionId => ({ id: optionId }))

      // 선택된 버스 정류소 추가 (BusStopCodeInputRequestType[] 형식)  
      const busStopItems = selectedBusStops
        .filter(busStop => busStop && busStop.code != null)
        .map(busStop => ({ code: busStop.code }))

      // 옵션과 버스 정류소를 FormData에 추가
      if (optionIds.length > 0) {
        formData.append('option_ids', JSON.stringify(optionIds))
      }
      if (busStopItems.length > 0) {
        formData.append('bus_stop_items', JSON.stringify(busStopItems))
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
        <h1 className="text-2xl font-bold">버스 패키지 수정</h1>
        <p className="mt-1 text-gray-500">버스 패키지 정보를 수정할 수 있습니다.</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* 기본 정보 */}
        <Card className="p-6">
          <FormSection title="기본 정보" description="버스 패키지의 기본 정보를 입력해주세요.">
            <FormGroup>
              <TextField
                label="패키지명"
                name="name"
                required
                placeholder="버스 패키지 이름을 입력하세요"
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
                placeholder="버스 패키지에 대한 상세한 설명을 입력하세요"
                value={watch('description')}
                onChange={(value) => setValue('description', value)}
                rows={3}
              />
            </FormGroup>
          </FormSection>
        </Card>

        {/* 패키지 정보 */}
        <Card className="p-6">
          <FormSection title="패키지 정보" description="버스 패키지의 특성을 입력해주세요.">
            <FormGroup>
              <TextAreaField
                label="지역 설명"
                name="address_description"
                placeholder="패키지가 커버하는 지역 및 노선에 대한 설명을 입력하세요"
                value={watch('address_description')}
                onChange={(value) => setValue('address_description', value)}
                rows={3}
              />
            </FormGroup>
          </FormSection>
        </Card>

        {/* 운영 정보 */}
        <Card className="p-6">
          <FormSection
            title="운영 정보"
            description="버스 패키지의 운영 시간과 계약 정보를 입력해주세요."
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
                  <label className="mb-1 block text-sm font-medium text-gray-700">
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
                  <path
                    fillRule="evenodd"
                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-blue-800">패키지 구성 및 노선 관리</h3>
                <div className="mt-2 text-sm text-blue-700">
                  <p>
                    • 패키지에 포함된 개별 버스 광고 및 노선은 별도 관리 페이지에서 설정할 수
                    있습니다.
                  </p>
                  <p>
                    • 현재는 기본 정보만 수정 가능하며, 패키지 구성 변경은 추후 지원 예정입니다.
                  </p>
                  <p>• 정류소별 광고 옵션 및 가격 정책은 개별 관리됩니다.</p>
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* 정류소 관리 */}
        <Card className="p-6">
          <FormSection
            title="정류소 관리"
            description="패키지에 포함될 버스 정류소를 관리할 수 있습니다."
          >
            <FormGroup>
              {/* 현재 선택된 정류소 목록 */}
              <div className="mb-6">
                <p className="text-sm font-medium text-gray-700 mb-3">
                  선택된 정류소 ({selectedBusStops.length}개)
                </p>
                {selectedBusStops.length > 0 ? (
                  <div className="grid gap-2">
                    {selectedBusStops.map((busStop) => (
                      <div
                        key={busStop.bus_stop_id}
                        className="flex items-center justify-between p-3 border border-gray-200 rounded-lg bg-gray-50"
                      >
                        <div>
                          <p className="text-sm font-medium text-gray-900">{busStop.name}</p>
                          <p className="text-xs text-gray-500">정류소 코드: {busStop.code}</p>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleBusStopRemove(busStop.bus_stop_id)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 border-2 border-dashed border-gray-300 rounded-lg">
                    <p className="text-sm text-gray-500">선택된 정류소가 없습니다</p>
                    <p className="text-xs text-gray-400 mt-1">아래 검색을 통해 정류소를 추가해주세요</p>
                  </div>
                )}
              </div>

              {/* 정류소 검색 섹션 */}
              <div className="border-t border-gray-200 pt-6">
                {!showBusStopSearch ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowBusStopSearch(true)}
                    className="w-full bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100"
                  >
                    + 정류소 추가
                  </Button>
                ) : (
                  <div className="space-y-4 p-4 border border-blue-200 rounded-lg bg-blue-50">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium text-blue-800">정류소 검색</h4>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowBusStopSearch(false)}
                        className="text-blue-600"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                    
                    {/* 검색 폼 */}
                    <div className="space-y-3">
                      <input
                        type="text"
                        placeholder="정류소명으로 검색하세요 (예: 송도병원앞)"
                        value={busStopSearchForm.search}
                        onChange={(e) => setBusStopSearchForm(prev => ({ ...prev, search: e.target.value }))}
                        className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                        onKeyDown={(e) => e.key === 'Enter' && handleBusStopSearch()}
                      />
                    </div>
                    
                    <Button
                      type="button"
                      onClick={handleBusStopSearch}
                      disabled={busStopsLoading}
                      className="w-full bg-blue-600 hover:bg-blue-700"
                    >
                      {busStopsLoading ? '검색 중...' : '검색'}
                    </Button>

                    {/* 검색 결과 */}
                    {busStopsSearchResponse && (
                      <div className="mt-4">
                        <p className="text-sm font-medium text-gray-700 mb-3">
                          검색 결과 ({busStopsSearchResponse.results?.length || 0}개)
                        </p>
                        {busStopsSearchResponse.results && busStopsSearchResponse.results.length > 0 ? (
                          <div className="max-h-60 overflow-y-auto space-y-2">
                            {busStopsSearchResponse.results.map((busStop: any) => {
                              const isSelected = selectedBusStops.find(stop => stop.bus_stop_id === busStop.bus_stop_id)
                              return (
                                <div
                                  key={busStop.bus_stop_id}
                                  className={`flex items-center justify-between p-3 border rounded-lg ${
                                    isSelected ? 'bg-green-50 border-green-200' : 'bg-white border-gray-200'
                                  }`}
                                >
                                  <div>
                                    <p className="text-sm font-medium text-gray-900">{busStop.bus_stop_name}</p>
                                    <p className="text-xs text-gray-500">
                                      코드: {busStop.bus_stop_code} | ID: {busStop.bus_stop_id}
                                    </p>
                                  </div>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleBusStopAdd({
                                      bus_stop_id: busStop.bus_stop_id,
                                      code: busStop.bus_stop_code,
                                      name: busStop.bus_stop_name
                                    })}
                                    disabled={!!isSelected}
                                    className={isSelected ? 'text-green-600 border-green-200' : ''}
                                  >
                                    {isSelected ? '추가됨' : '추가'}
                                  </Button>
                                </div>
                              )
                            })}
                          </div>
                        ) : (
                          <p className="text-sm text-gray-500 text-center py-4">검색 결과가 없습니다</p>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </FormGroup>
          </FormSection>
        </Card>

        {/* 패키지 옵션 관리 */}
        <Card className="p-6">
          <FormSection
            title="패키지 옵션 관리"
            description="버스 패키지에 적용할 옵션을 관리할 수 있습니다."
          >
            <FormGroup>
              {optionsLoading ? (
                <div className="text-center py-4">
                  <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-purple-600"></div>
                  <p className="mt-2 text-sm text-gray-500">옵션을 불러오는 중...</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* 기존 옵션 목록 */}
                  {mediaOptionsResponse?.results && mediaOptionsResponse.results.length > 0 && (
                    <div>
                      <p className="text-sm font-medium text-gray-700 mb-3">
                        기존 옵션 ({mediaOptionsResponse.results.length}개)
                      </p>
                      <div className="grid gap-3">
                        {mediaOptionsResponse.results.map((option: any) => (
                          <div
                            key={option.id}
                            className="flex items-center justify-between p-4 border border-gray-200 rounded-lg"
                          >
                            <div className="flex items-center space-x-3">
                              <input
                                type="checkbox"
                                checked={selectedOptions.includes(option.id)}
                                onChange={() => handleOptionToggle(option.id)}
                                className="h-4 w-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
                              />
                              <div>
                                <p className="text-sm font-medium text-gray-900">
                                  {option.transmission_second}초 / {option.transmission_per_day}회/일
                                </p>
                                <p className="text-sm text-gray-500">
                                  {new Intl.NumberFormat('ko-KR').format(option.price)}원
                                </p>
                                {option.description && (
                                  <p className="text-sm text-gray-600 mt-1">{option.description}</p>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 새 옵션 추가 버튼 */}
                  <div className="pt-4 border-t border-gray-200">
                    {!showNewOptionForm ? (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setShowNewOptionForm(true)}
                        className="w-full bg-green-50 border-green-200 text-green-700 hover:bg-green-100"
                      >
                        + 새 옵션 추가
                      </Button>
                    ) : (
                      <div className="space-y-4 p-4 border border-green-200 rounded-lg bg-green-50">
                        <h4 className="font-medium text-green-800">새 옵션 추가</h4>
                        
                        <div className="grid grid-cols-2 gap-4">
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
                                transmission_second: Number(e.target.value)
                              }))}
                              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500"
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
                                transmission_per_day: Number(e.target.value)
                              }))}
                              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500"
                            />
                          </div>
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
                              price: Number(e.target.value)
                            }))}
                            className="block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            설명 (선택사항)
                          </label>
                          <textarea
                            rows={2}
                            value={newOptionForm.description}
                            onChange={(e) => setNewOptionForm(prev => ({
                              ...prev,
                              description: e.target.value
                            }))}
                            className="block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500"
                            placeholder="옵션에 대한 추가 설명을 입력하세요"
                          />
                        </div>

                        <div className="flex justify-end gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                              setShowNewOptionForm(false)
                              setNewOptionForm({
                                transmission_second: 10,
                                transmission_per_day: 100,
                                price: 50000,
                                description: ''
                              })
                            }}
                          >
                            취소
                          </Button>
                          <Button
                            type="button"
                            onClick={handleCreateNewOption}
                            disabled={createOptionMutation.isPending}
                            className="bg-green-600 hover:bg-green-700"
                          >
                            {createOptionMutation.isPending ? '생성 중...' : '옵션 생성'}
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded">
                    <p><strong>선택된 옵션:</strong> {selectedOptions.length}개</p>
                    <p className="mt-1 text-xs">
                      • 패키지 전체에 적용될 옵션들을 선택하세요
                      • 기존 옵션은 자동으로 선택되며, 체크를 해제하면 연결이 해제됩니다
                    </p>
                  </div>
                </div>
              )}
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
            description="버스 패키지 이미지를 추가하거나 수정할 수 있습니다."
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

              {/* 새로 선택한 이미지 미리보기 */}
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
          <Button type="button" variant="outline" onClick={() => router.back()} disabled={loading}>
            취소
          </Button>
          {loading ? (
            <LoadingButton>수정 중...</LoadingButton>
          ) : (
            <Button type="submit" className="bg-purple-600 hover:bg-purple-700">
              <Save className="mr-2 h-4 w-4" />
              버스 패키지 수정
            </Button>
          )}
        </div>
      </form>
    </div>
  )
}
