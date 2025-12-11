'use client'

import React, { useState, useEffect, useCallback } from 'react'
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
  FileUploadField,
  FormSection,
  FormGroup,
} from '../../../_components/form-fields'
import { LoadingButton } from '../../../_components/loading'
import { useNotification } from '../../../_components/notification'
import { ArrowLeft, Save, X } from 'lucide-react'
import { AddressInput } from '@/components/AddressInput'
import { useV1AdminsBillboardsUpdatePartialUpdateMutation } from '@/generated/swagger/AdminsBillboard/AdminsBillboard.query'
import {
  useV1AdminsMediasOptionsListQuery,
  useV1AdminsMediasOptionsCreateCreateMutation,
} from '@/generated/swagger/AdminsMediaOptions/AdminsMediaOptions.query'

// 전광판 수정 스키마 (생성폼과 일치하도록 수정)
const billboardEditSchema = z.object({
  name: z.string().min(1, '매체명을 입력해주세요'),
  title: z.string().min(1, 'SEO 타이틀을 입력해주세요'),
  type: z.string().min(1, '타입을 입력해주세요'),
  orientation: z.string().min(1, '방향을 입력해주세요'),
  placement: z.string().min(1, '설치위치를 입력해주세요'),
  width: z.coerce.number().min(1, '가로 크기를 입력해주세요'),
  height: z.coerce.number().min(1, '세로 크기를 입력해주세요'),
  pixel_weight: z.coerce.number().min(1, '해상도(가로)를 입력해주세요'),
  pixel_height: z.coerce.number().min(1, '해상도(세로)를 입력해주세요'),
  device_amount: z.coerce.number().min(1, '기기 수를 입력해주세요'),
  surface_amount: z.coerce.number().min(1, '면 수를 입력해주세요'),
  description: z.string().optional(),
  start_at: z.string().min(1, '운영 시작 시간을 입력해주세요'),
  end_at: z.string().min(1, '운영 종료 시간을 입력해주세요'),
  period_value: z.coerce.number().min(1, '최소 계약 기간을 입력해주세요'),
  period_type: z.enum(['개월', '주']),
  is_visible: z.boolean(),
  image_alt: z.string().optional(),
  locations: z
    .array(
      z.object({
        location_code: z.string().min(1, '위치 코드가 필요합니다'),
      })
    )
    .min(1, '최소 1개의 위치 정보가 필요합니다'),
  coordinates: z
    .array(
      z.object({
        lat: z.string(),
        lon: z.string(),
        address: z.string().optional(),
      })
    )
    .optional(),
  option_ids: z
    .array(
      z.object({
        option_id: z.number(),
      })
    )
    .min(1, '최소 1개의 옵션을 선택해주세요'),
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
  const [images, setImages] = useState<File[]>([])
  const [existingImages, setExistingImages] = useState<string[]>([])
  const [addresses, setAddresses] = useState<
    Array<{
      id: string
      address: string
      lat: string
      lon: string
      legalCode: string
      adminCode: string
      region: {
        sido: string
        sigungu: string
        dong: string
      }
    }>
  >([])
  const [selectedOptions, setSelectedOptions] = useState<number[]>([])
  const [showNewOptionForm, setShowNewOptionForm] = useState(false)
  const [newOptionForm, setNewOptionForm] = useState({
    transmission_second: '' as any,
    transmission_per_day: '' as any,
    price: '' as any,
    description: '',
  })

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<BillboardEditFormData>({
    resolver: zodResolver(billboardEditSchema) as any,
    defaultValues: {
      name: '',
      title: '',
      type: '',
      orientation: '',
      placement: '',
      width: '' as any,
      height: '' as any,
      pixel_weight: '' as any,
      pixel_height: '' as any,
      device_amount: '' as any,
      surface_amount: '' as any,
      description: '',
      start_at: '',
      end_at: '',
      period_value: '' as any,
      period_type: '개월',
      is_visible: true,
      image_alt: '',
      locations: [],
      coordinates: [],
      option_ids: [],
    },
  })

  // 첫 번째 에러 필드 찾기 (중첩 객체 지원)
  const getFirstErrorField = useCallback((errors: any, parentPath = ''): string | null => {
    for (const key in errors) {
      const currentPath = parentPath ? `${parentPath}.${key}` : key

      if (errors[key]?.message) {
        return currentPath
      }

      // 배열이나 객체인 경우 재귀 탐색
      if (typeof errors[key] === 'object' && errors[key] !== null) {
        if (Array.isArray(errors[key])) {
          // 배열의 경우 첫 번째 에러 찾기
          for (let i = 0; i < errors[key].length; i++) {
            if (errors[key][i] && typeof errors[key][i] === 'object') {
              const nestedError = getFirstErrorField(errors[key][i], `${currentPath}.${i}`)
              if (nestedError) return nestedError
            }
          }
        } else {
          // 객체의 경우 재귀 탐색
          const nestedError = getFirstErrorField(errors[key], currentPath)
          if (nestedError) return nestedError
        }
      }
    }
    return null
  }, [])

  // 에러 필드로 스크롤
  const scrollToError = useCallback(() => {
    const firstErrorField = getFirstErrorField(errors)
    console.log('🔍 첫 번째 에러 필드:', firstErrorField)
    console.log('📋 전체 에러 객체:', errors)

    if (firstErrorField) {
      let selector: string = `form [name="${firstErrorField}"]`

      // 수정 폼에 맞는 selector 매핑
      if (firstErrorField === 'option_ids') {
        // 옵션 관리 섹션으로 스크롤
        selector = `#option-section`
      } else if (firstErrorField === 'locations') {
        // 위치 정보 관리 섹션으로 스크롤
        selector = `#location-section`
      } else if (firstErrorField === 'description') {
        // description은 textarea이므로 구체적으로 찾기
        selector = `form textarea[name="description"]`
      } else if (firstErrorField.includes('.')) {
        // 중첩 객체 처리
        selector = `form [name="${firstErrorField}"]`
      } else {
        // 기본 필드는 form 내부에서 찾기
        selector = `form [name="${firstErrorField}"]`
      }

      console.log('🎯 사용할 selector:', selector)
      const element = document.querySelector(selector) as HTMLElement
      console.log('📌 찾은 element:', element)

      if (element) {
        // 부드러운 스크롤
        element.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
          inline: 'nearest',
        })

        // 포커스 (약간의 딜레이 후)
        setTimeout(() => {
          // 에러 박스는 포커스하지 않음
          if (!selector.includes('data-error-field')) {
            element.focus()
          }
        }, 300)
      }
    }
  }, [errors, getFirstErrorField])

  // 에러 발생 시 자동 스크롤
  useEffect(() => {
    if (Object.keys(errors).length > 0) {
      scrollToError()
    }
  }, [errors, scrollToError])

  // 매체 옵션 조회
  const {
    data: mediaOptionsResponse,
    isLoading: optionsLoading,
    refetch: refetchOptions,
  } = useV1AdminsMediasOptionsListQuery({
    variables: { mediaId: parseInt(mediaId) },
    options: {
      enabled: !!mediaId,
    },
  })

  // 새 옵션 생성
  const createOptionMutation = useV1AdminsMediasOptionsCreateCreateMutation({
    options: {
      onSuccess: () => {
        refetchOptions()
        setShowNewOptionForm(false)
        setNewOptionForm({
          transmission_second: '' as any,
          transmission_per_day: '' as any,
          price: '' as any,
          description: '',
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

  const updateMutation = useV1AdminsBillboardsUpdatePartialUpdateMutation({
    options: {
      onSuccess: () => {
        // 관련 쿼리 캐시 무효화
        queryClient.invalidateQueries({ queryKey: ['useAdminMediaData'] })
        queryClient.invalidateQueries({ queryKey: ['V_1_ADMINS_BILLBOARDS_RETRIEVE'] })
        // 특정 매체의 상세 데이터 캐시 무효화
        queryClient.invalidateQueries({ queryKey: ['V_1_ADMINS_BILLBOARDS_RETRIEVE_2', { mediaId: parseInt(mediaId) }] })
        // 옵션 데이터 캐시도 무효화
        queryClient.invalidateQueries({ queryKey: ['V_1_ADMINS_MEDIAS_OPTIONS_LIST'] })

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
        title: initialData.title || '',
        type: initialData.type || '',
        orientation: initialData.orientation || '',
        placement: initialData.placement || '',
        width: initialData.width || ('' as any),
        height: initialData.height || ('' as any),
        pixel_weight: initialData.pixel_weight || ('' as any),
        pixel_height: initialData.pixel_height || ('' as any),
        device_amount: initialData.device_amount || ('' as any),
        surface_amount: initialData.surface_amount || ('' as any),
        description: initialData.description || '',
        start_at: initialData.start_at || '',
        end_at: initialData.end_at || '',
        period_value: initialData.period_value || ('' as any),
        period_type: initialData.period_type || '개월',
        is_visible: initialData.is_visible !== undefined ? initialData.is_visible : true,
        image_alt: initialData.image_alt || '',
        locations:
          initialData.media_locations?.map((loc: any) => ({
            location_code: loc.location_code,
          })) || [],
        coordinates:
          initialData.coordinates?.map((coord: any) => ({
            lat: String(coord.lat),
            lon: String(coord.lon),
            address: coord.address,
          })) || [],
        option_ids:
          initialData.media_options?.map((opt: any) => ({
            option_id: opt.option_id,
          })) || [],
      })

      // 기존 이미지 설정
      if (initialData.image_url) {
        if (Array.isArray(initialData.image_url) && initialData.image_url.length > 0) {
          const filteredImages = initialData.image_url
            .filter((url: string | null) => url !== null && url !== undefined && url !== '')
            .map((url: string | null) => String(url))
          setExistingImages(filteredImages)
        } else if (
          typeof initialData.image_url === 'string' &&
          initialData.image_url.trim() !== ''
        ) {
          setExistingImages([initialData.image_url])
        }
      }

      // 기존 주소 데이터로 addresses 초기화
      if (initialData.coordinates && initialData.coordinates.length > 0) {
        const initialAddresses = initialData.coordinates.map((coord: any, index: number) => ({
          id: `existing-${index}`,
          address: coord.address || '',
          lat: String(coord.lat || ''),
          lon: String(coord.lon || ''),
          legalCode: initialData.media_locations?.[index]?.location_code || '',
          adminCode: '',
          region: {
            sido: initialData.location?.city || '',
            sigungu: initialData.location?.district || '',
            dong: '',
          },
        }))
        setAddresses(initialAddresses)
      }
    }
  }, [initialData, reset])

  // 기존 옵션 설정
  useEffect(() => {
    if (mediaOptionsResponse?.results) {
      // 여러 가능한 ID 필드 시도
      const existingOptionIds = mediaOptionsResponse.results
        .map((option: any) => option.id || option.option_id || option.pk || option.mediaOptionId)
        .filter(Boolean) // undefined 제거

      setSelectedOptions(existingOptionIds)

      // option_ids 필드도 동기화
      const optionIds = existingOptionIds.map((id: number) => ({ option_id: id }))
      setValue('option_ids', optionIds)
    }
  }, [mediaOptionsResponse, setValue])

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
    setSelectedOptions((prev) => {
      const newSelection = prev.includes(optionId)
        ? prev.filter((id) => id !== optionId)
        : [...prev, optionId]

      // option_ids 필드도 업데이트 (중요!)
      const newOptionIds = newSelection.map((id) => ({ option_id: id }))
      setValue('option_ids', newOptionIds)

      return newSelection
    })
  }

  const onSubmit = async (data: BillboardEditFormData) => {
    console.log('=== 전광판 수정 폼 제출 시작 ===')
    console.log('📝 폼 데이터:', data)
    console.log('📍 주소 배열:', addresses)
    console.log('🖼️ 기존 이미지:', existingImages)
    console.log('📷 새 이미지:', images)
    console.log('⚙️ 선택된 옵션:', selectedOptions)

    // 위치 정보 확인 (생성폼과 동일)
    if (!data.locations || data.locations.length === 0) {
      addNotification({
        type: 'error',
        title: '위치 정보 필요',
        message: '최소 1개의 위치 정보가 필요합니다.',
      })
      return
    }

    // 옵션 정보 확인 (생성폼과 동일)
    if (!data.option_ids || data.option_ids.length === 0) {
      addNotification({
        type: 'error',
        title: '옵션 정보 필요',
        message: '최소 1개의 옵션을 선택해주세요.',
      })
      return
    }

    try {
      setLoading(true)

      // FormData 생성
      const formData = new FormData()

      // 기본 정보
      formData.append('name', data.name)
      formData.append('type', data.type)
      formData.append('orientation', data.orientation || '')
      formData.append('placement', data.placement || '')
      formData.append('description', data.description || '')

      // 사양 정보
      formData.append('width', data.width.toString())
      formData.append('height', data.height.toString())
      formData.append('pixel_weight', data.pixel_weight.toString())
      formData.append('pixel_height', data.pixel_height.toString())
      formData.append('device_amount', data.device_amount.toString())
      formData.append('surface_amount', data.surface_amount.toString())

      // 운영 정보
      formData.append('start_at', data.start_at || '')
      formData.append('end_at', data.end_at || '')
      formData.append('period_value', data.period_value.toString())
      formData.append('period_type', data.period_type)

      // 노출 설정
      formData.append('is_visible', data.is_visible.toString())

      // 이미지 대체 텍스트
      console.log('🏷️ 이미지 대체 텍스트:', {
        입력값: data.image_alt,
        전송여부: !!(data.image_alt && data.image_alt.trim()),
      })

      if (data.image_alt && data.image_alt.trim()) {
        formData.append('image_alt', data.image_alt.trim())
      }

      // 좌표 정보
      if (addresses.length > 0) {
        const coordinatesData = addresses.map((addr) => ({
          lat: String(addr.lat),
          lon: String(addr.lon),
          address: addr.address,
        }))
        formData.append('coordinates', JSON.stringify(coordinatesData))

        // 위치 정보
        const locationsData = addresses
          .filter((addr) => addr.legalCode)
          .map((addr) => ({ location_code: addr.legalCode }))
        if (locationsData.length > 0) {
          formData.append('locations', JSON.stringify(locationsData))
        }
      }

      // 선택된 옵션 ID
      const optionIdsData = selectedOptions
        .filter((optionId) => optionId != null)
        .map((optionId) => ({ id: optionId }))
      formData.append('option_ids', JSON.stringify(optionIdsData))

      // 기존 이미지 처리 - JSON으로 변환하여 전송
      const validImages = existingImages.filter(
        (url) => url && typeof url === 'string' && url.trim() !== ''
      )
      formData.append('image_url', JSON.stringify(validImages))

      // 새로운 이미지 추가
      images.forEach((file) => {
        formData.append('images', file)
      })

      console.log('📤 최종 전송 데이터:')
      for (const [key, value] of formData.entries()) {
        if (value instanceof File) {
          console.log(`  ${key}: [File] ${value.name} (${value.size} bytes)`)
        } else {
          console.log(`  ${key}: ${value}`)
        }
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
        <h1 className="text-2xl font-bold">전광판 수정</h1>
        <p className="mt-1 text-gray-500">전광판 정보를 수정할 수 있습니다.</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* 기본 정보 */}
        <Card className="p-6">
          <FormSection title="기본 정보" description="전광판의 기본 정보를 입력해주세요.">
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
                label="SEO 타이틀"
                name="title"
                required
                placeholder="예: 매체이름 | 애드로버 AI"
                value={watch('title')}
                onChange={(value) => setValue('title', value)}
                error={errors.title?.message}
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

              <TextField
                label="방향"
                name="orientation"
                required
                placeholder="예: 북향, 남향, 동향, 서향"
                value={watch('orientation')}
                onChange={(value) => setValue('orientation', value)}
                error={errors.orientation?.message}
              />

              <TextField
                label="설치위치"
                name="placement"
                required
                placeholder="예: 건물 외벽, 옥상, 지면"
                value={watch('placement')}
                onChange={(value) => setValue('placement', value)}
                error={errors.placement?.message}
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
          <FormSection title="사양 정보" description="전광판의 크기와 해상도 정보를 입력해주세요.">
            <FormGroup>
              <div className="grid grid-cols-2 gap-4">
                <TextField
                  label="가로 크기 (m)"
                  name="width"
                  type="number"
                  required
                  placeholder="예: 13.0"
                  value={watch('width')?.toString() || ''}
                  onChange={(value) =>
                    setValue('width', value === '' ? ('' as any) : Number(value))
                  }
                  error={errors.width?.message}
                />

                <TextField
                  label="세로 크기 (m)"
                  name="height"
                  type="number"
                  required
                  placeholder="예: 17.3"
                  value={watch('height')?.toString() || ''}
                  onChange={(value) =>
                    setValue('height', value === '' ? ('' as any) : Number(value))
                  }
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
                  value={watch('pixel_weight')?.toString() || ''}
                  onChange={(value) =>
                    setValue('pixel_weight', value === '' ? ('' as any) : Number(value))
                  }
                  error={errors.pixel_weight?.message}
                />

                <TextField
                  label="해상도 (세로 픽셀)"
                  name="pixel_height"
                  type="number"
                  required
                  placeholder="예: 1696"
                  value={watch('pixel_height')?.toString() || ''}
                  onChange={(value) =>
                    setValue('pixel_height', value === '' ? ('' as any) : Number(value))
                  }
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
                  value={watch('device_amount')?.toString() || ''}
                  onChange={(value) =>
                    setValue('device_amount', value === '' ? ('' as any) : Number(value))
                  }
                  error={errors.device_amount?.message}
                />

                <TextField
                  label="면 수"
                  name="surface_amount"
                  type="number"
                  required
                  placeholder="예: 1"
                  value={watch('surface_amount')?.toString() || ''}
                  onChange={(value) =>
                    setValue('surface_amount', value === '' ? ('' as any) : Number(value))
                  }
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
                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    운영 시작 시간 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="time"
                    name="start_at"
                    className="w-full rounded-md border border-gray-300 px-3 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                    value={watch('start_at') || ''}
                    onChange={(e) => setValue('start_at', e.target.value)}
                  />
                  {errors.start_at && (
                    <p className="text-sm text-red-500">{errors.start_at.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    운영 종료 시간 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="time"
                    name="end_at"
                    className="w-full rounded-md border border-gray-300 px-3 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                    value={watch('end_at') || ''}
                    onChange={(e) => setValue('end_at', e.target.value)}
                  />
                  {errors.end_at && <p className="text-sm text-red-500">{errors.end_at.message}</p>}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <TextField
                  label="최소 계약 기간"
                  name="period_value"
                  type="number"
                  required
                  placeholder="예: 1"
                  value={watch('period_value')?.toString() || ''}
                  onChange={(value) =>
                    setValue('period_value', value === '' ? ('' as any) : Number(value))
                  }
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

        {/* 노출 설정 */}
        <Card className="p-6">
          <FormSection title="노출 설정" description="매체의 노출 상태를 설정할 수 있습니다.">
            <FormGroup>
              <div className="flex items-center justify-between">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">노출 상태</label>
                  <p className="text-sm text-gray-500">
                    활성화하면 사용자에게 노출되고, 비활성화하면 숨겨집니다.
                  </p>
                </div>
                <label className="relative inline-flex cursor-pointer items-center">
                  <input
                    type="checkbox"
                    className="peer sr-only"
                    checked={watch('is_visible')}
                    onChange={(e) => setValue('is_visible', e.target.checked)}
                  />
                  <div className="peer h-6 w-11 rounded-full bg-gray-200 peer-checked:bg-blue-600 peer-focus:ring-4 peer-focus:ring-blue-300 peer-focus:outline-none after:absolute after:top-[2px] after:left-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:after:translate-x-full peer-checked:after:border-white dark:border-gray-600 dark:bg-gray-700 dark:peer-focus:ring-blue-800"></div>
                  <span className="ml-3 text-sm font-medium text-gray-900">
                    {watch('is_visible') ? '활성' : '비활성'}
                  </span>
                </label>
              </div>
            </FormGroup>
          </FormSection>
        </Card>

        {/* 옵션 관리 */}
        <Card id="option-section" className="p-6">
          <FormSection title="옵션 관리" description="전광판에 적용할 옵션을 관리할 수 있습니다.">
            <FormGroup>
              {errors.option_ids && (
                <div
                  data-error-field="option_ids"
                  className="mb-4 rounded-md border border-red-300 bg-red-50 p-3"
                >
                  <p className="text-sm text-red-600">{errors.option_ids.message}</p>
                </div>
              )}
              {optionsLoading ? (
                <div className="py-4 text-center">
                  <div className="inline-block h-6 w-6 animate-spin rounded-full border-b-2 border-purple-600"></div>
                  <p className="mt-2 text-sm text-gray-500">옵션을 불러오는 중...</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* 기존 옵션 목록 */}
                  {mediaOptionsResponse?.results && mediaOptionsResponse.results.length > 0 && (
                    <div>
                      <p className="mb-3 text-sm font-medium text-gray-700">
                        기존 옵션 ({mediaOptionsResponse.results.length}개)
                      </p>
                      <div className="grid gap-3">
                        {mediaOptionsResponse.results.map((option: any, index: number) => {
                          const optionId =
                            option.id || option.option_id || option.pk || option.mediaOptionId
                          const isChecked = selectedOptions.includes(optionId)

                          return (
                            <div
                              key={`option-${optionId || index}`}
                              className="flex items-center justify-between rounded-lg border border-gray-200 p-4"
                            >
                              <div className="flex items-center space-x-3">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => handleOptionToggle(optionId)}
                                  className="h-4 w-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                                />
                                <div>
                                  <p className="text-sm font-medium text-gray-900">
                                    {option.transmission_second}초 / {option.transmission_per_day}
                                    회/일
                                  </p>
                                  <p className="text-sm text-gray-500">
                                    {new Intl.NumberFormat('ko-KR').format(option.price)}원
                                  </p>
                                  {option.description && (
                                    <p className="mt-1 text-sm text-gray-600">
                                      {option.description}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}

                  {/* 새 옵션 추가 버튼 */}
                  <div className="border-t border-gray-200 pt-4">
                    {!showNewOptionForm ? (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setShowNewOptionForm(true)}
                        className="w-full border-green-200 bg-green-50 text-green-700 hover:bg-green-100"
                      >
                        + 새 옵션 추가
                      </Button>
                    ) : (
                      <div className="space-y-4 rounded-lg border border-green-200 bg-green-50 p-4">
                        <h4 className="font-medium text-green-800">새 옵션 추가</h4>

                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="mb-1 block text-sm font-medium text-gray-700">
                              송출 시간 (초)
                            </label>
                            <input
                              type="number"
                              min="1"
                              value={newOptionForm.transmission_second?.toString() || ''}
                              onChange={(e) =>
                                setNewOptionForm((prev) => ({
                                  ...prev,
                                  transmission_second:
                                    e.target.value === '' ? ('' as any) : Number(e.target.value),
                                }))
                              }
                              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-sm font-medium text-gray-700">
                              일일 송출 횟수
                            </label>
                            <input
                              type="number"
                              min="1"
                              value={newOptionForm.transmission_per_day?.toString() || ''}
                              onChange={(e) =>
                                setNewOptionForm((prev) => ({
                                  ...prev,
                                  transmission_per_day:
                                    e.target.value === '' ? ('' as any) : Number(e.target.value),
                                }))
                              }
                              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="mb-1 block text-sm font-medium text-gray-700">
                            가격 (원)
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={newOptionForm.price?.toString() || ''}
                            onChange={(e) =>
                              setNewOptionForm((prev) => ({
                                ...prev,
                                price: e.target.value === '' ? ('' as any) : Number(e.target.value),
                              }))
                            }
                            className="block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-sm font-medium text-gray-700">
                            설명 (선택사항)
                          </label>
                          <textarea
                            rows={2}
                            value={newOptionForm.description}
                            onChange={(e) =>
                              setNewOptionForm((prev) => ({
                                ...prev,
                                description: e.target.value,
                              }))
                            }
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
                                transmission_second: '' as any,
                                transmission_per_day: '' as any,
                                price: '' as any,
                                description: '',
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

                  <div className="rounded bg-gray-50 p-3 text-sm text-gray-600">
                    <p>
                      <strong>선택된 옵션:</strong> {selectedOptions.length}개
                    </p>
                    <p className="mt-1 text-xs">
                      • 전광판에 적용될 옵션들을 선택하세요 • 기존 옵션은 자동으로 선택되며, 체크를
                      해제하면 연결이 해제됩니다
                    </p>
                  </div>
                </div>
              )}
            </FormGroup>
          </FormSection>
        </Card>

        {/* 위치 정보 관리 */}
        <Card id="location-section" className="p-6">
          <FormSection
            title="위치 정보 관리"
            description="전광판의 위치 좌표 정보를 관리할 수 있습니다."
          >
            <FormGroup>
              {errors.locations && (
                <div
                  data-error-field="locations"
                  className="mb-4 rounded-md border border-red-300 bg-red-50 p-3"
                >
                  <p className="text-sm text-red-600">{errors.locations.message}</p>
                </div>
              )}
              <div className="space-y-4">
                {/* 현재 주소 목록 */}
                <div>
                  <p className="mb-3 text-sm font-medium text-gray-700">
                    설정된 위치 ({addresses.length}개)
                  </p>

                  {addresses.length > 0 ? (
                    <div className="mb-4 space-y-2">
                      {addresses.map((addressItem, index) => (
                        <div
                          key={addressItem.id}
                          className="flex items-start justify-between rounded-lg border border-gray-200 bg-gray-50 p-3"
                        >
                          <div className="flex-1">
                            <p className="font-medium text-gray-900">{addressItem.address}</p>
                            <p className="mt-1 text-sm text-gray-500">
                              위도: {addressItem.lat}, 경도: {addressItem.lon}
                            </p>
                            {addressItem.region && (
                              <p className="mt-1 text-xs text-gray-400">
                                {addressItem.region.sido} {addressItem.region.sigungu}{' '}
                                {addressItem.region.dong}
                              </p>
                            )}
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              const newAddresses = addresses.filter((_, i) => i !== index)
                              setAddresses(newAddresses)
                              // 폼 데이터도 업데이트
                              const newCoordinates = newAddresses.map((addr) => ({
                                lat: String(addr.lat),
                                lon: String(addr.lon),
                                address: addr.address,
                              }))
                              setValue('coordinates', newCoordinates)

                              // locations 필드도 업데이트 (중요!)
                              const newLocations = newAddresses
                                .filter((addr) => addr.legalCode)
                                .map((addr) => ({ location_code: addr.legalCode }))
                              setValue('locations', newLocations)
                            }}
                            className="border-red-200 text-red-600 hover:bg-red-50"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-lg border-2 border-dashed border-gray-200 bg-gray-50 py-8 text-center text-gray-500">
                      <p>설정된 위치가 없습니다.</p>
                      <p className="mt-1 text-sm">아래에서 새 주소를 추가해주세요.</p>
                    </div>
                  )}
                </div>

                {/* 새 주소 추가 */}
                <div className="border-t border-gray-200 pt-4">
                  <AddressInput
                    value={[]}
                    error={errors.locations?.message}
                    onChange={(newAddresses) => {
                      if (newAddresses.length > 0) {
                        const latestAddress = newAddresses[newAddresses.length - 1]
                        const allAddresses = [...addresses, latestAddress]
                        setAddresses(allAddresses)

                        // 폼 데이터도 업데이트
                        const newCoordinates = allAddresses.map((addr) => ({
                          lat: String(addr.lat),
                          lon: String(addr.lon),
                          address: addr.address,
                        }))
                        setValue('coordinates', newCoordinates)

                        const newLocations = allAddresses
                          .filter((addr) => addr.legalCode)
                          .map((addr) => ({ location_code: addr.legalCode }))
                        setValue('locations', newLocations)
                      }
                    }}
                  />
                  <p className="mt-1 text-sm text-gray-500">새 주소를 검색하여 추가하세요</p>
                </div>

                <div className="rounded border bg-blue-50 p-3 text-sm text-gray-600">
                  <p>
                    <strong>안내:</strong>
                  </p>
                  <ul className="mt-1 space-y-1 text-xs">
                    <li>• 주소를 검색하면 자동으로 위도/경도가 설정됩니다</li>
                    <li>• 기존 위치를 삭제하려면 X 버튼을 클릭하세요</li>
                    <li>• 수정 시 좌표 정보와 지역 코드가 함께 저장됩니다</li>
                  </ul>
                </div>
              </div>
            </FormGroup>
          </FormSection>
        </Card>

        {/* 이미지 관리 */}
        <Card className="p-6">
          <FormSection
            title="이미지 관리"
            description="전광판 이미지를 추가하거나 수정할 수 있습니다."
          >
            <FormGroup>
              {/* 기존 이미지 목록 */}
              {existingImages.length > 0 && (
                <div className="mb-6">
                  <p className="mb-3 text-sm font-medium text-gray-700">
                    기존 이미지 ({existingImages.length}개)
                  </p>
                  <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
                    {existingImages.map((imageUrl, index) => (
                      <div
                        key={index}
                        className="group relative aspect-video overflow-hidden rounded-lg border bg-gray-100"
                      >
                        <img
                          src={imageUrl}
                          alt={`기존 이미지 ${index + 1}`}
                          className="h-full w-full object-cover"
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
                          className="absolute top-2 right-2 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100 hover:bg-red-600"
                          title="이미지 삭제"
                        >
                          <X className="h-3 w-3" />
                        </button>

                        {/* 이미지 오버레이 정보 */}
                        <div className="pointer-events-none absolute inset-0 flex items-end bg-gradient-to-t from-black/20 to-transparent p-2 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                          <span className="text-xs font-medium text-white drop-shadow-lg">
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
                  <p className="mb-3 text-sm font-medium text-gray-700">
                    새로 추가할 이미지 ({images.length}개)
                  </p>
                  <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
                    {images.map((file, index) => (
                      <div
                        key={index}
                        className="group relative aspect-video overflow-hidden rounded-lg border bg-gray-100"
                      >
                        <img
                          src={URL.createObjectURL(file)}
                          alt={`새 이미지 ${index + 1}`}
                          className="h-full w-full object-cover"
                        />

                        {/* 삭제 버튼 */}
                        <button
                          type="button"
                          onClick={() => {
                            const newImages = images.filter((_, i) => i !== index)
                            setImages(newImages)
                          }}
                          className="absolute top-2 right-2 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100 hover:bg-red-600"
                          title="이미지 제거"
                        >
                          <X className="h-3 w-3" />
                        </button>

                        {/* 이미지 오버레이 정보 */}
                        <div className="pointer-events-none absolute inset-0 flex items-end bg-gradient-to-t from-black/20 to-transparent p-2 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                          <span className="text-xs font-medium text-white drop-shadow-lg">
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
                accept="image/png,image/jpeg,image/jpg,image/webp"
                multiple={true}
                maxSize={10} // 10MB
                maxFiles={8} // 최대 8개
                currentTotal={existingImages.length}
                value={images}
                onChange={setImages}
                hint={`추가로 업로드할 이미지를 선택하세요. 기존 ${existingImages.length}개 + 새로운 ${images.length}개 = 총 ${existingImages.length + images.length}개 (최대 8개)`}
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
            disabled={loading || updateMutation.isPending}
          >
            취소
          </Button>
          {loading || updateMutation.isPending ? (
            <LoadingButton>수정 중...</LoadingButton>
          ) : (
            <Button
              type="submit"
              className="bg-purple-600 hover:bg-purple-700"
              disabled={loading || updateMutation.isPending}
            >
              <Save className="mr-2 h-4 w-4" />
              전광판 수정
            </Button>
          )}
        </div>
      </form>
    </div>
  )
}
