'use client'

import React, { useState, useEffect, useCallback } from 'react'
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
import { AddressInput } from '@/app/campaign/enterprise/_source/components/steps/AddressInput'
import { useV1AdminsBusPackagesUpdatePartialUpdateMutation } from '@/generated/swagger/AdminsBusPackage/AdminsBusPackage.query'
import {
  useV1AdminsMediasOptionsListQuery,
  useV1AdminsMediasOptionsCreateCreateMutation,
} from '@/generated/swagger/AdminsMediaOptions/AdminsMediaOptions.query'
import { useV1AdminsBusStopsSearchListQuery } from '@/generated/swagger/AdminsBusStop/AdminsBusStop.query'
import { useQueryClient } from '@tanstack/react-query'

// 버스 패키지 수정 스키마
const busPackageEditSchema = z.object({
  name: z.string().min(1, '매체명을 입력해주세요'),
  media_classification: z.string().max(255).optional(),
  description: z.string().optional(),
  address_description: z.string().optional(),
  start_at: z.string().min(1, '운영 시작 시간을 입력해주세요'),
  end_at: z.string().min(1, '운영 종료 시간을 입력해주세요'),
  period_value: z.number().min(1, '최소 계약 기간을 입력해주세요'),
  period_type: z.enum(['개월', '주']),
  is_visible: z.boolean(),
  type: z.string().min(1, '타입을 입력해주세요'),
  orientation: z.string().min(1, '방향을 입력해주세요'),
  placement: z.string().min(1, '설치 위치를 입력해주세요'),
  device: z.number().min(1, '기기 수를 입력해주세요'),
  surface: z.number().min(1, '면 수를 입력해주세요'),
  total_structure_count: z.number().min(1, '총 구조물 수를 입력해주세요'),
  spec: z.string().optional(),
  resolution: z.string().optional(),
  option_type: z.string().optional(),
  locations: z
    .array(
      z.object({
        location_code: z.string(),
      })
    )
    .optional(),
  coordinates: z
    .array(
      z.object({
        lat: z.string(),
        lon: z.string(),
        address: z.string(),
      })
    )
    .optional(),
  // option_ids는 더 이상 스키마에서 검증하지 않음 (editableOptions 상태로 관리)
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
  // 기존 옵션 인라인 수정을 위한 상태
  const [editableOptions, setEditableOptions] = useState<
    Array<{
      option_id: number
      transmission_second: number
      transmission_per_day: number
      price: number
      description?: string
      original?: {
        transmission_second: number
        transmission_per_day: number
        price: number
        description?: string
      }
    }>
  >([])
  const [deletedOptionIds, setDeletedOptionIds] = useState<number[]>([])
  const [showNewOptionForm, setShowNewOptionForm] = useState(false)
  const [newOptionForm, setNewOptionForm] = useState({
    transmission_second: '' as any,
    transmission_per_day: '' as any,
    price: '' as any,
    description: '',
  })
  // 유효성 검증 에러 상태
  const [busStopError, setBusStopError] = useState<string>('')
  const [addressError, setAddressError] = useState<string>('')
  const [optionError, setOptionError] = useState<string>('')
  const [newOptionErrors, setNewOptionErrors] = useState({
    transmission_second: '',
    transmission_per_day: '',
    price: '',
  })
  const [selectedBusStops, setSelectedBusStops] = useState<
    { bus_stop_id: number; code: number; name: string }[]
  >([])
  const [busStopSearchForm, setBusStopSearchForm] = useState({
    search: '',
  })
  const [showBusStopSearch, setShowBusStopSearch] = useState(false)
  const [addresses, setAddresses] = useState<
    Array<{
      id: string
      address: string
      city?: string | null
      district?: string | null
      town?: string | null
    }>
  >([])

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<BusPackageEditFormData>({
    resolver: zodResolver(busPackageEditSchema),
    defaultValues: {
      name: '',
      description: '',
      address_description: '',
      start_at: '',
      end_at: '',
      period_value: 1,
      period_type: '개월',
      is_visible: true,
      type: '',
      orientation: '',
      placement: '',
      device: '' as any,
      surface: '' as any,
      total_structure_count: '' as any,
      spec: '',
      resolution: '',
      option_type: '',
      locations: [],
      coordinates: [],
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
    // 먼저 커스텀 에러들 확인 (우선순위: 정류소 > 주소 > 옵션)
    if (busStopError) {
      const element = document.querySelector('[data-error-field="busStops"]')
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' })
        return
      }
    }

    if (addressError) {
      const element = document.querySelector('[data-error-field="addresses"]')
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' })
        return
      }
    }

    if (optionError) {
      const element = document.querySelector('[data-error-field="options"]')
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' })
        return
      }
    }

    // Zod 스키마 에러 확인
    const firstErrorField = getFirstErrorField(errors)
    if (firstErrorField) {
      let selector: string = `form [name="${firstErrorField}"]`

      if (firstErrorField === 'locations') {
        // 위치 정보 필드는 서비스 지역 관리 섹션으로
        selector = '[data-error-field="addresses"]'
      } else if (firstErrorField === 'description') {
        // description은 textarea
        selector = `form textarea[name="description"]`
      } else if (firstErrorField === 'address_description') {
        // address_description도 textarea
        selector = `form textarea[name="address_description"]`
      } else if (firstErrorField.includes('.')) {
        // 중첩 객체 처리
        selector = `form [name="${firstErrorField}"]`
      }

      const element = document.querySelector(selector) as HTMLElement

      if (element) {
        element.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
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
  }, [errors, getFirstErrorField, busStopError, addressError, optionError])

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

  // 버스 정류소 검색
  const {
    data: busStopsSearchResponse,
    isLoading: busStopsLoading,
    refetch: refetchBusStops,
  } = useV1AdminsBusStopsSearchListQuery({
    variables: {
      query: {
        search: busStopSearchForm.search || undefined,
        size: 50,
      },
    },
    options: {
      enabled: showBusStopSearch && !!busStopSearchForm.search,
    },
  })

  const updateMutation = useV1AdminsBusPackagesUpdatePartialUpdateMutation({
    options: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['useAdminMediaData'] })
        queryClient.invalidateQueries({ queryKey: ['V_1_ADMINS_BUS_PACKAGES_RETRIEVE'] })
        // 특정 매체의 상세 데이터 캐시 무효화
        queryClient.invalidateQueries({
          queryKey: ['V_1_ADMINS_BUS_PACKAGES_RETRIEVE_2', { mediaId: parseInt(mediaId) }],
        })
        // 옵션 데이터 캐시도 무효화
        queryClient.invalidateQueries({ queryKey: ['V_1_ADMINS_MEDIAS_OPTIONS_LIST'] })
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
        media_classification: initialData.media_classification || '',
        description: initialData.description || '',
        address_description: initialData.address_description || '',
        start_at: initialData.start_at || '',
        end_at: initialData.end_at || '',
        period_value: initialData.period_value || 1,
        period_type: initialData.period_type || '개월',
        is_visible: initialData.is_visible !== undefined ? initialData.is_visible : true,
        type: initialData.type || '',
        orientation: initialData.orientation || '',
        placement: initialData.placement || '',
        device: initialData.device || ('' as any),
        surface: initialData.surface || ('' as any),
        total_structure_count: initialData.total_structure_count || ('' as any),
        spec: initialData.spec || '',
        resolution: initialData.resolution || '',
        option_type: initialData.option_type || '',
        locations:
          initialData.media_locations?.map((loc: any) => ({
            location_code: loc.location_code,
          })) || [],
        coordinates: initialData.coordinates || [],
      })

      // 기존 이미지 설정 (BillboardEditForm과 동일한 방식)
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

      // 기존 버스 정류소 설정
      if (initialData.bus_stop_items_info && initialData.bus_stop_items_info.length > 0) {
        const mappedBusStops = initialData.bus_stop_items_info.map((item: any) => ({
          bus_stop_id: item.bus_stop_id,
          code: item.code,
          name: item.name,
        }))

        console.log('BusPackageEditForm - 기존 버스 정류소:', mappedBusStops)
        setSelectedBusStops(mappedBusStops)
      }

      // 기존 서비스 지역 설정
      if (initialData.location_addresses && initialData.location_addresses.length > 0) {
        const initialAddresses = initialData.location_addresses.map((addr: any, index: number) => ({
          id: `existing-${index}`,
          address: addr.address,
          city: addr.city || null,
          district: addr.district || null,
          town: addr.town || null,
        }))
        console.log('BusPackageEditForm - 기존 서비스 지역:', initialAddresses)
        setAddresses(initialAddresses)
      }
    }
  }, [initialData, reset])

  // 기존 옵션 설정 - 인라인 수정을 위한 editableOptions 초기화
  useEffect(() => {
    if (mediaOptionsResponse?.results) {
      console.log('조회된 옵션 데이터:', mediaOptionsResponse)
      // 초기 로딩 시 editableOptions 설정
      // Note: 삭제는 handleDeleteOption에서 setEditableOptions로 처리하므로
      //       deletedOptionIds를 의존성에 넣으면 안됨 (로컬 추가된 옵션이 사라짐)
      const filteredOptions = mediaOptionsResponse.results
        .filter((opt: any) => !deletedOptionIds.includes(opt.option_id))
        .map((opt: any) => ({
          option_id: opt.option_id,
          transmission_second: opt.transmission_second,
          transmission_per_day: opt.transmission_per_day,
          price: opt.price,
          description: opt.description || '',
          original: {
            transmission_second: opt.transmission_second,
            transmission_per_day: opt.transmission_per_day,
            price: opt.price,
            description: opt.description || '',
          },
        }))
      setEditableOptions(filteredOptions)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mediaOptionsResponse])

  // 에러 발생 시 자동 스크롤
  useEffect(() => {
    if (Object.keys(errors).length > 0 || busStopError || addressError || optionError) {
      const timer = setTimeout(() => {
        scrollToError()
      }, 100) // 약간의 딜레이 후 스크롤

      return () => clearTimeout(timer)
    }
  }, [errors, busStopError, addressError, optionError, scrollToError])

  // 옵션 수정 여부 확인
  const isOptionModified = (option: (typeof editableOptions)[0]) => {
    if (!option.original) return false
    return (
      option.transmission_second !== option.original.transmission_second ||
      option.transmission_per_day !== option.original.transmission_per_day ||
      option.price !== option.original.price ||
      option.description !== option.original.description
    )
  }

  // 옵션 삭제 핸들러
  const handleDeleteOption = (optionId: number) => {
    setDeletedOptionIds((prev) => [...prev, optionId])
    setEditableOptions((prev) => prev.filter((opt) => opt.option_id !== optionId))

    // 옵션이 남아있으면 에러 클리어
    if (editableOptions.length > 1) {
      setOptionError('')
    }
  }

  // 옵션 값 변경 핸들러
  const handleOptionChange = (
    optionId: number,
    field: 'transmission_second' | 'transmission_per_day' | 'price' | 'description',
    value: number | string
  ) => {
    setEditableOptions((prev) =>
      prev.map((opt) => (opt.option_id === optionId ? { ...opt, [field]: value } : opt))
    )
  }

  const handleCreateNewOption = async () => {
    if (createOptionMutation.isPending) return

    // 새 옵션 필드 검증
    const errors = {
      transmission_second: '',
      transmission_per_day: '',
      price: '',
    }

    if (!newOptionForm.transmission_second || newOptionForm.transmission_second < 1) {
      errors.transmission_second = '송출 시간은 1 이상이어야 합니다.'
    }

    if (!newOptionForm.transmission_per_day || newOptionForm.transmission_per_day < 1) {
      errors.transmission_per_day = '송출 횟수는 1 이상이어야 합니다.'
    }

    if (!newOptionForm.price || newOptionForm.price < 0) {
      errors.price = '가격은 0 이상이어야 합니다.'
    }

    setNewOptionErrors(errors)

    // 에러가 있으면 제출 중단
    if (errors.transmission_second || errors.transmission_per_day || errors.price) {
      addNotification({
        type: 'error',
        title: '옵션 정보 오류',
        message: '송출 시간, 송출 횟수, 가격을 올바르게 입력해주세요.',
      })
      return
    }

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

  const handleBusStopAdd = (busStop: { bus_stop_id: number; code: number; name: string }) => {
    if (!selectedBusStops.find((stop) => stop.bus_stop_id === busStop.bus_stop_id)) {
      setSelectedBusStops((prev) => [...prev, busStop])
      setBusStopError('') // 정류소 추가 시 에러 클리어
    }
  }

  const handleBusStopRemove = (busStopId: number) => {
    setSelectedBusStops((prev) => prev.filter((stop) => stop.bus_stop_id !== busStopId))
  }

  const handleBusStopSearch = () => {
    refetchBusStops()
  }

  const onSubmit = async (data: BusPackageEditFormData) => {
    try {
      setLoading(true)

      // 필수 검증: 정류소와 서비스 지역
      let hasValidationError = false

      if (selectedBusStops.length === 0) {
        setBusStopError('최소 1개의 정류소를 선택해주세요.')
        hasValidationError = true
      } else {
        setBusStopError('')
      }

      if (addresses.length === 0) {
        setAddressError('최소 1개의 서비스 지역을 추가해주세요.')
        hasValidationError = true
      } else {
        setAddressError('')
      }

      if (editableOptions.length === 0) {
        setOptionError('최소 1개의 옵션을 선택해주세요.')
        hasValidationError = true
      } else {
        setOptionError('')
      }

      if (hasValidationError) {
        setLoading(false)
        addNotification({
          type: 'error',
          title: '필수 정보 누락',
          message: '정류소, 서비스 지역, 옵션을 모두 추가해주세요.',
        })
        return
      }

      // FormData 생성 (multipart/form-data 지원)
      const formData = new FormData()
      formData.append('name', data.name)
      if (data.media_classification) {
        formData.append('media_classification', data.media_classification)
      }
      formData.append('description', data.description || '')
      formData.append('address_description', data.address_description || '')
      formData.append('start_at', data.start_at || '')
      formData.append('end_at', data.end_at || '')
      formData.append('period_value', data.period_value.toString())
      formData.append('period_type', data.period_type)
      formData.append('is_visible', data.is_visible.toString())

      // 새로 추가된 필드들
      if (data.type) {
        formData.append('type', data.type)
      }
      if (data.orientation) {
        formData.append('orientation', data.orientation)
      }
      if (data.placement) {
        formData.append('placement', data.placement)
      }
      if (data.device !== undefined) {
        formData.append('device', data.device.toString())
      }
      if (data.surface !== undefined) {
        formData.append('surface', data.surface.toString())
      }
      if (data.total_structure_count !== undefined) {
        formData.append('total_structure_count', data.total_structure_count.toString())
      }
      if (data.spec) {
        formData.append('spec', data.spec)
      }
      if (data.resolution) {
        formData.append('resolution', data.resolution)
      }
      if (data.option_type) {
        formData.append('option_type', data.option_type)
      }

      // 서비스 지역 정보 (패키지용)
      if (addresses.length > 0) {
        const addressesData = addresses.map((addr) => ({
          address: addr.address,
          city: addr.city,
          district: addr.district,
          town: addr.town,
        }))
        console.log('📍 버스 패키지 서비스 지역 전송:', addressesData)
        formData.append('location_addresses', JSON.stringify(addressesData))
      }

      // 옵션 수정/삭제 처리
      console.log('🔧 버스 패키지 옵션 상태 확인:')
      console.log('- editableOptions:', editableOptions)
      console.log('- deletedOptionIds:', deletedOptionIds)

      // 수정된 옵션만 update_options에 포함
      const modifiedOptions = editableOptions
        .filter((opt) => opt.original && isOptionModified(opt))
        .map((opt) => ({
          option_id: opt.option_id,
          transmission_second: opt.transmission_second,
          transmission_per_day: opt.transmission_per_day,
          price: opt.price,
          description: opt.description || '',
        }))

      if (modifiedOptions.length > 0) {
        console.log('- 수정된 옵션 (update_options):', modifiedOptions)
        formData.append('update_options', JSON.stringify(modifiedOptions))
      }

      // 삭제할 옵션 ID
      if (deletedOptionIds.length > 0) {
        console.log('- 삭제할 옵션 (delete_options):', deletedOptionIds)
        formData.append('delete_options', JSON.stringify(deletedOptionIds))
      }

      // 선택된 버스 정류소 추가
      const busStopItems = selectedBusStops
        .filter((busStop) => busStop && busStop.code != null)
        .map((busStop) => ({ code: busStop.code }))

      console.log('🚌 버스 정류소:', busStopItems)

      if (busStopItems.length > 0) {
        formData.append('bus_stop_items', JSON.stringify(busStopItems))
      }

      // 기존 이미지 처리
      const validImages = existingImages.filter(
        (url) => url && typeof url === 'string' && url.trim() !== ''
      )
      formData.append('image_url', JSON.stringify(validImages))

      // 새로운 이미지 추가
      images.forEach((file) => {
        formData.append('images', file)
      })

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
                label="매체 구분"
                name="media_classification"
                placeholder="예: 강남역, 대형전광판, 프리미엄 등"
                value={watch('media_classification') || ''}
                onChange={(value) => setValue('media_classification', value)}
                error={errors.media_classification?.message}
                hint="매체의 특정 키워드나 구분을 입력하세요 (선택사항)"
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

        {/* 버스 사양 정보 */}
        <Card className="p-6">
          <FormSection title="버스 사양 정보" description="버스 패키지의 상세 사양을 입력해주세요.">
            <FormGroup>
              <div className="grid grid-cols-2 gap-4">
                <TextField
                  label="타입"
                  required
                  name="type"
                  placeholder="예: 디지털"
                  value={watch('type')}
                  onChange={(value) => setValue('type', value)}
                  error={errors.type?.message}
                />

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">옵션 방식</label>
                  <select
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-purple-500 focus:ring-purple-500"
                    value={watch('option_type') || ''}
                    onChange={(e) => setValue('option_type', e.target.value)}
                  >
                    <option value="">선택하세요</option>
                    <option value="type A">type A (정류장별 개별 옵션)</option>
                    <option value="type B">type B (공통 옵션)</option>
                  </select>
                  {errors.option_type && (
                    <p className="mt-1 text-sm text-red-600">{errors.option_type.message}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <TextField
                  label="방향"
                  required
                  name="orientation"
                  placeholder="예: 세로형"
                  value={watch('orientation')}
                  onChange={(value) => setValue('orientation', value)}
                  error={errors.orientation?.message}
                />

                <TextField
                  label="설치위치"
                  required
                  name="placement"
                  placeholder="예: 실외"
                  value={watch('placement')}
                  onChange={(value) => setValue('placement', value)}
                  error={errors.placement?.message}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <TextField
                  label="규격"
                  name="spec"
                  placeholder="예: 55"
                  value={watch('spec')}
                  onChange={(value) => setValue('spec', value)}
                  error={errors.spec?.message}
                />

                <TextField
                  label="해상도"
                  name="resolution"
                  placeholder="예: 1920x1080"
                  value={watch('resolution')}
                  onChange={(value) => setValue('resolution', value)}
                  error={errors.resolution?.message}
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <TextField
                  label="기기 수"
                  required
                  name="device"
                  type="number"
                  placeholder="예: 13"
                  value={watch('device')?.toString() || ''}
                  onChange={(value) =>
                    setValue('device', value === '' ? ('' as any) : Number(value))
                  }
                  error={errors.device?.message}
                />

                <TextField
                  label="면 수"
                  name="surface"
                  required
                  type="number"
                  placeholder="예: 13"
                  value={watch('surface')?.toString() || ''}
                  onChange={(value) =>
                    setValue('surface', value === '' ? ('' as any) : Number(value))
                  }
                  error={errors.surface?.message}
                />

                <TextField
                  label="총 구조물 수"
                  required
                  name="total_structure_count"
                  type="number"
                  placeholder="예: 13"
                  value={watch('total_structure_count')?.toString() || ''}
                  onChange={(value) =>
                    setValue('total_structure_count', value === '' ? ('' as any) : Number(value))
                  }
                  error={errors.total_structure_count?.message}
                />
              </div>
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
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    운영 시작 시간 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="time"
                    name="start_at"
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
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    운영 종료 시간 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="time"
                    name="end_at"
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
                  label="최소 계약 기간"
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

        {/* 정류소 관리 */}
        <Card className="p-6">
          <FormSection
            title="정류소 관리"
            description="패키지에 포함될 버스 정류소를 관리할 수 있습니다."
          >
            <FormGroup>
              {/* 정류소 에러 메시지 */}
              {busStopError && (
                <div
                  className="mb-4 rounded-md border border-red-300 bg-red-50 p-3"
                  data-error-field="busStops"
                >
                  <p className="text-sm text-red-600">{busStopError}</p>
                </div>
              )}

              {/* 현재 선택된 정류소 목록 */}
              <div className="mb-6">
                <p className="mb-3 text-sm font-medium text-gray-700">
                  선택된 정류소 ({selectedBusStops.length}개)
                </p>
                {selectedBusStops.length > 0 ? (
                  <div className="grid gap-2">
                    {selectedBusStops.map((busStop) => (
                      <div
                        key={busStop.bus_stop_id}
                        className="flex items-center justify-between rounded-lg border border-gray-200 bg-gray-50 p-3"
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
                          className="text-red-600 hover:bg-red-50 hover:text-red-700"
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-lg border-2 border-dashed border-gray-300 py-8 text-center">
                    <p className="text-sm text-gray-500">선택된 정류소가 없습니다</p>
                    <p className="mt-1 text-xs text-gray-400">
                      아래 검색을 통해 정류소를 추가해주세요
                    </p>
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
                    className="w-full border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100"
                  >
                    + 정류소 추가
                  </Button>
                ) : (
                  <div className="space-y-4 rounded-lg border border-blue-200 bg-blue-50 p-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium text-blue-800">정류소 검색</h4>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowBusStopSearch(false)}
                        className="text-blue-600"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>

                    {/* 검색 폼 */}
                    <div className="space-y-3">
                      <input
                        type="text"
                        placeholder="정류소명으로 검색하세요 (예: 송도병원앞)"
                        value={busStopSearchForm.search}
                        onChange={(e) =>
                          setBusStopSearchForm((prev) => ({ ...prev, search: e.target.value }))
                        }
                        className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            handleBusStopSearch()
                          }
                        }}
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
                        <p className="mb-3 text-sm font-medium text-gray-700">
                          검색 결과 ({busStopsSearchResponse.results?.length || 0}개)
                        </p>
                        {busStopsSearchResponse.results &&
                        busStopsSearchResponse.results.length > 0 ? (
                          <div className="max-h-60 space-y-2 overflow-y-auto">
                            {busStopsSearchResponse.results.map((busStop: any) => {
                              const isSelected = selectedBusStops.find(
                                (stop) => stop.bus_stop_id === busStop.bus_stop_id
                              )
                              return (
                                <div
                                  key={busStop.bus_stop_id}
                                  className={`flex items-center justify-between rounded-lg border p-3 ${
                                    isSelected
                                      ? 'border-green-200 bg-green-50'
                                      : 'border-gray-200 bg-white'
                                  }`}
                                >
                                  <div>
                                    <p className="text-sm font-medium text-gray-900">
                                      {busStop.bus_stop_name}
                                    </p>
                                    <p className="text-xs text-gray-500">
                                      코드: {busStop.bus_stop_code} | ID: {busStop.bus_stop_id}
                                    </p>
                                  </div>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                      handleBusStopAdd({
                                        bus_stop_id: busStop.bus_stop_id,
                                        code: busStop.bus_stop_code,
                                        name: busStop.bus_stop_name,
                                      })
                                    }
                                    disabled={!!isSelected}
                                    className={isSelected ? 'border-green-200 text-green-600' : ''}
                                  >
                                    {isSelected ? '추가됨' : '추가'}
                                  </Button>
                                </div>
                              )
                            })}
                          </div>
                        ) : (
                          <p className="py-4 text-center text-sm text-gray-500">
                            검색 결과가 없습니다
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </FormGroup>
          </FormSection>
        </Card>

        {/* 서비스 지역 관리 */}
        <Card className="p-6">
          <FormSection
            title="서비스 지역 관리"
            description="버스 패키지가 서비스될 지역을 관리할 수 있습니다."
          >
            <FormGroup>
              {/* 서비스 지역 에러 메시지 */}
              {addressError && (
                <div
                  className="mb-4 rounded-md border border-red-300 bg-red-50 p-3"
                  data-error-field="addresses"
                >
                  <p className="text-sm text-red-600">{addressError}</p>
                </div>
              )}

              {/* 기존 서비스 지역 목록 */}
              {addresses.length > 0 && (
                <div className="mb-6">
                  <p className="mb-3 text-sm font-medium text-gray-700">
                    현재 서비스 지역 ({addresses.length}개)
                  </p>
                  <div className="space-y-2">
                    {addresses.map((addr, index) => (
                      <div
                        key={addr.id}
                        className="flex items-center justify-between rounded-lg border border-gray-200 bg-gray-50 p-3"
                      >
                        <div>
                          <p className="text-sm font-medium text-gray-900">{addr.address}</p>
                          {(addr.city || addr.district || addr.town) && (
                            <p className="text-xs text-gray-500">
                              {[addr.city, addr.district, addr.town].filter(Boolean).join(' ')}
                            </p>
                          )}
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setAddresses(addresses.filter((_, i) => i !== index))
                            setAddressError('') // 지역 삭제 시 에러 클리어 (다른 지역이 남아있을 수 있으므로)
                          }}
                          className="text-red-600 hover:bg-red-50 hover:text-red-700"
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 지역 추가 */}
              <div className="border-t border-gray-200 pt-4">
                <AddressInput
                  value={[]}
                  onChange={(newAddresses) => {
                    if (newAddresses.length > 0) {
                      const latestAddress = newAddresses[newAddresses.length - 1]
                      setAddresses([...addresses, latestAddress])
                      setAddressError('') // 지역 추가 시 에러 클리어
                    }
                  }}
                  maxAddresses={20}
                />
                <p className="mt-2 text-sm text-gray-500">
                  새 서비스 지역을 추가하세요. 버스 패키지가 서비스될 전체 지역을 의미합니다.
                </p>
              </div>

              <div className="mt-4 rounded bg-blue-50 p-3 text-sm text-blue-700">
                <p>
                  <strong>참고:</strong>
                </p>
                <ul className="mt-1 space-y-1 text-xs">
                  <li>• 개별 정류소 위치와는 별개로 패키지의 전체 서비스 지역을 설정합니다</li>
                  <li>• 지역을 검색하면 자동으로 추가되며, X 버튼으로 삭제할 수 있습니다</li>
                  <li>• 최대 20개까지 지역을 추가할 수 있습니다</li>
                </ul>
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
              {/* 옵션 에러 메시지 */}
              {optionError && (
                <div
                  className="mb-4 rounded-md border border-red-300 bg-red-50 p-3"
                  data-error-field="options"
                >
                  <p className="text-sm text-red-600">{optionError}</p>
                </div>
              )}

              {optionsLoading ? (
                <div className="py-4 text-center">
                  <div className="inline-block h-6 w-6 animate-spin rounded-full border-b-2 border-purple-600"></div>
                  <p className="mt-2 text-sm text-gray-500">옵션을 불러오는 중...</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* 기존 옵션 목록 (인라인 수정 가능) */}
                  {editableOptions.length > 0 && (
                    <div>
                      <p className="mb-3 text-sm font-medium text-gray-700">
                        기존 옵션 ({editableOptions.length}개)
                      </p>
                      <div className="space-y-3">
                        {editableOptions.map((option, index) => (
                          <div
                            key={`option-${option.option_id}`}
                            className={`rounded-lg border p-4 ${
                              isOptionModified(option)
                                ? 'border-yellow-400 bg-yellow-50'
                                : 'border-gray-200 bg-white'
                            }`}
                          >
                            <div className="mb-3 flex items-center justify-between">
                              <span className="text-sm font-medium text-gray-700">
                                옵션 #{index + 1}
                                {isOptionModified(option) && (
                                  <span className="ml-2 text-xs text-yellow-600">(수정됨)</span>
                                )}
                              </span>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => handleDeleteOption(option.option_id)}
                                className="text-red-600 hover:bg-red-50 hover:text-red-700"
                              >
                                <X className="h-3 w-3" />
                              </Button>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="mb-1 block text-xs text-gray-500">
                                  송출 시간 (초)
                                </label>
                                <input
                                  type="number"
                                  min="1"
                                  value={option.transmission_second}
                                  onChange={(e) =>
                                    handleOptionChange(
                                      option.option_id,
                                      'transmission_second',
                                      Number(e.target.value)
                                    )
                                  }
                                  className="block w-full rounded-md border-gray-300 text-sm shadow-sm focus:border-purple-500 focus:ring-purple-500"
                                />
                              </div>
                              <div>
                                <label className="mb-1 block text-xs text-gray-500">
                                  일일 송출 횟수
                                </label>
                                <input
                                  type="number"
                                  min="1"
                                  value={option.transmission_per_day}
                                  onChange={(e) =>
                                    handleOptionChange(
                                      option.option_id,
                                      'transmission_per_day',
                                      Number(e.target.value)
                                    )
                                  }
                                  className="block w-full rounded-md border-gray-300 text-sm shadow-sm focus:border-purple-500 focus:ring-purple-500"
                                />
                              </div>
                              <div>
                                <label className="mb-1 block text-xs text-gray-500">
                                  가격 (원)
                                </label>
                                <input
                                  type="number"
                                  min="0"
                                  value={option.price}
                                  onChange={(e) =>
                                    handleOptionChange(
                                      option.option_id,
                                      'price',
                                      Number(e.target.value)
                                    )
                                  }
                                  className="block w-full rounded-md border-gray-300 text-sm shadow-sm focus:border-purple-500 focus:ring-purple-500"
                                />
                              </div>
                              <div>
                                <label className="mb-1 block text-xs text-gray-500">설명</label>
                                <input
                                  type="text"
                                  value={option.description || ''}
                                  onChange={(e) =>
                                    handleOptionChange(
                                      option.option_id,
                                      'description',
                                      e.target.value
                                    )
                                  }
                                  className="block w-full rounded-md border-gray-300 text-sm shadow-sm focus:border-purple-500 focus:ring-purple-500"
                                  placeholder="옵션 설명"
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 삭제 예정 옵션 안내 */}
                  {deletedOptionIds.length > 0 && (
                    <div className="rounded-md border border-red-200 bg-red-50 p-3">
                      <p className="text-sm text-red-700">
                        {deletedOptionIds.length}개의 옵션이 저장 시 삭제됩니다.
                      </p>
                    </div>
                  )}

                  {/* 수정된 옵션 안내 */}
                  {editableOptions.some((opt) => isOptionModified(opt)) && (
                    <div className="rounded-md border border-yellow-200 bg-yellow-50 p-3">
                      <p className="text-sm text-yellow-700">
                        {editableOptions.filter((opt) => isOptionModified(opt)).length}개의 옵션이
                        수정되었습니다. 저장 시 반영됩니다.
                      </p>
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
                              onChange={(e) => {
                                setNewOptionForm((prev) => ({
                                  ...prev,
                                  transmission_second:
                                    e.target.value === '' ? ('' as any) : Number(e.target.value),
                                }))
                                // 입력 시 에러 클리어
                                setNewOptionErrors((prev) => ({ ...prev, transmission_second: '' }))
                              }}
                              className={`block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500 ${
                                newOptionErrors.transmission_second ? 'border-red-300' : ''
                              }`}
                            />
                            {newOptionErrors.transmission_second && (
                              <p className="mt-1 text-sm text-red-600">
                                {newOptionErrors.transmission_second}
                              </p>
                            )}
                          </div>

                          <div>
                            <label className="mb-1 block text-sm font-medium text-gray-700">
                              일일 송출 횟수
                            </label>
                            <input
                              type="number"
                              min="1"
                              value={newOptionForm.transmission_per_day?.toString() || ''}
                              onChange={(e) => {
                                setNewOptionForm((prev) => ({
                                  ...prev,
                                  transmission_per_day:
                                    e.target.value === '' ? ('' as any) : Number(e.target.value),
                                }))
                                // 입력 시 에러 클리어
                                setNewOptionErrors((prev) => ({
                                  ...prev,
                                  transmission_per_day: '',
                                }))
                              }}
                              className={`block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500 ${
                                newOptionErrors.transmission_per_day ? 'border-red-300' : ''
                              }`}
                            />
                            {newOptionErrors.transmission_per_day && (
                              <p className="mt-1 text-sm text-red-600">
                                {newOptionErrors.transmission_per_day}
                              </p>
                            )}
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
                            onChange={(e) => {
                              setNewOptionForm((prev) => ({
                                ...prev,
                                price: e.target.value === '' ? ('' as any) : Number(e.target.value),
                              }))
                              // 입력 시 에러 클리어
                              setNewOptionErrors((prev) => ({ ...prev, price: '' }))
                            }}
                            className={`block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500 ${
                              newOptionErrors.price ? 'border-red-300' : ''
                            }`}
                          />
                          {newOptionErrors.price && (
                            <p className="mt-1 text-sm text-red-600">{newOptionErrors.price}</p>
                          )}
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
                      <strong>현재 옵션:</strong> {editableOptions.length}개
                    </p>
                    <p className="mt-1 text-xs">
                      • 패키지 전체에 적용될 옵션을 관리합니다 • 각 옵션의 값을 직접 수정하거나
                      삭제할 수 있습니다
                    </p>
                  </div>
                </div>
              )}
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
                            ;(e.target as HTMLImageElement).style.display = 'none'
                          }}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setExistingImages(existingImages.filter((_, i) => i !== index))
                          }
                          className="absolute top-2 right-2 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100 hover:bg-red-600"
                          title="이미지 삭제"
                        >
                          <X className="h-3 w-3" />
                        </button>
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
                        <button
                          type="button"
                          onClick={() => setImages(images.filter((_, i) => i !== index))}
                          className="absolute top-2 right-2 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100 hover:bg-red-600"
                          title="이미지 제거"
                        >
                          <X className="h-3 w-3" />
                        </button>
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

              <FileUploadField
                label="새 이미지 추가"
                name="images"
                accept="image/png,image/jpeg,image/jpg,image/webp"
                multiple={true}
                maxSize={10}
                maxFiles={8} // 최대 8개
                currentTotal={existingImages.length}
                value={images}
                onChange={setImages}
                hint={`추가로 업로드할 이미지를 선택하세요. 기존 ${existingImages.length}개 + 새로운 ${images.length}개 = 총 ${existingImages.length + images.length}개 (최대 8개)`}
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
              버스 패키지 수정
            </Button>
          )}
        </div>
      </form>
    </div>
  )
}
