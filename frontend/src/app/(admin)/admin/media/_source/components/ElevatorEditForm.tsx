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
  SelectField,
  FileUploadField,
  FormSection,
  FormGroup,
} from '../../../_components/form-fields'
import { LoadingButton } from '../../../_components/loading'
import { useNotification } from '../../../_components/notification'
import { ArrowLeft, Save, X } from 'lucide-react'
import { AddressInput } from '@/components/AddressInput'
import { useV1AdminsElevatorsUpdatePartialUpdateMutation } from '@/generated/swagger/AdminsElevator/AdminsElevator.query'
import {
  useV1AdminsMediasOptionsListQuery,
  useV1AdminsMediasOptionsCreateCreateMutation,
} from '@/generated/swagger/AdminsMediaOptions/AdminsMediaOptions.query'
import { useQueryClient } from '@tanstack/react-query'

// 엘리베이터 수정 스키마
const elevatorEditSchema = z.object({
  name: z.string().min(1, '매체명을 입력해주세요'),
  media_classification: z.string().max(255).optional(),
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
  total_structure: z.number().min(1, '총 구좌 수를 입력해주세요'),
  unit_price: z.number().min(0, '단가를 입력해주세요'),
  spec: z.number().min(0, '인치를 입력해주세요'),
  resolution_width: z.number().min(1, '해상도(가로)를 입력해주세요'),
  resolution_height: z.number().min(1, '해상도(세로)를 입력해주세요'),
  start_at: z.string().optional(),
  end_at: z.string().optional(),
  period_value: z.number().min(1, '최소 계약 기간을 입력해주세요'),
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
  option_ids: z
    .array(
      z.object({
        id: z.number(),
      })
    )
    .optional(),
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
  const [selectedOptions, setSelectedOptions] = useState<number[]>([])
  const [showNewOptionForm, setShowNewOptionForm] = useState(false)
  const [newOptionForm, setNewOptionForm] = useState({
    transmission_second: 10,
    transmission_per_day: 100,
    price: 50000,
    description: '',
  })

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

  // 기존 좌표 수정을 위한 상태
  const [editableCoordinates, setEditableCoordinates] = useState<
    Array<{
      coordinate_id?: number
      lat: string
      lon: string
      address: string
      legalCode: string
      original?: {
        lat: string
        lon: string
        address: string
      }
    }>
  >([])
  const [deletedCoordinateIds, setDeletedCoordinateIds] = useState<number[]>([])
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

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<ElevatorEditFormData>({
    resolver: zodResolver(elevatorEditSchema),
    defaultValues: {
      name: '',
      type: '',
      orientation: '',
      placement: '',
      description: '',
      complex_name: '',
      brand: '',
      building_type: '',
      occupancy_year: new Date().getFullYear(),
      households: 0,
      ev_internal_monitor: 0,
      waiting_area_monitor: 0,
      total_structure: 0,
      unit_price: 0,
      spec: 0,
      resolution_width: 0,
      resolution_height: 0,
      start_at: '',
      end_at: '',
      period_value: 1,
      period_type: '개월',
      is_visible: true,
      locations: [],
      coordinates: [],
      option_ids: [],
    },
  })

  // 옵션 데이터 조회
  const { data: optionsData } = useV1AdminsMediasOptionsListQuery({
    variables: {
      mediaId: parseInt(mediaId),
    },
  })

  // 옵션 데이터 로드 시 editableOptions 초기화 (초기 로딩 시에만)
  useEffect(() => {
    if (optionsData?.results) {
      console.log('조회된 옵션 데이터:', optionsData)
      // 초기 로딩 시 editableOptions 설정
      // Note: 삭제는 handleDeleteOption에서 setEditableOptions로 처리하므로
      //       deletedOptionIds를 의존성에 넣으면 안됨 (로컬 추가된 옵션이 사라짐)
      const filteredOptions = optionsData.results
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
  }, [optionsData])

  // 새 옵션 생성 mutation
  const createOptionMutation = useV1AdminsMediasOptionsCreateCreateMutation({
    options: {
      onSuccess: (response) => {
        // 새로 생성된 옵션을 editableOptions에 직접 추가 (refetch 대신)
        if (response && response.option_id) {
          const newOption = {
            option_id: response.option_id,
            transmission_second: response.transmission_second,
            transmission_per_day: response.transmission_per_day,
            price: response.price,
            description: response.description || '',
            original: {
              transmission_second: response.transmission_second,
              transmission_per_day: response.transmission_per_day,
              price: response.price,
              description: response.description || '',
            },
          }
          setEditableOptions((prev) => [...prev, newOption])
          setSelectedOptions((prev) => [...prev, response.option_id])
        }

        setShowNewOptionForm(false)
        setNewOptionForm({
          transmission_second: 10,
          transmission_per_day: 100,
          price: 50000,
          description: '',
        })
      },
    },
  })

  const updateMutation = useV1AdminsElevatorsUpdatePartialUpdateMutation({
    options: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['useAdminMediaData'] })
        queryClient.invalidateQueries({ queryKey: ['V_1_ADMINS_ELEVATORS_RETRIEVE'] })
        // 특정 매체의 상세 데이터 캐시 무효화
        queryClient.invalidateQueries({
          queryKey: ['V_1_ADMINS_ELEVATORS_RETRIEVE_2', { mediaId: parseInt(mediaId) }],
        })
        // 옵션 데이터 캐시도 무효화
        queryClient.invalidateQueries({ queryKey: ['V_1_ADMINS_MEDIAS_OPTIONS_LIST'] })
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
        media_classification: initialData.media_classification || '',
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
            id: opt.option_id,
          })) || [],
      })

      // SelectField 업데이트를 위해 명시적으로 setValue 호출
      if (initialData.brand) {
        setTimeout(() => {
          setValue('brand', initialData.brand)
        }, 0)
        // setValue('brand', initialData.brand)
      }

      // 기존 이미지 설정
      if (initialData.image_url && initialData.image_url.length > 0) {
        setExistingImages(
          initialData.image_url.filter((url: string | null) => url !== null) as string[]
        )
      }

      // 기존 좌표 데이터로 editableCoordinates 초기화 (coordinate_id 포함)
      if (initialData.coordinates && initialData.coordinates.length > 0) {
        const initialCoords = initialData.coordinates.map((coord: any, index: number) => ({
          coordinate_id: coord.coordinate_id,
          lat: String(coord.lat || ''),
          lon: String(coord.lon || ''),
          address: coord.address || '',
          legalCode: initialData.media_locations?.[index]?.location_code || '',
          original: {
            lat: String(coord.lat || ''),
            lon: String(coord.lon || ''),
            address: coord.address || '',
          },
        }))
        setEditableCoordinates(initialCoords)
      }

      // 기존 옵션 설정
      if (initialData.media_options && initialData.media_options.length > 0) {
        const optionIds = initialData.media_options.map((opt: any) => opt.option_id)
        console.log('기존 옵션 IDs:', optionIds)
        console.log('기존 옵션 데이터:', initialData.media_options)
        setSelectedOptions(optionIds)
      }
    }
  }, [initialData, reset])

  // 옵션 수정 여부 확인 함수
  const isOptionModified = (option: (typeof editableOptions)[0]) => {
    if (!option.original) return false
    return (
      option.transmission_second !== option.original.transmission_second ||
      option.transmission_per_day !== option.original.transmission_per_day ||
      option.price !== option.original.price ||
      option.description !== option.original.description
    )
  }

  // 좌표 수정 여부 확인 함수
  const isCoordinateModified = (coord: (typeof editableCoordinates)[0]) => {
    if (!coord.original || !coord.coordinate_id) return false
    return (
      coord.lat !== coord.original.lat ||
      coord.lon !== coord.original.lon ||
      coord.address !== coord.original.address
    )
  }

  // AddressInput용 데이터 변환
  const addressInputValue = editableCoordinates.map((coord, index) => ({
    id: coord.coordinate_id?.toString() || `new-${index}`,
    address: coord.address,
    lat: coord.lat,
    lon: coord.lon,
    legalCode: coord.legalCode,
    adminCode: '',
    region: { sido: '', sigungu: '', dong: '' },
  }))

  // AddressInput onChange 핸들러
  const handleAddressInputChange = (
    newAddresses: Array<{
      id: string
      address: string
      lat: string
      lon: string
      legalCode: string
      adminCode: string
      region: { sido: string; sigungu: string; dong: string }
    }>
  ) => {
    // 삭제된 좌표 추적
    const currentIds = newAddresses.map((a) => a.id)
    editableCoordinates.forEach((coord) => {
      if (coord.coordinate_id && !currentIds.includes(coord.coordinate_id.toString())) {
        if (!deletedCoordinateIds.includes(coord.coordinate_id)) {
          setDeletedCoordinateIds((prev) => [...prev, coord.coordinate_id!])
        }
      }
    })

    // editableCoordinates 업데이트
    const updatedCoords = newAddresses.map((addr) => {
      const existingCoord = editableCoordinates.find(
        (c) => c.coordinate_id?.toString() === addr.id
      )
      return {
        coordinate_id: existingCoord?.coordinate_id,
        lat: addr.lat,
        lon: addr.lon,
        address: addr.address,
        legalCode: addr.legalCode || '',
        original: existingCoord?.original,
      }
    })
    setEditableCoordinates(updatedCoords)

    // addresses 상태도 동기화
    setAddresses(newAddresses)

    // 폼 데이터 업데이트
    const formCoordinates = newAddresses.map((addr) => ({
      lat: addr.lat,
      lon: addr.lon,
      address: addr.address,
    }))
    setValue('coordinates', formCoordinates)

    const newLocations = newAddresses
      .filter((addr) => addr.legalCode)
      .map((addr) => ({ location_code: addr.legalCode }))
    setValue('locations', newLocations)
  }

  // 옵션 삭제 핸들러
  const handleDeleteOption = (optionId: number) => {
    setEditableOptions((prev) => prev.filter((opt) => opt.option_id !== optionId))
    setDeletedOptionIds((prev) => [...prev, optionId])
    setSelectedOptions((prev) => {
      const updated = prev.filter((id) => id !== optionId)
      setValue(
        'option_ids',
        updated.map((id) => ({ id }))
      )
      return updated
    })
  }

  // 옵션 필드 변경 핸들러
  const handleOptionChange = (
    optionId: number,
    field: 'transmission_second' | 'transmission_per_day' | 'price' | 'description',
    value: string | number
  ) => {
    setEditableOptions((prev) =>
      prev.map((opt) =>
        opt.option_id === optionId
          ? {
              ...opt,
              [field]: field === 'description' ? value : Number(value),
            }
          : opt
      )
    )
  }

  const onSubmit = async (data: ElevatorEditFormData) => {
    try {
      console.log('수정 폼 제출 시작:', data)
      setLoading(true)

      // FormData 생성
      const formData = new FormData()
      formData.append('name', data.name)
      if (data.media_classification) {
        formData.append('media_classification', data.media_classification)
      }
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

      // === 좌표 처리 ===
      // 1. 새 좌표 추가 (coordinate_id 없음)
      const newCoordinates = editableCoordinates.filter((c) => !c.coordinate_id)
      if (newCoordinates.length > 0) {
        formData.append(
          'coordinates',
          JSON.stringify(
            newCoordinates.map((c) => ({
              lat: c.lat,
              lon: c.lon,
              address: c.address,
            }))
          )
        )
        console.log('➕ 새 좌표:', newCoordinates)
      }

      // 2. 위치 정보 (location_code 배열)
      const locationsData = editableCoordinates
        .filter((c) => c.legalCode)
        .map((c) => ({ location_code: c.legalCode }))
      if (locationsData.length > 0) {
        formData.append('locations', JSON.stringify(locationsData))
      }

      // 3. 수정된 기존 좌표 (coordinate_id 필수)
      const modifiedCoordinates = editableCoordinates
        .filter((c) => c.coordinate_id && isCoordinateModified(c))
        .map((c) => ({
          coordinate_id: c.coordinate_id,
          lat: c.lat,
          lon: c.lon,
          address: c.address,
        }))
      if (modifiedCoordinates.length > 0) {
        formData.append('update_coordinates', JSON.stringify(modifiedCoordinates))
        console.log('✏️ 수정된 좌표:', modifiedCoordinates)
      }

      // 4. 삭제된 좌표
      if (deletedCoordinateIds.length > 0) {
        formData.append('delete_coordinates', JSON.stringify(deletedCoordinateIds))
        console.log('🗑️ 삭제된 좌표 IDs:', deletedCoordinateIds)
      }

      // === 옵션 처리 ===
      // 5. 수정된 기존 옵션 (option_id 필수)
      const modifiedOptions = editableOptions
        .filter((opt) => isOptionModified(opt))
        .map((opt) => ({
          option_id: opt.option_id,
          transmission_second: opt.transmission_second,
          transmission_per_day: opt.transmission_per_day,
          price: opt.price,
          description: opt.description,
        }))
      if (modifiedOptions.length > 0) {
        formData.append('update_options', JSON.stringify(modifiedOptions))
        console.log('✏️ 수정된 옵션:', modifiedOptions)
      }

      // 6. 삭제된 옵션
      if (deletedOptionIds.length > 0) {
        formData.append('delete_options', JSON.stringify(deletedOptionIds))
        console.log('🗑️ 삭제된 옵션 IDs:', deletedOptionIds)
      }

      // 7. 선택된 옵션 ID (여전히 필요할 수 있음)
      if (selectedOptions.length > 0) {
        const optionIds = selectedOptions.map((id) => ({ id: id }))
        console.log('📋 엘리베이터 option_ids 전송:', optionIds)
        formData.append('option_ids', JSON.stringify(optionIds))
      }

      // 기존 이미지 처리
      const validImages = existingImages.filter(
        (url) => url && typeof url === 'string' && url.trim() !== ''
      )
      formData.append('image_url', JSON.stringify(validImages))

      // 새로운 이미지 추가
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

      <form
        onSubmit={handleSubmit(onSubmit, (errors) => {
          console.log('폼 유효성 검사 에러:', errors)
        })}
        className="space-y-6"
      >
        {/* 기본 정보 */}
        <Card className="p-6">
          <FormSection title="기본 정보" description="엘리베이터의 기본 정보를 입력해주세요.">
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
                label="매체 구분"
                name="media_classification"
                placeholder="예: 강남역, 대형전광판, 프리미엄 등"
                value={watch('media_classification') || ''}
                onChange={(value) => setValue('media_classification', value)}
                error={errors.media_classification?.message}
                hint="매체의 특정 키워드나 구분을 입력하세요 (선택사항)"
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

              <SelectField
                label="브랜드"
                name="brand"
                required
                options={[
                  { value: '포커스미디어', label: '포커스미디어' },
                  { value: '미디어믿', label: '미디어믿' },
                  { value: '타운보드S', label: '타운보드S' },
                ]}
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
                label="총 구좌 수"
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
          <FormSection title="기술 사양" description="모니터의 기술적 사양을 입력해주세요.">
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
                  label="인치"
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
                  <label className="mb-1 block text-sm font-medium text-gray-700">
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
                  <label className="mb-1 block text-sm font-medium text-gray-700">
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

        {/* 위치 정보 관리 */}
        <Card className="p-6">
          <FormSection
            title="위치 정보 관리"
            description="엘리베이터의 위치 좌표 정보를 관리할 수 있습니다."
          >
            <FormGroup>
              <div className="space-y-4">
                {/* AddressInput으로 통합 - 기존 좌표 표시 + 새 주소 추가 + 좌표 수정 */}
                <AddressInput
                  value={addressInputValue}
                  error={errors.locations?.message}
                  onChange={handleAddressInputChange}
                />

                {/* 삭제 예정 좌표 안내 */}
                {deletedCoordinateIds.length > 0 && (
                  <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                    <p>
                      <strong>삭제 예정:</strong> {deletedCoordinateIds.length}개 좌표가 저장 시
                      삭제됩니다.
                    </p>
                  </div>
                )}

                {/* 수정된 좌표 안내 */}
                {editableCoordinates.some((c) => isCoordinateModified(c)) && (
                  <div className="rounded border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-700">
                    <p>
                      <strong>수정됨:</strong>{' '}
                      {editableCoordinates.filter((c) => isCoordinateModified(c)).length}개 좌표가
                      수정되었습니다.
                    </p>
                  </div>
                )}

                <div className="rounded border bg-blue-50 p-3 text-sm text-gray-600">
                  <p>
                    <strong>안내:</strong>
                  </p>
                  <ul className="mt-1 space-y-1 text-xs">
                    <li>• 주소를 검색하면 자동으로 위도/경도가 설정됩니다</li>
                    <li>• 기존 좌표의 위도/경도를 직접 수정할 수 있습니다</li>
                    <li>• X 버튼으로 좌표를 삭제할 수 있습니다</li>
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
            description="엘리베이터 이미지를 추가하거나 수정할 수 있습니다."
          >
            <FormGroup>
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

        {/* 옵션 관리 */}
        <Card className="p-6">
          <FormSection title="옵션 관리" description="엘리베이터 광고 옵션을 설정할 수 있습니다.">
            <FormGroup>
              <div className="space-y-4">
                {/* 기존 옵션 목록 (인라인 수정 가능) */}
                {editableOptions.length > 0 && (
                  <div>
                    <p className="mb-3 text-sm font-medium text-gray-700">
                      기존 옵션 ({editableOptions.length}개)
                    </p>
                    <div className="grid gap-3">
                      {editableOptions.map((option, index) => (
                        <div
                          key={`option-${option.option_id || index}`}
                          className={`rounded-lg border p-4 ${
                            isOptionModified(option)
                              ? 'border-yellow-300 bg-yellow-50'
                              : 'border-gray-200'
                          }`}
                        >
                          <div className="mb-3 flex items-center justify-between">
                            <span className="text-sm font-medium text-gray-700">
                              옵션 #{option.option_id}
                              {isOptionModified(option) && (
                                <span className="ml-2 text-xs text-yellow-600">(수정됨)</span>
                              )}
                            </span>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleDeleteOption(option.option_id)}
                              className="border-red-200 text-red-600 hover:bg-red-50"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="mb-1 block text-xs font-medium text-gray-700">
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
                                    e.target.value
                                  )
                                }
                                className="block w-full rounded-md border-gray-300 text-sm shadow-sm focus:border-purple-500 focus:ring-purple-500"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-xs font-medium text-gray-700">
                                일 송출 횟수
                              </label>
                              <input
                                type="number"
                                min="1"
                                value={option.transmission_per_day}
                                onChange={(e) =>
                                  handleOptionChange(
                                    option.option_id,
                                    'transmission_per_day',
                                    e.target.value
                                  )
                                }
                                className="block w-full rounded-md border-gray-300 text-sm shadow-sm focus:border-purple-500 focus:ring-purple-500"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-xs font-medium text-gray-700">
                                가격 (원)
                              </label>
                              <input
                                type="number"
                                min="0"
                                value={option.price}
                                onChange={(e) =>
                                  handleOptionChange(option.option_id, 'price', e.target.value)
                                }
                                className="block w-full rounded-md border-gray-300 text-sm shadow-sm focus:border-purple-500 focus:ring-purple-500"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-xs font-medium text-gray-700">
                                설명
                              </label>
                              <input
                                type="text"
                                value={option.description || ''}
                                onChange={(e) =>
                                  handleOptionChange(option.option_id, 'description', e.target.value)
                                }
                                className="block w-full rounded-md border-gray-300 text-sm shadow-sm focus:border-purple-500 focus:ring-purple-500"
                                placeholder="옵션 설명 (선택사항)"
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
                  <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                    <p>
                      <strong>삭제 예정:</strong> {deletedOptionIds.length}개 옵션이 저장 시
                      삭제됩니다.
                    </p>
                  </div>
                )}

                {/* 수정된 옵션 안내 */}
                {editableOptions.some((opt) => isOptionModified(opt)) && (
                  <div className="rounded border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-700">
                    <p>
                      <strong>수정됨:</strong>{' '}
                      {editableOptions.filter((opt) => isOptionModified(opt)).length}개 옵션이
                      수정되었습니다.
                    </p>
                  </div>
                )}

                {/* 새 옵션 추가 버튼/폼 - 항상 렌더링 */}
                <div className="border-t border-gray-200 pt-4">
                  {!showNewOptionForm ? (
                    <Button
                      variant="outline"
                      type="button"
                      onClick={() => setShowNewOptionForm(true)}
                      className="w-full border-green-200 text-green-700 hover:bg-green-100"
                    >
                      + 새 옵션 추가
                    </Button>
                  ) : (
                    <div className="space-y-4 rounded-lg border border-green-200 bg-green-50 p-4">
                      <h4 className="font-medium text-green-800">새 옵션 추가</h4>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="mb-1 block text-xs font-medium text-gray-700">
                            송출 시간 (초)
                          </label>
                          <input
                            type="number"
                            min="1"
                            value={newOptionForm.transmission_second}
                            onChange={(e) =>
                              setNewOptionForm({
                                ...newOptionForm,
                                transmission_second: Number(e.target.value),
                              })
                            }
                            className="block w-full rounded-md border-gray-300 text-xs shadow-sm focus:border-purple-500 focus:ring-purple-500"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-medium text-gray-700">
                            일 송출 횟수
                          </label>
                          <input
                            type="number"
                            min="1"
                            value={newOptionForm.transmission_per_day}
                            onChange={(e) =>
                              setNewOptionForm({
                                ...newOptionForm,
                                transmission_per_day: Number(e.target.value),
                              })
                            }
                            className="block w-full rounded-md border-gray-300 text-xs shadow-sm focus:border-purple-500 focus:ring-purple-500"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-medium text-gray-700">
                            가격 (원)
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={newOptionForm.price}
                            onChange={(e) =>
                              setNewOptionForm({
                                ...newOptionForm,
                                price: Number(e.target.value),
                              })
                            }
                            className="block w-full rounded-md border-gray-300 text-xs shadow-sm focus:border-purple-500 focus:ring-purple-500"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-medium text-gray-700">
                            설명
                          </label>
                          <input
                            type="text"
                            value={newOptionForm.description}
                            onChange={(e) =>
                              setNewOptionForm({
                                ...newOptionForm,
                                description: e.target.value,
                              })
                            }
                            className="block w-full rounded-md border-gray-300 text-xs shadow-sm focus:border-purple-500 focus:ring-purple-500"
                            placeholder="옵션 설명 (선택사항)"
                          />
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            createOptionMutation.mutate({
                              mediaId: parseInt(mediaId),
                              data: {
                                transmission_second: newOptionForm.transmission_second,
                                transmission_per_day: newOptionForm.transmission_per_day,
                                price: newOptionForm.price,
                                description: newOptionForm.description || undefined,
                              },
                            })
                          }}
                          disabled={createOptionMutation.isPending}
                        >
                          {createOptionMutation.isPending ? '생성 중...' : '옵션 생성'}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setShowNewOptionForm(false)}
                        >
                          취소
                        </Button>
                      </div>
                    </div>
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
              엘리베이터 수정
            </Button>
          )}
        </div>
      </form>
    </div>
  )
}
