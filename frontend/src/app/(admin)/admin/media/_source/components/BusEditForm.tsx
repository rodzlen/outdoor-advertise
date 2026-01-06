'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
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
import { useV1AdminsMediasOptionsListQuery } from '@/generated/swagger/AdminsMediaOptions/AdminsMediaOptions.query'
import { useV1AdminsBusStopsSearchListQuery } from '@/generated/swagger/AdminsBusStop/AdminsBusStop.query'
import { useQueryClient } from '@tanstack/react-query'
import { Input } from '@/components/ui/input'

// 버스 단일 수정 스키마
const busEditSchema = z.object({
  name: z.string().min(1, '매체명을 입력해주세요'),
  media_classification: z.string().max(255).optional(),
  description: z.string().optional(),
  option_type: z.enum(['type A', 'type B']),
  type: z.string().min(1, '타입을 입력해 주세요'),
  orientation: z.string().max(20, '방향은 20자 이내로 입력해주세요').min(1, '방향을 입력해주세요'),
  placement: z
    .string()
    .max(20, '설치위치는 20자 이내로 입력해주세요')
    .min(1, '설치 위치를 입력해주세요'),
  address_description: z.string().optional(),
  device: z.coerce.number().min(1, '기기 수를 입력해주세요'),
  surface: z.coerce.number().min(1, '면 수를 입력해주세요'),
  total_structure_count: z.coerce.number().min(1, '총 구좌 수를 입력해주세요'),
  spec: z.string().optional(),
  resolution: z.string().optional(),
  start_at: z.string().min(1, '운영 시작 시간을 입력해주세요'),
  end_at: z.string().min(1, '운영 종료 시간을 입력해주세요'),
  period_value: z.coerce.number().min(1, '최소 계약 기간을 입력해주세요'),
  period_type: z.enum(['개월', '주']),
  is_visible: z.boolean(),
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
  // 버스 정류소 코드 배열 (필수)
  bus_codes: z
    .array(
      z.object({
        bus_stop_code: z.coerce.number(),
      })
    )
    .min(1, '최소 1개의 버스 정류장을 선택해주세요'),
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
  const [serverErrors, setServerErrors] = useState<any>(null)
  // 새로운 API 스키마를 위한 상태
  const [busStopCodes, setBusStopCodes] = useState<number[]>([])
  const [busStopOptionsMapping, setBusStopOptionsMapping] = useState<{
    [busStopCode: string]: Array<{
      option_id?: number // 서버에서 온 옵션만 가짐
      transmission_second: number
      transmission_per_day: number
      price: number
      description?: string
      original?: {
        // 수정 감지용
        transmission_second: number
        transmission_per_day: number
        price: number
        description?: string
      }
    }>
  }>({})
  // 삭제된 옵션 ID 추적
  const [deletedOptionIds, setDeletedOptionIds] = useState<number[]>([])
  // 정류소 관리 상태 추가
  const [selectedBusStops, setSelectedBusStops] = useState<
    { bus_stop_id: number; code: number; name: string }[]
  >([])
  const [busStopSearchForm, setBusStopSearchForm] = useState({
    search: '',
  })
  const [showBusStopSearch, setShowBusStopSearch] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<BusEditFormData>({
    resolver: zodResolver(busEditSchema) as any,
  })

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

    if (firstErrorField) {
      let selector: string = ''
      let element: HTMLElement | null = null

      // bus_codes 관련 에러 처리
      if (firstErrorField.startsWith('bus_codes')) {
        selector = '#bus-stop-management'
        element = document.querySelector(selector)
      } else if (firstErrorField === 'start_at' || firstErrorField === 'end_at') {
        selector = `[name="${firstErrorField}"]`
        element = document.querySelector(selector)
      } else {
        // 기본적인 필드 선택
        selector = `[name="${firstErrorField}"]`
        element = document.querySelector(selector)

        // 요소를 찾지 못하면 id로 섹션 찾기
        if (!element) {
          const sectionMapping: { [key: string]: string } = {
            name: '#basic-info',
            description: '#basic-info',
            option_type: '#shelter-info',
            type: '#shelter-info',
            orientation: '#shelter-info',
            placement: '#shelter-info',
            device: '#installation-info',
            surface: '#installation-info',
            total_structure_count: '#installation-info',
            spec: '#tech-spec',
            resolution: '#tech-spec',
            period_value: '#operation-info',
            period_type: '#operation-info',
          }

          const sectionId = sectionMapping[firstErrorField]
          if (sectionId) {
            selector = sectionId
            element = document.querySelector(selector)
          }
        }
      }

      if (element) {
        element.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
          inline: 'nearest',
        })

        // 포커스가 가능한 요소면 포커스
        if (
          element.tagName === 'INPUT' ||
          element.tagName === 'TEXTAREA' ||
          element.tagName === 'SELECT'
        ) {
          setTimeout(() => {
            element.focus()
          }, 300)
        }
      }
    }
  }, [errors, getFirstErrorField])

  // 에러 발생 시 자동 스크롤
  useEffect(() => {
    if (Object.keys(errors).length > 0) {
      scrollToError()
    }
  }, [errors, scrollToError])

  const updateMutation = useV1AdminsBusSinglesUpdatePartialUpdateMutation({
    options: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['useAdminMediaData'] })
        queryClient.invalidateQueries({ queryKey: ['V_1_ADMINS_BUS_SINGLES_RETRIEVE'] })
        // 특정 매체의 상세 데이터 캐시 무효화
        queryClient.invalidateQueries({
          queryKey: ['V_1_ADMINS_BUS_SINGLES_RETRIEVE_2', { mediaId: parseInt(mediaId) }],
        })
        // 옵션 데이터 캐시도 무효화
        queryClient.invalidateQueries({ queryKey: ['V_1_ADMINS_MEDIAS_OPTIONS_LIST'] })
        addNotification({
          type: 'success',
          title: '버스 단일 광고가 수정되었습니다.',
          message: `"${watch('name')}" 버스 단일 광고가 성공적으로 수정되었습니다.`,
        })
        router.push(`/admin/media/${mediaId}/view?category=bus`)
      },
      onError: (error: any) => {
        console.log('에러 응답:', error.response?.data)

        // 서버 에러를 상태에 저장
        if (error.response?.data) {
          setServerErrors(error.response.data)
        }

        addNotification({
          type: 'error',
          title: '수정 실패',
          message: '버스 단일 광고 수정에 실패했습니다.',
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
        option_type: initialData.option_type || 'type B',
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
        locations:
          initialData.media_locations?.map((loc: any) => ({
            location_code: loc.location_code,
          })) || [],
        coordinates: initialData.coordinates || [],
        // bus_codes 초기화 - 기존 정류소 데이터로 설정 (숫자로 변환)
        bus_codes:
          initialData.bus_stop_items?.map((item: any) => ({
            bus_stop_code: Number(item.bus_stop_code),
          })) || [],
      })

      // 기존 이미지 설정
      if (initialData.image_url && initialData.image_url.length > 0) {
        const filteredImages = initialData.image_url.filter(
          (url: string | null) => url !== null
        ) as string[]
        setExistingImages(filteredImages)
      } else {
        setExistingImages([])
      }

      // 기존 정류소를 selectedBusStops에 설정
      if (initialData.bus_stop_items) {
        const mappedBusStops = initialData.bus_stop_items.map((item: any) => ({
          bus_stop_id: null, // 기존 데이터에는 bus_stop_id가 없음
          code: item.bus_stop_code,
          name: item.bus_stop_name,
        }))

        console.log('기존 정류소 초기화:', mappedBusStops)
        setSelectedBusStops(mappedBusStops)

        // 새로운 API 스키마: bus_codes 배열 초기화
        const busCodesList = initialData.bus_stop_items.map((busStop: any) => busStop.bus_stop_code)
        setBusStopCodes(busCodesList)

        // 정류소별 기본 설정 (새로운 API 스키마용)
        const optionsMappingForUI: {
          [busStopCode: string]: Array<{
            transmission_second: number
            transmission_per_day: number
            price: number
            description?: string
          }>
        } = {}

        initialData.bus_stop_items.forEach((busStop: any) => {
          const busStopCode = busStop.bus_stop_code.toString()
          optionsMappingForUI[busStopCode] = []
        })

        setBusStopOptionsMapping(optionsMappingForUI)
      }
    }
  }, [initialData, reset])

  // 옵션 데이터 로딩 시 정류소별 옵션 매핑 (새로운 API 스키마용)
  useEffect(() => {
    if (mediaOptionsResponse?.results && initialData?.bus_stop_items) {
      const optionsMappingForUI: {
        [busStopCode: string]: Array<{
          option_id?: number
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
      } = {}

      // 각 정류소별로 연결된 옵션들 찾기 (새로운 API 스키마용)
      const isTypeB = initialData.option_type === 'type B'

      initialData.bus_stop_items.forEach((busStop: any, index: number) => {
        const busStopCode = busStop.bus_stop_code.toString()
        const isFirstBusStop = index === 0

        // 이 정류소와 연결된 옵션들 필터링 (삭제된 옵션 제외)
        const relatedOptions = mediaOptionsResponse.results.filter((option: any) => {
          if (deletedOptionIds.includes(option.option_id)) return false

          // Type B: bus_stop_info가 없는 옵션은 첫 번째 정류장에만 할당
          if (isTypeB && !option.bus_stop_info) {
            return isFirstBusStop
          }

          // Type A 또는 bus_stop_info가 있는 경우: 정류장 코드로 매칭
          return option.bus_stop_info?.code === busStop.bus_stop_code
        })

        // UI용 옵션 매핑 생성 (option_id와 original 포함)
        if (relatedOptions.length > 0) {
          optionsMappingForUI[busStopCode] = relatedOptions.map((option: any) => ({
            option_id: option.option_id,
            transmission_second: option.transmission_second,
            transmission_per_day: option.transmission_per_day,
            price: option.price,
            description: option.description || '',
            original: {
              transmission_second: option.transmission_second,
              transmission_per_day: option.transmission_per_day,
              price: option.price,
              description: option.description || '',
            },
          }))
        } else {
          // 기존 옵션이 없으면 빈 배열 (새 옵션은 사용자가 추가)
          optionsMappingForUI[busStopCode] = []
        }
      })

      setBusStopOptionsMapping(optionsMappingForUI)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mediaOptionsResponse, initialData?.bus_stop_items]) // deletedOptionIds 제외!

  // option_type 변경 시 옵션 초기화 (백엔드에서 타입 변경 시 기존 옵션이 삭제되므로 프론트도 동기화)
  const currentOptionType = watch('option_type')
  const prevOptionTypeRef = useRef<string | undefined>(undefined)

  useEffect(() => {
    // 이전 값이 있고, 현재 값과 다른 경우에만 초기화
    if (prevOptionTypeRef.current !== undefined && prevOptionTypeRef.current !== currentOptionType) {
      // 모든 정류장의 옵션을 빈 배열로 초기화
      setBusStopOptionsMapping((prev) => {
        const newMapping: typeof prev = {}
        Object.keys(prev).forEach((code) => {
          newMapping[code] = []
        })
        return newMapping
      })
      // 삭제된 옵션 ID도 초기화
      setDeletedOptionIds([])
    }
    prevOptionTypeRef.current = currentOptionType
  }, [currentOptionType])

  // 새 옵션 생성 함수 (새로운 스키마에서는 직접 옵션 배열에 추가)
  const handleCreateOption = async (
    busStopCode: number,
    optionData: {
      transmission_second: number
      transmission_per_day: number
      price: number
      description?: string
    }
  ) => {
    // 새로운 스키마에서는 즉시 UI 상태에 추가 (제출 시 API로 전송)
    const busStopCodeStr = busStopCode.toString()
    const newOptions = [...(busStopOptionsMapping[busStopCodeStr] || [])]
    newOptions.push(optionData)

    setBusStopOptionsMapping({
      ...busStopOptionsMapping,
      [busStopCodeStr]: newOptions,
    })

    addNotification({
      type: 'success',
      title: '새 옵션이 추가되었습니다.',
      message: '폼 제출 시 서버에 저장됩니다.',
    })
  }

  // 옵션 수정 감지 함수
  const isOptionModified = (option: {
    option_id?: number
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
  }) => {
    if (!option.original) return false
    return (
      option.transmission_second !== option.original.transmission_second ||
      option.transmission_per_day !== option.original.transmission_per_day ||
      option.price !== option.original.price ||
      option.description !== option.original.description
    )
  }

  // 옵션 삭제 핸들러
  const handleDeleteOption = (busStopCode: string, optionIndex: number) => {
    const option = busStopOptionsMapping[busStopCode][optionIndex]

    // 기존 옵션이면 deletedOptionIds에 추가
    if (option.option_id) {
      setDeletedOptionIds((prev) => [...prev, option.option_id!])
    }

    // 로컬 상태에서 제거
    const newOptions = [...busStopOptionsMapping[busStopCode]]
    newOptions.splice(optionIndex, 1)
    setBusStopOptionsMapping({
      ...busStopOptionsMapping,
      [busStopCode]: newOptions,
    })
  }

  // 정류소 추가 함수
  const handleAddBusStop = (busStop: { bus_stop_id: number; code: number; name: string }) => {
    // 이미 추가된 정류소인지 확인 (code로 비교)
    const isAlreadyAdded = selectedBusStops.some(
      (existingBusStop) => existingBusStop.code === busStop.code
    )

    if (isAlreadyAdded) {
      addNotification({
        type: 'warning',
        title: '이미 추가된 정류소입니다.',
        message: `"${busStop.name}"는 이미 선택되었습니다.`,
      })
      return
    }

    // 정류소 추가
    const newSelectedBusStops = [...selectedBusStops, busStop]
    setSelectedBusStops(newSelectedBusStops)

    // busStopCodes 업데이트
    setBusStopCodes([...busStopCodes, busStop.code])

    // react-hook-form과 동기화 - bus_codes 필드 업데이트 (숫자로 변환)
    const newBusCodes = newSelectedBusStops.map((b) => ({ bus_stop_code: Number(b.code) }))
    setValue('bus_codes', newBusCodes, { shouldValidate: true })

    // 새 정류소에 기본 옵션 추가
    const busStopCodeStr = busStop.code.toString()
    setBusStopOptionsMapping({
      ...busStopOptionsMapping,
      [busStopCodeStr]: [
        {
          transmission_second: 10,
          transmission_per_day: 100,
          price: 0,
          description: '',
        },
      ],
    })

    addNotification({
      type: 'success',
      title: '정류소가 추가되었습니다.',
      message: `"${busStop.name}"가 성공적으로 추가되었습니다.`,
    })
  }

  // 정류소 제거 함수
  const handleRemoveBusStop = (busStopCode: string) => {
    const busStop = selectedBusStops.find((b) => b.code.toString() === busStopCode)
    if (!busStop) return

    // 정류소 제거
    const newSelectedBusStops = selectedBusStops.filter((b) => b.code.toString() !== busStopCode)
    setSelectedBusStops(newSelectedBusStops)

    // busStopCodes 업데이트
    setBusStopCodes(busStopCodes.filter((code) => code !== busStop.code))

    // react-hook-form과 동기화 - bus_codes 필드 업데이트 (숫자로 변환)
    const newBusCodes = newSelectedBusStops.map((b) => ({ bus_stop_code: Number(b.code) }))
    setValue('bus_codes', newBusCodes, { shouldValidate: true })

    // 해당 정류소의 옵션 제거
    const newOptionsMapping = { ...busStopOptionsMapping }
    delete newOptionsMapping[busStop.code.toString()]
    setBusStopOptionsMapping(newOptionsMapping)

    addNotification({
      type: 'success',
      title: '정류소가 제거되었습니다.',
      message: `"${busStop.name}"가 성공적으로 제거되었습니다.`,
    })
  }

  const onSubmit = async (data: BusEditFormData) => {
    try {
      setLoading(true)

      // FormData 생성 (multipart/form-data 지원)
      const formData = new FormData()
      formData.append('name', data.name)
      if (data.media_classification) {
        formData.append('media_classification', data.media_classification)
      }
      formData.append('description', data.description || '')
      formData.append('option_type', data.option_type)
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

      // 위치 정보 (기존 값 유지)
      if (data.locations && data.locations.length > 0) {
        formData.append('locations', JSON.stringify(data.locations))
      }

      // 좌표 정보 (기존 값 유지)
      if (data.coordinates && data.coordinates.length > 0) {
        formData.append('coordinates', JSON.stringify(data.coordinates))
      }

      // 기존 이미지 URL 유지 (삭제되지 않은 것들)
      console.log('=== 이미지 디버깅 ===')
      console.log('existingImages:', existingImages)
      console.log('new images:', images)

      // 기존 이미지 처리 - JSON으로 변환하여 전송
      const validImages = existingImages.filter(
        (url) => url && typeof url === 'string' && url.trim() !== ''
      )
      formData.append('image_url', JSON.stringify(validImages))

      // 새로운 이미지 추가
      images.forEach((file) => {
        formData.append('images', file)
      })

      // 새로운 API 스키마: bus_codes와 options 분리

      // 1. bus_codes 배열 생성 (selectedBusStops 기반)
      const busCodesArray = selectedBusStops.map((busStop) => ({
        bus_stop_code: busStop.code,
      }))

      if (busCodesArray.length > 0) {
        formData.append('bus_codes', JSON.stringify(busCodesArray))
      }

      // 2. 옵션 처리 (option_type에 따라 다름)
      const allOptionsArray: any[] = []

      if (data.option_type === 'type A') {
        // type A: 정류장별 개별 옵션 (bus_stop_code 포함)
        Object.entries(busStopOptionsMapping).forEach(([busStopCode, options]) => {
          options.forEach((option) => {
            allOptionsArray.push({
              ...option,
              bus_stop_code: busStopCode, // type A는 정류장 코드 포함
            })
          })
        })
      } else {
        // type B: 공통 옵션 (정류장 코드 없이)
        // selectedBusStops 기준으로 첫 번째 정류장 코드 사용 (UI와 일치)
        const firstBusStopCode = selectedBusStops[0]?.code?.toString()
        if (firstBusStopCode && busStopOptionsMapping[firstBusStopCode]) {
          busStopOptionsMapping[firstBusStopCode].forEach((option) => {
            allOptionsArray.push({
              ...option,
              // bus_stop_code 없음 (type B는 공통 옵션)
            })
          })
        }
      }

      // 2-1. 수정된 기존 옵션 (option_id 포함)
      const modifiedOptions = allOptionsArray
        .filter((opt) => opt.option_id && isOptionModified(opt))
        .map((opt) => ({
          option_id: opt.option_id,
          transmission_second: opt.transmission_second,
          transmission_per_day: opt.transmission_per_day,
          price: opt.price,
          description: opt.description || null,
          ...(data.option_type === 'type A' ? { bus_stop_code: opt.bus_stop_code } : {}),
        }))

      // 2-2. 새로 추가된 옵션 (option_id 없음)
      const newOptions = allOptionsArray
        .filter((opt) => !opt.option_id)
        .map((opt) => ({
          transmission_second: opt.transmission_second,
          transmission_per_day: opt.transmission_per_day,
          price: opt.price,
          description: opt.description || null,
          ...(data.option_type === 'type A' ? { bus_stop_code: opt.bus_stop_code } : {}),
        }))

      // 2-3. update_options: 수정된 옵션 + 새 옵션 합쳐서 전송
      const allUpdates = [...modifiedOptions, ...newOptions]
      if (allUpdates.length > 0) {
        formData.append('update_options', JSON.stringify(allUpdates))
      }

      // 2-4. delete_options: 삭제된 옵션 ID
      if (deletedOptionIds.length > 0) {
        formData.append('delete_options', JSON.stringify(deletedOptionIds))
      }

      console.log('=== 버스 단일 수정 API 데이터 ===')
      console.log('bus_codes:', busCodesArray)
      console.log('update_options (수정+새옵션):', allUpdates)
      console.log('  - 수정된 옵션:', modifiedOptions)
      console.log('  - 새 옵션:', newOptions)
      console.log('delete_options:', deletedOptionIds)
      console.log('option_type:', data.option_type)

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

      <form onSubmit={handleSubmit(onSubmit as any)} className="space-y-6">
        {/* 기본 정보 */}
        <Card className="p-6">
          <FormSection title="기본 정보" description="버스 단일 광고의 기본 정보를 입력해주세요.">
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
          <FormSection title="쉘터 정보" description="버스 쉘터의 기본 정보를 입력해주세요.">
            <FormGroup>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  옵션 방식 <span className="text-red-500">*</span>
                </label>
                <select
                  className="block w-full rounded-md border-gray-300 shadow-sm focus:border-purple-500 focus:ring-purple-500"
                  value={watch('option_type')}
                  onChange={(e) => setValue('option_type', e.target.value as 'type A' | 'type B')}
                >
                  <option value="type A">type A (정류장별 개별 옵션)</option>
                  <option value="type B">type B (공통 옵션)</option>
                </select>
                {errors.option_type && (
                  <p className="mt-1 text-sm text-red-600">{errors.option_type.message}</p>
                )}
              </div>

              <TextField
                label="타입"
                name="type"
                required
                placeholder="예: 디지털, LED"
                value={watch('type')}
                onChange={(value) => setValue('type', value)}
                error={errors.type?.message}
              />

              <TextField
                label="방향"
                required
                name="orientation"
                placeholder="예: 북향, 남향, 동향, 서향"
                value={watch('orientation')}
                onChange={(value) => setValue('orientation', value)}
                error={errors.orientation?.message}
              />

              <TextField
                label="설치위치"
                required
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
          <FormSection title="설치 정보" description="버스 쉘터의 설치 현황을 입력해주세요.">
            <FormGroup>
              <div className="grid grid-cols-3 gap-4">
                <TextField
                  label="기기 수"
                  name="device"
                  type="number"
                  required
                  placeholder="예: 2"
                  value={watch('device')?.toString() || ''}
                  onChange={(value) =>
                    setValue('device', value === '' ? ('' as any) : Number(value))
                  }
                  error={errors.device?.message}
                />

                <TextField
                  label="면 수"
                  name="surface"
                  type="number"
                  required
                  placeholder="예: 2"
                  value={watch('surface')?.toString() || ''}
                  onChange={(value) =>
                    setValue('surface', value === '' ? ('' as any) : Number(value))
                  }
                  error={errors.surface?.message}
                />

                <TextField
                  label="총 구좌 수"
                  name="total_structure_count"
                  type="number"
                  required
                  placeholder="예: 1"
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

        {/* 기술 사양 */}
        <Card className="p-6">
          <FormSection title="기술 사양" description="디스플레이의 기술적 사양을 입력해주세요.">
            <FormGroup>
              <div className="grid grid-cols-2 gap-4">
                <TextField
                  label="인치"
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
                    checked={watch('is_visible') ?? true}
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

        {/* 정류소 관리 */}
        <Card id="bus-stop-management" className="p-6">
          <FormSection
            title="정류소 관리"
            description="버스 단일 광고에 연결될 정류소를 관리할 수 있습니다."
          >
            <FormGroup>
              {/* bus_codes 에러 메시지 */}
              {errors.bus_codes && (
                <div className="mb-4 text-sm text-red-600">
                  {typeof errors.bus_codes === 'string'
                    ? errors.bus_codes
                    : errors.bus_codes.message || '최소 1개의 버스 정류장을 선택해주세요'}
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
                        key={busStop.code.toString()}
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
                          onClick={() => handleRemoveBusStop(busStop.code.toString())}
                          className="border-red-300 text-red-600 hover:bg-red-50"
                        >
                          <X className="mr-1 h-3 w-3" />
                          제거
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-lg border-2 border-dashed border-gray-300 p-6 text-center">
                    <p className="text-sm text-gray-500">선택된 정류소가 없습니다.</p>
                    <p className="mt-1 text-xs text-gray-400">
                      아래에서 정류소를 검색하여 추가하세요.
                    </p>
                  </div>
                )}
              </div>

              {/* 정류소 검색 및 추가 */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <div className="flex-1">
                    <input
                      type="text"
                      placeholder="정류소명 또는 코드로 검색..."
                      value={busStopSearchForm.search}
                      onChange={(e) => {
                        setBusStopSearchForm({ search: e.target.value })
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          if (busStopSearchForm.search.trim()) {
                            setShowBusStopSearch(true)
                            refetchBusStops()
                          }
                        }
                      }}
                      className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-purple-500 focus:ring-purple-500"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setShowBusStopSearch(true)
                      refetchBusStops()
                    }}
                    disabled={!busStopSearchForm.search.trim()}
                  >
                    검색
                  </Button>
                </div>

                {/* 검색 결과 */}
                {showBusStopSearch && busStopSearchForm.search && (
                  <div className="rounded-lg border border-gray-200 bg-white">
                    <div className="border-b border-gray-200 px-4 py-2">
                      <h4 className="text-sm font-medium text-gray-900">검색 결과</h4>
                    </div>
                    <div className="max-h-60 overflow-y-auto">
                      {busStopsLoading ? (
                        <div className="p-4 text-center">
                          <p className="text-sm text-gray-500">검색 중...</p>
                        </div>
                      ) : busStopsSearchResponse?.results &&
                        busStopsSearchResponse.results.length > 0 ? (
                        busStopsSearchResponse.results.map((busStop: any) => {
                          const isAlreadyAdded = selectedBusStops.some(
                            (selected) => selected.code.toString() === busStop.bus_stop_code
                          )

                          console.log(
                            `정류소 중복 체크 - ${busStop.bus_stop_name}: ${isAlreadyAdded}`
                          )

                          return (
                            <div
                              key={busStop.bus_stop_id}
                              className="flex items-center justify-between border-b border-gray-100 p-3 last:border-b-0"
                            >
                              <div>
                                <p className="text-sm font-medium text-gray-900">
                                  {busStop.bus_stop_name}
                                </p>
                                <p className="text-xs text-gray-500">
                                  코드: {busStop.bus_stop_code}
                                </p>
                              </div>
                              <Button
                                variant="outline"
                                type="button"
                                size="sm"
                                onClick={() => {
                                  handleAddBusStop({
                                    bus_stop_id: busStop.bus_stop_id,
                                    code: busStop.bus_stop_code,
                                    name: busStop.bus_stop_name,
                                  })
                                  setBusStopSearchForm({ search: '' })
                                  setShowBusStopSearch(false)
                                }}
                                disabled={isAlreadyAdded}
                              >
                                {isAlreadyAdded ? '추가됨' : '추가'}
                              </Button>
                            </div>
                          )
                        })
                      ) : (
                        <div className="p-4 text-center">
                          <p className="text-sm text-gray-500">검색 결과가 없습니다.</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </FormGroup>
          </FormSection>
        </Card>

        {/* 정류소별 옵션 관리 (새로운 API 스키마용) */}
        {selectedBusStops.length > 0 && (
          <Card className="p-6">
            <FormSection
              title="버스 정류장별 옵션"
              description={
                watch('option_type') === 'type A'
                  ? 'type A: 각 정류장별로 서로 다른 옵션을 설정할 수 있습니다.'
                  : watch('option_type') === 'type B'
                    ? 'type B: 모든 정류장이 동일한 옵션을 공유합니다. (첫 번째 정류장에만 옵션 설정)'
                    : '각 정류장별로 송출 및 가격 옵션을 설정해주세요.'
              }
            >
              <FormGroup>
                {/* 옵션 방식별 안내 */}
                <div
                  className="mb-6 rounded-lg border p-4"
                  style={{
                    backgroundColor:
                      watch('option_type') === 'type A'
                        ? '#f0f9ff'
                        : watch('option_type') === 'type B'
                          ? '#f0fdf4'
                          : '#f3f4f6',
                    borderColor:
                      watch('option_type') === 'type A'
                        ? '#0284c7'
                        : watch('option_type') === 'type B'
                          ? '#059669'
                          : '#9ca3af',
                  }}
                >
                  <div className="mb-2 flex items-center gap-2">
                    <div
                      className="h-3 w-3 rounded-full"
                      style={{
                        backgroundColor:
                          watch('option_type') === 'type A'
                            ? '#0284c7'
                            : watch('option_type') === 'type B'
                              ? '#059669'
                              : '#9ca3af',
                      }}
                    ></div>
                    <span className="font-medium">
                      {watch('option_type') ? `${watch('option_type')} 모드` : '옵션 방식 미선택'}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">
                    {watch('option_type') === 'type A'
                      ? '각 정류장마다 개별 옵션 설정이 가능하며, API에서 옵션에 bus_stop_code가 포함됩니다.'
                      : watch('option_type') === 'type B'
                        ? '모든 정류장이 동일한 옵션을 공유하며, API에서 옵션에 bus_stop_code가 없습니다.'
                        : '옵션 방식을 먼저 선택해주세요.'}
                  </p>
                </div>

                {watch('option_type') === 'type B' && (
                  <div className="mb-4 rounded-md border border-amber-200 bg-amber-50 p-3">
                    <p className="text-sm text-amber-700">
                      <strong>type B</strong>: 첫 번째 정류장의 옵션이 모든 정류장에 자동으로
                      적용됩니다.
                    </p>
                  </div>
                )}

                {selectedBusStops.map((busStop, busStopIndex) => {
                  // type B는 첫 번째 정류장만 옵션 설정
                  const isTypeB = watch('option_type') === 'type B'
                  const shouldShowOptions = !isTypeB || busStopIndex === 0
                  const busStopCode = busStop.code.toString()

                  return (
                    <div
                      key={busStopCode}
                      className={`mb-6 rounded-lg border p-4 ${
                        shouldShowOptions ? 'bg-gray-50' : 'bg-gray-100 opacity-75'
                      }`}
                    >
                      <div className="mb-4 flex items-center justify-between">
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-900">
                            {busStop.name}
                            {isTypeB && busStopIndex === 0 && (
                              <span className="ml-2 rounded bg-green-100 px-2 py-1 text-xs text-green-700">
                                공통 옵션 설정
                              </span>
                            )}
                            {isTypeB && busStopIndex > 0 && (
                              <span className="ml-2 rounded bg-gray-100 px-2 py-1 text-xs text-gray-600">
                                첫 번째 옵션 적용
                              </span>
                            )}
                          </h4>
                        </div>
                        <span className="text-sm text-gray-500">정류장 코드: {busStop.code}</span>
                      </div>

                      {!shouldShowOptions && (
                        <div className="rounded-md border border-gray-200 bg-gray-50 p-3">
                          <p className="text-center text-sm text-gray-600">
                            type B 모드: 첫 번째 정류장의 옵션이 이 정류장에도 적용됩니다.
                          </p>
                        </div>
                      )}

                      {/* 해당 정류소의 옵션 목록 (type B는 첫 번째만) */}
                      {shouldShowOptions &&
                        busStopOptionsMapping[busStopCode]?.map((option, optionIndex) => (
                          <div
                            key={option.option_id || `new-${optionIndex}`}
                            className={`mb-4 rounded-lg border p-4 ${
                              isOptionModified(option)
                                ? 'border-2 border-yellow-400 bg-yellow-50'
                                : option.option_id
                                  ? 'border-gray-200 bg-white'
                                  : 'border-2 border-dashed border-green-300 bg-green-50'
                            }`}
                          >
                            <div className="mb-3 flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <h5 className="font-medium">옵션 {optionIndex + 1}</h5>
                                {option.option_id ? (
                                  isOptionModified(option) && (
                                    <span className="rounded bg-yellow-200 px-2 py-0.5 text-xs text-yellow-800">
                                      수정됨
                                    </span>
                                  )
                                ) : (
                                  <span className="rounded bg-green-200 px-2 py-0.5 text-xs text-green-800">
                                    새 옵션
                                  </span>
                                )}
                              </div>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => handleDeleteOption(busStopCode, optionIndex)}
                                className="text-red-600 hover:bg-red-50"
                              >
                                삭제
                              </Button>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <label className="mb-1 block text-sm font-medium text-gray-700">
                                  송출 시간 (초)
                                </label>
                                <input
                                  type="number"
                                  min="1"
                                  value={option.transmission_second?.toString() || ''}
                                  onChange={(e) => {
                                    const newOptions = [...busStopOptionsMapping[busStopCode]]
                                    newOptions[optionIndex].transmission_second =
                                      e.target.value === '' ? ('' as any) : Number(e.target.value)
                                    setBusStopOptionsMapping({
                                      ...busStopOptionsMapping,
                                      [busStopCode]: newOptions,
                                    })
                                    // 입력 시 에러 초기화
                                    setServerErrors(null)
                                  }}
                                  onWheel={(e) => e.currentTarget.blur()}
                                  className="w-full rounded-md border border-gray-300 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                                />
                                {serverErrors?.options?.[0]?.transmission_second?.[0] && (
                                  <p className="mt-1 text-sm text-red-600">
                                    {serverErrors.options[0].transmission_second[0]}
                                  </p>
                                )}
                              </div>

                              <div>
                                <label className="mb-1 block text-sm font-medium text-gray-700">
                                  하루 송출 횟수
                                </label>
                                <input
                                  type="number"
                                  min="1"
                                  value={option.transmission_per_day?.toString() || ''}
                                  onChange={(e) => {
                                    const newOptions = [...busStopOptionsMapping[busStopCode]]
                                    newOptions[optionIndex].transmission_per_day =
                                      e.target.value === '' ? ('' as any) : Number(e.target.value)
                                    setBusStopOptionsMapping({
                                      ...busStopOptionsMapping,
                                      [busStopCode]: newOptions,
                                    })
                                    // 입력 시 에러 초기화
                                    setServerErrors(null)
                                  }}
                                  onWheel={(e) => e.currentTarget.blur()}
                                  className="w-full rounded-md border border-gray-300 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                                />
                                {serverErrors?.options?.[0]?.transmission_per_day?.[0] && (
                                  <p className="mt-1 text-sm text-red-600">
                                    {serverErrors.options[0].transmission_per_day[0]}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="mt-4 grid grid-cols-2 gap-4">
                              <div>
                                <label className="mb-1 block text-sm font-medium text-gray-700">
                                  옵션 가격
                                </label>
                                <input
                                  type="number"
                                  min="1"
                                  value={option.price?.toString() || ''}
                                  onChange={(e) => {
                                    const newOptions = [...busStopOptionsMapping[busStopCode]]
                                    newOptions[optionIndex].price =
                                      e.target.value === '' ? ('' as any) : Number(e.target.value)
                                    setBusStopOptionsMapping({
                                      ...busStopOptionsMapping,
                                      [busStopCode]: newOptions,
                                    })
                                    // 입력 시 에러 초기화
                                    setServerErrors(null)
                                  }}
                                  onWheel={(e) => e.currentTarget.blur()}
                                  className="w-full rounded-md border border-gray-300 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                                />
                                {serverErrors?.options?.[0]?.price?.[0] && (
                                  <p className="mt-1 text-sm text-red-600">
                                    {serverErrors.options[0].price[0]}
                                  </p>
                                )}
                              </div>

                              <div>
                                <label className="mb-1 block text-sm font-medium text-gray-700">
                                  옵션 설명
                                </label>
                                <Input
                                  type="text"
                                  maxLength={50}
                                  value={option.description || ''}
                                  onChange={(e) => {
                                    const newOptions = [...busStopOptionsMapping[busStopCode]]
                                    newOptions[optionIndex].description = e.target.value
                                    setBusStopOptionsMapping({
                                      ...busStopOptionsMapping,
                                      [busStopCode]: newOptions,
                                    })
                                  }}
                                  className="w-full rounded-md border border-gray-300 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                                />
                              </div>
                            </div>
                          </div>
                        ))}

                      {/* 옵션 추가 버튼 (type B는 첫 번째만) */}
                      {shouldShowOptions && (
                        <div className="mt-4">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                              const newOptions = [...(busStopOptionsMapping[busStopCode] || [])]
                              newOptions.push({
                                transmission_second: 10,
                                transmission_per_day: 100,
                                price: 0,
                                description: '',
                              })
                              setBusStopOptionsMapping({
                                ...busStopOptionsMapping,
                                [busStopCode]: newOptions,
                              })
                            }}
                            className="border-2 border-dashed border-gray-300"
                          >
                            + 이 정류장에 옵션 추가
                          </Button>
                        </div>
                      )}
                    </div>
                  )
                })}
              </FormGroup>
            </FormSection>
          </Card>
        )}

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
              버스 단일 광고 수정
            </Button>
          )}
        </div>
      </form>
    </div>
  )
}
