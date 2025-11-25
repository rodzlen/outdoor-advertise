'use client'

import React, { useState } from 'react'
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
  SelectField,
  FileUploadField,
  FormSection,
  FormGroup,
} from '../../_components/form-fields'
import { LoadingButton } from '../../_components/loading'
import { useNotification } from '../../_components/notification'
import { ArrowLeft, Save } from 'lucide-react'
import { useV1AdminsBillboardsCreateMutation } from '@/generated/swagger/AdminsBillboard/AdminsBillboard.query'
import { useV1AdminsBusSinglesCreateMutation } from '@/generated/swagger/AdminsBusSingle/AdminsBusSingle.query'
import { useV1AdminsElevatorsCreateMutation } from '@/generated/swagger/AdminsElevator/AdminsElevator.query'
import { QUERY_KEY_ADMINS_MEDIA_API } from '@/generated/swagger/AdminsMedia/AdminsMedia.query'
import { AddressInput } from '@/components/AddressInput'

const mediaSchema = z
  .object({
    name: z.string().min(1, '매체명을 입력해주세요'),
    title: z.string().min(1, 'SEO 타이틀을 입력해주세요'),
    category: z.enum(['billboard', 'busStop', 'apartment']),

    // 공통 필드
    type: z.string().optional(),
    orientation: z.string().optional(),
    placement: z.string().optional(),

    // 버스 전용 필드
    shelter_type: z.enum(['스마트쉘터', '디지털쉘터']).optional(),
    address_description: z.string().optional(),
    device: z.number().min(1, '기기 수를 입력해주세요').optional(),
    surface: z.number().min(1, '면 수를 입력해주세요').optional(),
    total_structure_count: z.number().min(1, '총 구조물 수를 입력해주세요').optional(),

    // 운영 시간
    start_at: z.string().optional(),
    end_at: z.string().optional(),

    // 전광판 전용 사양 필드
    pixel_weight: z.number().min(1, '픽셀 가로를 입력해주세요').optional(),
    pixel_height: z.number().min(1, '픽셀 세로를 입력해주세요').optional(),
    device_amount: z.number().min(1, '기기 수를 입력해주세요').optional(),
    surface_amount: z.number().min(1, '면 수를 입력해주세요').optional(),

    location: z.object({
      address: z.string().min(1, '주소를 입력해주세요'),
      district: z.string().optional(),
      city: z.string().optional(),
      lat: z.number().optional(),
      lng: z.number().optional(),
    }),

    // 법정동코드 배열 (필수)
    locations: z
      .array(
        z.object({
          location_code: z.string().min(1, '위치 코드가 필요합니다'),
        })
      )
      .min(1, '최소 1개의 위치 정보가 필요합니다'),

    // 좌표 배열 (선택)
    coordinates: z
      .array(
        z.object({
          lat: z.string(),
          lon: z.string(),
          address: z.string().optional(),
        })
      )
      .optional(),

    // 일반 매체 옵션 배열 (전광판/아파트용)
    options: z
      .array(
        z.object({
          transmission_second: z.number().min(0, '송출 시간을 입력해주세요'),
          transmission_per_day: z.number().min(0, '하루 송출 횟수를 입력해주세요'),
          price: z.number().min(0, '가격을 입력해주세요'),
          description: z.string().optional(),
        })
      )
      .optional(),

    // 새로운 버스 스키마 필드들
    bus_codes: z
      .array(
        z.object({
          bus_stop_code: z.number().min(1, '정류장 코드가 필요합니다'),
        })
      )
      .optional(),

    // 버스 옵션 배열 (새로운 스키마)
    bus_options: z
      .array(
        z.object({
          transmission_second: z.number().min(0, '송출 시간을 입력해주세요'),
          transmission_per_day: z.number().min(0, '하루 송출 횟수를 입력해주세요'),
          price: z.number().min(0, '가격을 입력해주세요'),
          description: z.string().optional(),
          bus_stop_code: z.number().optional(), // 디지털쉘터용
        })
      )
      .optional(),

    priceUnit: z.enum(['week', 'month']),
    periodValue: z.number().min(1, '최소 계약기간을 입력해주세요'),
    specifications: z.object({
      width: z.number().optional(),
      height: z.number().optional(),
      resolution: z.string().optional(),
    }),
    exposureInfo: z.string().optional(),
    description: z.string().optional(),
    detailInfo: z.string().optional(),
    tags: z.array(z.string()).optional(),
  })
  .refine(
    (data) => {
      // 버스 카테고리일 때 shelter_type 필수
      if (data.category === 'busStop' && !data.shelter_type) {
        return false
      }
      return true
    },
    {
      message: '버스정류장은 쉘터 타입이 필요합니다',
      path: ['shelter_type'],
    }
  )
  .refine(
    (data) => {
      // 버스 카테고리일 때 orientation, placement 20자 제한
      if (data.category === 'busStop') {
        if (data.orientation && data.orientation.length > 20) {
          return false
        }
        if (data.placement && data.placement.length > 20) {
          return false
        }
      }
      return true
    },
    {
      message: '버스정류장의 방향과 설치위치는 20자 이내여야 합니다',
      path: ['orientation'],
    }
  )

type MediaFormData = z.infer<typeof mediaSchema>

export default function MediaCreatePage() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { addNotification } = useNotification()
  const [imageFiles, setImageFiles] = useState<File[]>([])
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

  // 새로운 버스 스키마를 위한 상태
  const [busStopCodes, setBusStopCodes] = useState<number[]>([])
  const [busOptions, setBusOptions] = useState<Array<{
    transmission_second: number
    transmission_per_day: number
    price: number
    description?: string
    bus_stop_code?: number // 디지털쉘터용
  }>>([])
  
  // 정류장별 옵션 매핑 (UI용)
  const [busStopOptionsMapping, setBusStopOptionsMapping] = useState<{
    [addressId: string]: Array<{
      transmission_second: number
      transmission_per_day: number
      price: number
      description?: string
    }>
  }>({})

  // 각 매체별 생성 mutation
  const billboardCreateMutation = useV1AdminsBillboardsCreateMutation({
    options: {
      onSuccess: () => {
        addNotification({
          type: 'success',
          title: '전광판이 등록되었습니다.',
          message: '새로운 전광판이 성공적으로 등록되었습니다.',
        })
        // 강력한 캐시 무효화 - 모든 관련 쿼리 제거 후 재페치
        queryClient.removeQueries({ 
          predicate: (query) => query.queryKey[0] === 'V_1_ADMINS_MEDIAS_LIST' 
        })
        queryClient.refetchQueries({ 
          predicate: (query) => query.queryKey[0] === 'V_1_ADMINS_MEDIAS_LIST' 
        })
        // 캐시 무효화 완료 후 페이지 이동
        setTimeout(() => router.push('/admin/media'), 200)
      },
      onError: (error) => {
        addNotification({
          type: 'error',
          title: '등록 실패',
          message: '전광판 등록에 실패했습니다.',
        })
      },
    },
  })

  const busCreateMutation = useV1AdminsBusSinglesCreateMutation({
    options: {
      onSuccess: () => {
        addNotification({
          type: 'success',
          title: '버스정류장이 등록되었습니다.',
          message: '새로운 버스정류장이 성공적으로 등록되었습니다.',
        })
        // 강력한 캐시 무효화 - 모든 관련 쿼리 제거 후 재페치
        queryClient.removeQueries({ 
          predicate: (query) => query.queryKey[0] === 'V_1_ADMINS_MEDIAS_LIST' 
        })
        queryClient.refetchQueries({ 
          predicate: (query) => query.queryKey[0] === 'V_1_ADMINS_MEDIAS_LIST' 
        })
        // 캐시 무효화 완료 후 페이지 이동
        setTimeout(() => router.push('/admin/media'), 200)
      },
      onError: (error) => {
        addNotification({
          type: 'error',
          title: '등록 실패',
          message: '버스정류장 등록에 실패했습니다.',
        })
      },
    },
  })

  const elevatorCreateMutation = useV1AdminsElevatorsCreateMutation({
    options: {
      onSuccess: () => {
        addNotification({
          type: 'success',
          title: '엘리베이터가 등록되었습니다.',
          message: '새로운 엘리베이터가 성공적으로 등록되었습니다.',
        })
        // 강력한 캐시 무효화 - 모든 관련 쿼리 제거 후 재페치
        queryClient.removeQueries({ 
          predicate: (query) => query.queryKey[0] === 'V_1_ADMINS_MEDIAS_LIST' 
        })
        queryClient.refetchQueries({ 
          predicate: (query) => query.queryKey[0] === 'V_1_ADMINS_MEDIAS_LIST' 
        })
        // 캐시 무효화 완료 후 페이지 이동
        setTimeout(() => router.push('/admin/media'), 200)
      },
      onError: (error) => {
        addNotification({
          type: 'error',
          title: '등록 실패',
          message: '엘리베이터 등록에 실패했습니다.',
        })
      },
    },
  })

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    watch,
  } = useForm<MediaFormData>({
    resolver: zodResolver(mediaSchema),
    defaultValues: {
      category: 'billboard',
      priceUnit: 'month',
      periodValue: 1,
      title: '',
      location: {},
      locations: [],
      coordinates: [],
      options: [
        {
          transmission_second: 1,
          transmission_per_day: 1,
          price: 0,
          description: '',
        },
      ],
      bus_codes: [],
      bus_options: [],
      specifications: {},
    },
  })

  // 폼 검증 에러를 실시간으로 모니터링
  React.useEffect(() => {
    if (Object.keys(errors).length > 0) {
      console.log('🔴 폼 검증 에러 발생:', errors)
    }
  }, [errors])

  const onSubmit = async (data: MediaFormData) => {
    try {
      // 🔍 폼 검증 전 데이터 확인
      console.log('=== 폼 제출 데이터 검증 시작 ===')
      console.log('1. 전체 폼 데이터:', data)
      console.log('2. 선택된 매체 카테고리:', data.category)
      console.log('3. 입력된 주소 정보:', addresses)
      console.log('4. 버스 정류장 옵션 매핑:', busStopOptionsMapping)
      console.log('4-1. 버스 코드 리스트:', busStopCodes)
      console.log('4-2. 버스 옵션 리스트:', busOptions)
      console.log('5. 폼 에러 상태:', errors)
      console.log('================================')

      // 버스가 아닐 때만 위치 정보 확인
      if (data.category !== 'busStop' && (!data.locations || data.locations.length === 0)) {
        console.log('❌ 검증 실패: 버스가 아닌 매체인데 위치 정보가 없음')
        addNotification({
          type: 'error',
          title: '위치 정보 필요',
          message: '최소 1개의 위치 정보가 필요합니다.',
        })
        return
      }
      
      // 버스일 때 정류장 선택 확인
      if (data.category === 'busStop' && addresses.length === 0) {
        console.log('❌ 검증 실패: 버스 매체인데 정류장이 선택되지 않음')
        addNotification({
          type: 'error',
          title: '정류장 필요',
          message: '최소 1개의 버스 정류장을 선택해주세요.',
        })
        return
      }

      console.log('✅ 기본 검증 통과')

      // FormData 생성 (수정 폼 구조 참고)
      const formData = new FormData()

      // 기본 정보 (필수 필드들)
      formData.append('name', data.name)
      formData.append('title', data.title)
      formData.append('description', data.description || '')

      // 전광판 특화 필드들
      formData.append('type', data.type || '')
      formData.append('orientation', data.orientation || '')
      formData.append('placement', data.placement || '')

      // 운영 시간 (필수) - 사용자 입력값 또는 기본값
      formData.append('start_at', data.start_at || '06:00:00')
      formData.append('end_at', data.end_at || '22:00:00')

      // 기간 정보 (필수)
      formData.append('period_value', data.periodValue?.toString() || '1')
      const periodTypeMap = {
        week: '주',
        month: '개월',
      }
      formData.append('period_type', periodTypeMap[data.priceUnit] || '개월')

      // 노출 설정
      formData.append('is_visible', 'true')

      // 사양 정보 (필수)
      formData.append('width', data.specifications.width?.toString() || '0')
      formData.append('height', data.specifications.height?.toString() || '0')
      formData.append('device_amount', data.device_amount?.toString() || '1')
      formData.append('surface_amount', data.surface_amount?.toString() || '1')
      formData.append('pixel_weight', data.pixel_weight?.toString() || '1920')
      formData.append('pixel_height', data.pixel_height?.toString() || '1080')

      // 이미지 파일 추가
      imageFiles.forEach((file) => {
        formData.append('images', file)
      })

      // === 배열 필드들 (생성 전용) - JSON 문자열로 전송 ===

      // 위치 정보 (JSON으로 전송)
      formData.append('locations', JSON.stringify(data.locations))

      // 좌표 정보 (JSON으로 전송)
      if (data.coordinates && data.coordinates.length > 0) {
        formData.append('coordinates', JSON.stringify(data.coordinates))
      }

      // 옵션 정보 (JSON으로 전송)
      if (data.options && data.options.length > 0) {
        formData.append('options', JSON.stringify(data.options))
      }

      // 카테고리별로 다른 API 호출
      switch (data.category) {
        case 'billboard':
          // 전광판은 이미 위에서 모든 필드를 설정했으므로 바로 API 호출

          billboardCreateMutation.mutate({ data: formData as any })
          break

        case 'busStop':
          // 버스 필수 필드 추가
          formData.append('type', data.type || '디지털')
          formData.append('orientation', data.orientation || '세로형')
          formData.append('placement', data.placement || '실외')
          formData.append('shelter_type', data.shelter_type || '')
          formData.append('device', data.device?.toString() || '1')
          formData.append('surface', data.surface?.toString() || '1')
          formData.append('total_structure_count', data.total_structure_count?.toString() || '1')
          formData.append('spec', data.specifications.resolution || '')
          formData.append('resolution', data.specifications.resolution || '')
          
          // 선택 필드 추가
          if (data.address_description) {
            formData.append('address_description', data.address_description)
          }
          formData.append('image_alt', `${data.name} 이미지`)
          
          // 버스 전용: width/height 제거 (전광판과 다름)
          formData.delete('width')
          formData.delete('height')
          formData.delete('device_amount')
          formData.delete('surface_amount')
          formData.delete('pixel_weight')
          formData.delete('pixel_height')
          formData.delete('locations')
          formData.delete('coordinates')
          formData.delete('options')
          
          // 새로운 버스 스키마: bus_codes와 options 분리
          
          // 1. bus_codes 배열 생성
          const busCodesArray = addresses.map(addr => ({
            bus_stop_code: parseInt(addr.legalCode)
          }))
          
          if (busCodesArray.length > 0) {
            formData.append('bus_codes', JSON.stringify(busCodesArray))
          }
          
          // 2. 옵션 배열 생성 (shelter_type에 따라 다름)
          const busOptionsArray: any[] = []
          
          if (data.shelter_type === '디지털쉘터') {
            // 디지털쉘터: 정류장별 개별 옵션
            addresses.forEach(addr => {
              const addressOptions = busStopOptionsMapping[addr.id] || []
              addressOptions.forEach(option => {
                busOptionsArray.push({
                  transmission_second: option.transmission_second,
                  transmission_per_day: option.transmission_per_day,
                  price: option.price,
                  description: option.description || null,
                  bus_stop_code: parseInt(addr.legalCode) // 디지털쉘터는 정류장 코드 포함
                })
              })
            })
          } else {
            // 스마트쉘터: 공통 옵션 (정류장 코드 없이)
            const firstAddressOptions = addresses.length > 0 ? busStopOptionsMapping[addresses[0].id] || [] : []
            firstAddressOptions.forEach(option => {
              busOptionsArray.push({
                transmission_second: option.transmission_second,
                transmission_per_day: option.transmission_per_day,
                price: option.price,
                description: option.description || null
                // bus_stop_code 없음 (스마트쉘터는 공통 옵션)
              })
            })
          }
          
          if (busOptionsArray.length > 0) {
            formData.append('options', JSON.stringify(busOptionsArray))
          }

          busCreateMutation.mutate({ data: formData as any })
          break

        case 'apartment':
          // 엘리베이터 전용 필드 추가
          formData.append('complex_name', data.location.district || '')
          formData.append('brand', '')
          formData.append('building_type', '아파트')
          formData.append('occupancy_year', new Date().getFullYear().toString())
          formData.append('households', '100')
          formData.append('ev_internal_monitor', '1')
          formData.append('waiting_area_monitor', '0')
          formData.append('total_structure', '1')
          formData.append('unit_price', '50000')
          formData.append('spec', data.specifications.width?.toString() || '55')
          formData.append('resolution_width', data.specifications.width?.toString() || '1920')
          formData.append('resolution_height', data.specifications.height?.toString() || '1080')

          elevatorCreateMutation.mutate({ data: formData as any })
          break

        default:
          throw new Error('지원하지 않는 매체 카테고리입니다.')
      }
    } catch (error) {
      addNotification({
        type: 'error',
        title: '등록 실패',
        message: error instanceof Error ? error.message : '매체 등록에 실패했습니다.',
      })
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6">
        <Button variant="ghost" onClick={() => router.back()} className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          뒤로 가기
        </Button>
        <h1 className="text-2xl font-bold">매체 등록</h1>
        <p className="mt-1 text-gray-500">새로운 매체를 등록하고 관리할 수 있습니다.</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Card className="p-6">
          <FormSection title="기본 정보" description="매체의 기본 정보를 입력해주세요.">
            <FormGroup>
              <TextField
                label="매체명"
                name="name"
                required
                placeholder="매체 이름을 입력하세요"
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

              <SelectField
                label="카테고리"
                name="category"
                required
                options={[
                  { value: 'billboard', label: '전광판' },
                  { value: 'busStop', label: '버스정류장' },
                  { value: 'apartment', label: '아파트' },
                ]}
                value={watch('category')}
                onChange={(value) =>
                  setValue('category', value as 'billboard' | 'busStop' | 'apartment')
                }
                error={errors.category?.message}
              />
            </FormGroup>
          </FormSection>
        </Card>

        {/* 전광판/아파트 공통 필드 */}
        {watch('category') && watch('category') as string !== 'busStop' && (
          <Card className="p-6">
            <FormSection
              title={`${watch('category') === 'billboard' ? '전광판' : '아파트'} 전용 정보`}
              description="선택한 매체의 특화된 정보를 입력해주세요."
            >
              <FormGroup>
                <TextField
                  label="타입"
                  name="type"
                  placeholder={
                    watch('category') === 'billboard' ? '예: 디지털' : '예: 디지털, 대기실 전용'
                  }
                  value={watch('type')}
                  onChange={(value) => setValue('type', value)}
                  error={errors.type?.message}
                />

                {/* 공통 필드: 방향 */}
                <TextField
                  label="방향"
                  name="orientation"
                  placeholder="예: 가로형, 세로형 등"
                  value={watch('orientation')}
                  onChange={(value) => setValue('orientation', value)}
                  error={errors.orientation?.message}
                />

                {/* 공통 필드: 설치위치 */}
                <TextField
                  label="설치위치"
                  name="placement"
                  placeholder={
                    watch('category') === 'billboard'
                      ? '예: 실외'
                      : watch('category') as string === 'busStop'
                        ? '예: 실내, 실외 등'
                        : '예: 엘리베이터 내부, 대기실'
                  }
                  value={watch('placement')}
                  onChange={(value) => setValue('placement', value)}
                  error={errors.placement?.message}
                  hint={
                    watch('category') as string === 'busStop'
                      ? '버스정류장은 20자 이내로 입력해주세요'
                      : undefined
                  }
                />
              </FormGroup>
            </FormSection>
          </Card>
        )}

        {/* 전광판 전용 사양 정보 */}
        {watch('category') === 'billboard' && (
          <Card className="p-6">
            <FormSection
              title="전광판 상세 사양"
              description="전광판의 기기 및 픽셀 정보를 입력해주세요."
            >
              <FormGroup>
                <div className="grid grid-cols-2 gap-4">
                  <TextField
                    label="픽셀 가로"
                    name="pixel_weight"
                    type="number"
                    placeholder="예: 1920"
                    value={watch('pixel_weight')?.toString() || ''}
                    onChange={(value) => setValue('pixel_weight', Number(value))}
                    error={errors.pixel_weight?.message}
                    hint="픽셀 단위"
                  />

                  <TextField
                    label="픽셀 세로"
                    name="pixel_height"
                    type="number"
                    placeholder="예: 1080"
                    value={watch('pixel_height')?.toString() || ''}
                    onChange={(value) => setValue('pixel_height', Number(value))}
                    error={errors.pixel_height?.message}
                    hint="픽셀 단위"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <TextField
                    label="기기 수"
                    name="device_amount"
                    type="number"
                    placeholder="예: 1"
                    value={watch('device_amount')?.toString() || ''}
                    onChange={(value) => setValue('device_amount', Number(value))}
                    error={errors.device_amount?.message}
                    hint="설치된 기기의 개수"
                  />

                  <TextField
                    label="면 수"
                    name="surface_amount"
                    type="number"
                    placeholder="예: 2"
                    value={watch('surface_amount')?.toString() || ''}
                    onChange={(value) => setValue('surface_amount', Number(value))}
                    error={errors.surface_amount?.message}
                    hint="전광판 면의 개수"
                  />
                </div>
              </FormGroup>
            </FormSection>
          </Card>
        )}

        <Card className="p-6">
          <FormSection title="운영 시간" description="매체의 운영 시간을 설정해주세요.">
            <FormGroup>
              <div className="grid grid-cols-2 gap-4">
                <TextField
                  label="운영 시작 시간"
                  name="start_at"
                  placeholder="예: 06:00:00"
                  value={watch('start_at') || ''}
                  onChange={(value) => setValue('start_at', value)}
                  hint="HH:MM:SS 형식으로 입력하세요"
                />

                <TextField
                  label="운영 종료 시간"
                  name="end_at"
                  placeholder="예: 22:00:00"
                  value={watch('end_at') || ''}
                  onChange={(value) => setValue('end_at', value)}
                  hint="HH:MM:SS 형식으로 입력하세요"
                />
              </div>
            </FormGroup>
          </FormSection>
        </Card>

        {watch('category') as string === 'busStop' && (
          <Card className="p-6">
            <FormSection title="버스정류장 전용 정보" description="버스정류장 매체의 추가 정보를 입력해주세요.">
              <FormGroup>
                <SelectField
                  label="쉘터 타입"
                  name="shelter_type"
                  value={watch('shelter_type')}
                  onChange={(value) => setValue('shelter_type', value as any)}
                  options={[
                    { value: '스마트쉘터', label: '스마트쉘터' },
                    { value: '디지털쉘터', label: '디지털쉘터' },
                  ]}
                  placeholder="쉘터 타입을 선택하세요"
                  error={errors.shelter_type?.message}
                  required
                />
                
                <TextField
                  label="타입"
                  name="type"
                  required
                  placeholder="예: 디지털"
                  value={watch('type')}
                  onChange={(value) => setValue('type', value)}
                  error={errors.type?.message}
                />
                
                <TextField
                  label="방향"
                  name="orientation"
                  required
                  placeholder="예: 세로형"
                  value={watch('orientation')}
                  onChange={(value) => setValue('orientation', value)}
                  error={errors.orientation?.message}
                />
                
                <TextField
                  label="설치위치"
                  name="placement"
                  required
                  placeholder="예: 실외"
                  value={watch('placement')}
                  onChange={(value) => setValue('placement', value)}
                  error={errors.placement?.message}
                />
                
                <TextField
                  label="주소 설명"
                  name="address_description"
                  placeholder="예: 강남역 1번 출구 앞"
                  value={watch('address_description')}
                  onChange={(value) => setValue('address_description', value)}
                  error={errors.address_description?.message}
                />
                
                <div className="grid grid-cols-3 gap-4">
                  <TextField
                    label="기기 수"
                    name="device"
                    type="number"
                    required
                    placeholder="예: 1"
                    value={watch('device')?.toString() || '1'}
                    onChange={(value) => setValue('device', Number(value))}
                    error={errors.device?.message}
                  />
                  
                  <TextField
                    label="면 수"
                    name="surface"
                    type="number"
                    required
                    placeholder="예: 1"
                    value={watch('surface')?.toString() || '1'}
                    onChange={(value) => setValue('surface', Number(value))}
                    error={errors.surface?.message}
                  />
                  
                  <TextField
                    label="총 구조물 수"
                    name="total_structure_count"
                    type="number"
                    required
                    placeholder="예: 1"
                    value={watch('total_structure_count')?.toString() || '1'}
                    onChange={(value) => setValue('total_structure_count', Number(value))}
                    error={errors.total_structure_count?.message}
                  />
                </div>
              </FormGroup>
            </FormSection>
          </Card>
        )}

        <Card className="p-6">
          <FormSection title="위치 정보" description="매체가 설치된 위치 정보를 입력해주세요.">
            <FormGroup>
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {watch('category') as string === 'busStop' ? '버스 정류장' : '매체 설치 주소'} <span className="text-red-500">*</span>
                </label>
                <AddressInput
                  mode={watch('category') as string === 'busStop' ? 'busStop' : 'address'}
                  value={addresses}
                  onChange={(newAddresses) => {
                    // 버스 정류장의 경우 중복 제거
                    const uniqueAddresses = watch('category') as string === 'busStop' 
                      ? newAddresses.filter((addr, index, arr) => 
                          arr.findIndex(a => a.legalCode === addr.legalCode) === index
                        )
                      : newAddresses

                    setAddresses(uniqueAddresses)

                    // 버스 정류장인 경우 상태 관리
                    if (watch('category') as string === 'busStop') {
                      // 새로운 버스 코드 리스트 생성
                      const newBusStopCodes = uniqueAddresses.map(addr => parseInt(addr.legalCode))
                      setBusStopCodes(newBusStopCodes)
                      
                      // 새로운 bus_codes 폴드 업데이트
                      const newBusCodesArray = uniqueAddresses.map(addr => ({
                        bus_stop_code: parseInt(addr.legalCode)
                      }))
                      setValue('bus_codes', newBusCodesArray)
                      
                      // UI용 옵션 매핑 관리
                      const newBusStopOptionsMapping = { ...busStopOptionsMapping }
                      
                      // 새로 추가된 정류장에 기본 옵션 추가
                      uniqueAddresses.forEach(addr => {
                        if (!newBusStopOptionsMapping[addr.id]) {
                          newBusStopOptionsMapping[addr.id] = [{
                            transmission_second: 10,
                            transmission_per_day: 100,
                            price: 0,
                            description: ''
                          }]
                        }
                      })
                      
                      // 제거된 정류장의 옵션 삭제
                      Object.keys(newBusStopOptionsMapping).forEach(addressId => {
                        if (!uniqueAddresses.find(addr => addr.id === addressId)) {
                          delete newBusStopOptionsMapping[addressId]
                        }
                      })
                      
                      setBusStopOptionsMapping(newBusStopOptionsMapping)
                    }

                    // 첫 번째 주소로 기본 폼 필드 업데이트
                    if (uniqueAddresses.length > 0) {
                      const firstAddress = uniqueAddresses[0]
                      setValue('location.address', firstAddress.address)
                      setValue('location.district', firstAddress.region.sigungu)
                      setValue('location.city', firstAddress.region.sido)
                      setValue('location.lat', Number(firstAddress.lat))
                      setValue('location.lng', Number(firstAddress.lon))
                    } else {
                      setValue('location.address', '')
                      setValue('location.district', '')
                      setValue('location.city', '')
                      setValue('location.lat', undefined)
                      setValue('location.lng', undefined)
                    }

                    // locations 배열 업데이트 (법정동코드)
                    const newLocations = newAddresses.map((addr) => ({
                      location_code: addr.legalCode,
                    }))
                    setValue('locations', newLocations)

                    // coordinates 배열 업데이트
                    const newCoordinates = newAddresses.map((addr) => ({
                      lat: addr.lat,
                      lon: addr.lon,
                      address: addr.address,
                    }))
                    setValue('coordinates', newCoordinates)
                  }}
                  maxAddresses={5}
                  error={errors.locations?.message}
                />
              </div>

              <div className="mt-4 rounded-md bg-gray-50 p-4">
                <p className="text-sm text-gray-600">
                  <strong>대표 주소 정보</strong> (첫 번째 입력 주소 기준)
                </p>
                <div className="mt-2 grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-gray-500">전체 주소</p>
                    <p className="text-sm font-medium">{watch('location.address') || '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">시/도</p>
                    <p className="text-sm font-medium">{watch('location.city') || '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">구/군</p>
                    <p className="text-sm font-medium">{watch('location.district') || '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">좌표</p>
                    <p className="text-sm font-medium">
                      {watch('location.lat') && watch('location.lng')
                        ? `${watch('location.lat')}, ${watch('location.lng')}`
                        : '-'}
                    </p>
                  </div>
                </div>
              </div>
            </FormGroup>
          </FormSection>
        </Card>

        {/* 기간 및 가격 설정 - 모든 매체 타입 공통 */}
        <Card className="p-6">
          <FormSection
            title="기간 및 가격 설정"
            description="매체의 계약 기간과 가격 단위를 설정해주세요."
          >
            <FormGroup>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <SelectField
                  label="가격 단위"
                  name="priceUnit"
                  required
                  options={[
                    { value: 'week', label: '주' },
                    { value: 'month', label: '개월' },
                  ]}
                  value={watch('priceUnit')}
                  onChange={(value) => setValue('priceUnit', value as 'week' | 'month')}
                  error={errors.priceUnit?.message}
                />
                
                <TextField
                  label="최소 계약기간"
                  name="periodValue"
                  type="number"
                  required
                  placeholder="1"
                  value={watch('periodValue')?.toString() || ''}
                  onChange={(value) => setValue('periodValue', Number(value))}
                  error={errors.periodValue?.message}
                  hint={`${watch('priceUnit') === 'week' ? '주' : '개월'} 단위`}
                />
              </div>
            </FormGroup>
          </FormSection>
        </Card>

        {watch('category') as string !== 'busStop' && (
          <Card className="p-6">
            <FormSection
              title="옵션 정보"
              description="매체의 송출 및 가격 정보를 설정해주세요. 여러 옵션을 추가할 수 있습니다."
            >
              <FormGroup>
                {/* 옵션 목록 */}
                {(watch('options') || []).map((option, index) => (
                <div key={index} className="mb-4 rounded-lg border border-gray-200 p-4">
                  <div className="mb-4 flex items-center justify-between">
                    <h4 className="font-medium text-gray-900">옵션 {index + 1}</h4>
                    {index > 0 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const currentOptions = watch('options') || []
                          const updatedOptions = currentOptions.filter((_, i) => i !== index)
                          setValue('options', updatedOptions)
                        }}
                        className="border-red-300 text-red-600 hover:bg-red-50"
                      >
                        삭제
                      </Button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <TextField
                      label="송출 시간 (초)"
                      name={`transmission_second_${index}`}
                      type="number"
                      required
                      placeholder="예: 20"
                      value={option?.transmission_second?.toString() || ''}
                      onChange={(value) => {
                        const currentOptions = watch('options') || []
                        const updatedOptions = [...currentOptions]
                        if (!updatedOptions[index]) {
                          updatedOptions[index] = {
                            transmission_second: 0,
                            transmission_per_day: 0,
                            price: 0,
                          }
                        }
                        updatedOptions[index].transmission_second = Number(value)
                        setValue('options', updatedOptions)
                      }}
                      error={errors.options?.[index]?.transmission_second?.message}
                    />

                    <TextField
                      label="하루 송출 횟수"
                      name={`transmission_per_day_${index}`}
                      type="number"
                      required
                      placeholder="예: 100"
                      value={option?.transmission_per_day?.toString() || ''}
                      onChange={(value) => {
                        const currentOptions = watch('options') || []
                        const updatedOptions = [...currentOptions]
                        if (!updatedOptions[index]) {
                          updatedOptions[index] = {
                            transmission_second: 0,
                            transmission_per_day: 0,
                            price: 0,
                          }
                        }
                        updatedOptions[index].transmission_per_day = Number(value)
                        setValue('options', updatedOptions)
                      }}
                      error={errors.options?.[index]?.transmission_per_day?.message}
                    />
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-4">
                    <TextField
                      label="옵션 가격"
                      name={`option_price_${index}`}
                      type="number"
                      required
                      placeholder="0"
                      value={option?.price?.toString() || ''}
                      onChange={(value) => {
                        const currentOptions = watch('options') || []
                        const updatedOptions = [...currentOptions]
                        if (!updatedOptions[index]) {
                          updatedOptions[index] = {
                            transmission_second: 0,
                            transmission_per_day: 0,
                            price: 0,
                          }
                        }
                        updatedOptions[index].price = Number(value)
                        setValue('options', updatedOptions)
                      }}
                      error={errors.options?.[index]?.price?.message}
                    />

                  </div>

                  <div className="mt-4">
                    <TextField
                      label="옵션 설명"
                      name={`option_description_${index}`}
                      placeholder="예: 프라임 타임 옵션"
                      value={option?.description || ''}
                      onChange={(value) => {
                        const currentOptions = watch('options') || []
                        const updatedOptions = [...currentOptions]
                        if (!updatedOptions[index]) {
                          updatedOptions[index] = {
                            transmission_second: 0,
                            transmission_per_day: 0,
                            price: 0,
                          }
                        }
                        updatedOptions[index].description = value
                        setValue('options', updatedOptions)
                      }}
                      hint="옵션에 대한 추가 설명"
                    />
                  </div>
                </div>
              ))}

              {/* 옵션 추가 버튼 */}
              <div className="flex justify-center">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const currentOptions = watch('options') || []
                    const newOption = {
                      transmission_second: 1,
                      transmission_per_day: 1,
                      price: 0,
                      description: '',
                    }
                    setValue('options', [...currentOptions, newOption])
                  }}
                  className="border-2 border-dashed border-gray-300 text-gray-600 hover:border-gray-400 hover:text-gray-700"
                >
                  + 옵션 추가
                </Button>
              </div>
            </FormGroup>
          </FormSection>
        </Card>
        )}

        {watch('category') as string === 'busStop' && addresses.length > 0 && (
          <Card className="p-6">
            <FormSection
              title="버스 정류장별 옵션"
              description={
                watch('shelter_type') === '디지털쉘터' 
                  ? "디지털쉘터: 각 정류장별로 서로 다른 옵션을 설정할 수 있습니다."
                  : watch('shelter_type') === '스마트쉘터'
                  ? "스마트쉘터: 모든 정류장이 동일한 옵션을 공유합니다. (첫 번째 정류장에만 옵션 설정)"
                  : "각 정류장별로 송출 및 가격 옵션을 설정해주세요."
              }
            >
              <FormGroup>
                {/* 쉘터 타입별 안내 */}
                <div className="mb-6 p-4 rounded-lg border" style={{
                  backgroundColor: watch('shelter_type') === '디지털쉘터' ? '#f0f9ff' : watch('shelter_type') === '스마트쉘터' ? '#f0fdf4' : '#f3f4f6',
                  borderColor: watch('shelter_type') === '디지털쉘터' ? '#0284c7' : watch('shelter_type') === '스마트쉘터' ? '#059669' : '#9ca3af'
                }}>
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-3 h-3 rounded-full" style={{
                      backgroundColor: watch('shelter_type') === '디지털쉘터' ? '#0284c7' : watch('shelter_type') === '스마트쉘터' ? '#059669' : '#9ca3af'
                    }}></div>
                    <span className="font-medium">
                      {watch('shelter_type') ? `${watch('shelter_type')} 모드` : '쉘터 타입 미선택'}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">
                    {watch('shelter_type') === '디지털쉘터' 
                      ? '각 정류장마다 개별 옵션 설정이 가능하며, API에서 옵션에 bus_stop_code가 포함됩니다.'
                      : watch('shelter_type') === '스마트쉘터'
                      ? '모든 정류장이 동일한 옵션을 공유하며, API에서 옵션에 bus_stop_code가 없습니다.'
                      : '쉘터 타입을 먼저 선택해주세요.'
                    }
                  </p>
                </div>
                
                {watch('shelter_type') === '스마트쉘터' && (
                  <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-md">
                    <p className="text-sm text-amber-700">
                      <strong>스마트쉘터</strong>: 첫 번째 정류장의 옵션이 모든 정류장에 자동으로 적용됩니다.
                    </p>
                  </div>
                )}
                {addresses.map((address, addressIndex) => {
                  // 스마트쉘터는 첫 번째 정류장만 옵션 설정
                  const isSmartShelter = watch('shelter_type') === '스마트쉘터'
                  const shouldShowOptions = !isSmartShelter || addressIndex === 0
                  
                  return (
                  <div key={`${address.id}-${addressIndex}`} className={`mb-6 border rounded-lg p-4 ${
                    shouldShowOptions ? 'bg-gray-50' : 'bg-gray-100 opacity-75'
                  }`}>
                    <div className="mb-4 flex items-center justify-between">
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900">
                          {address.address}
                          {isSmartShelter && addressIndex === 0 && (
                            <span className="ml-2 px-2 py-1 text-xs bg-green-100 text-green-700 rounded">
                              공통 옵션 설정
                            </span>
                          )}
                          {isSmartShelter && addressIndex > 0 && (
                            <span className="ml-2 px-2 py-1 text-xs bg-gray-100 text-gray-600 rounded">
                              첫 번째 옵션 적용
                            </span>
                          )}
                        </h4>
                      </div>
                      <span className="text-sm text-gray-500">
                        정류장 코드: {address.legalCode}
                      </span>
                    </div>
                    
                    {!shouldShowOptions && (
                      <div className="p-3 bg-gray-50 rounded-md border border-gray-200">
                        <p className="text-sm text-gray-600 text-center">
                          스마트쉘터 모드: 첫 번째 정류장의 옵션이 이 정류장에도 적용됩니다.
                        </p>
                      </div>
                    )}
                    
                    {/* 해당 정류장의 옵션 목록 (스마트쉘터는 첫 번째만) */}
                    {shouldShowOptions && busStopOptionsMapping[address.id]?.map((option, optionIndex) => (
                      <div key={optionIndex} className="mb-4 border border-gray-200 rounded-lg p-4 bg-white">
                        <div className="mb-3 flex items-center justify-between">
                          <h5 className="font-medium">옵션 {optionIndex + 1}</h5>
                          {busStopOptionsMapping[address.id].length > 1 && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                const newOptions = [...busStopOptionsMapping[address.id]]
                                newOptions.splice(optionIndex, 1)
                                setBusStopOptionsMapping({
                                  ...busStopOptionsMapping,
                                  [address.id]: newOptions
                                })
                              }}
                              className="text-red-600"
                            >
                              삭제
                            </Button>
                          )}
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4">
                          <TextField
                            label="송출 시간 (초)"
                            name={`busStop-${address.id}-option-${optionIndex}-transmission_second`}
                            type="number"
                            required
                            placeholder="예: 20"
                            value={option.transmission_second.toString()}
                            onChange={(value) => {
                              const newOptions = [...busStopOptionsMapping[address.id]]
                              newOptions[optionIndex].transmission_second = Number(value)
                              setBusStopOptionsMapping({
                                ...busStopOptionsMapping,
                                [address.id]: newOptions
                              })
                            }}
                          />
                          
                          <TextField
                            label="하루 송출 횟수"
                            name={`busStop-${address.id}-option-${optionIndex}-transmission_per_day`}
                            type="number"
                            required
                            placeholder="예: 100"
                            value={option.transmission_per_day.toString()}
                            onChange={(value) => {
                              const newOptions = [...busStopOptionsMapping[address.id]]
                              newOptions[optionIndex].transmission_per_day = Number(value)
                              setBusStopOptionsMapping({
                                ...busStopOptionsMapping,
                                [address.id]: newOptions
                              })
                            }}
                          />
                        </div>
                        
                        <div className="mt-4 grid grid-cols-2 gap-4">
                          <TextField
                            label="옵션 가격"
                            name={`busStop-${address.id}-option-${optionIndex}-price`}
                            type="number"
                            required
                            placeholder="0"
                            value={option.price.toString()}
                            onChange={(value) => {
                              const newOptions = [...busStopOptionsMapping[address.id]]
                              newOptions[optionIndex].price = Number(value)
                              setBusStopOptionsMapping({
                                ...busStopOptionsMapping,
                                [address.id]: newOptions
                              })
                            }}
                          />
                          
                          <TextField
                            label="옵션 설명"
                            name={`busStop-${address.id}-option-${optionIndex}-description`}
                            placeholder="예: 프라임 타임 옵션"
                            value={option.description || ''}
                            onChange={(value) => {
                              const newOptions = [...busStopOptionsMapping[address.id]]
                              newOptions[optionIndex].description = value
                              setBusStopOptionsMapping({
                                ...busStopOptionsMapping,
                                [address.id]: newOptions
                              })
                            }}
                          />
                        </div>
                      </div>
                    ))}
                    
                    {/* 옵션 추가 버튼 (스마트쉘터는 첫 번째만) */}
                    {shouldShowOptions && (
                      <div className="mt-4">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            const newOptions = [...(busStopOptionsMapping[address.id] || [])]
                            newOptions.push({
                              transmission_second: 10,
                              transmission_per_day: 100,
                              price: 0,
                              description: ''
                            })
                            setBusStopOptionsMapping({
                              ...busStopOptionsMapping,
                              [address.id]: newOptions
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

        <Card className="p-6">
          <FormSection title="상세 사양" description="매체의 상세 사양을 입력해주세요.">
            <FormGroup>
              <div className="grid grid-cols-2 gap-4">
                <TextField
                  label="가로 크기 (mm)"
                  name="specifications.width"
                  type="number"
                  placeholder="예: 1200"
                  value={watch('specifications.width')?.toString()}
                  onChange={(value) => setValue('specifications.width', Number(value))}
                />

                <TextField
                  label="세로 크기 (mm)"
                  name="specifications.height"
                  type="number"
                  placeholder="예: 800"
                  value={watch('specifications.height')?.toString()}
                  onChange={(value) => setValue('specifications.height', Number(value))}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <TextField
                  label="해상도"
                  name="specifications.resolution"
                  placeholder="예: 1920x1080"
                  value={watch('specifications.resolution')}
                  onChange={(value) => setValue('specifications.resolution', value)}
                />
              </div>

              <TextAreaField
                label="상세 설명"
                name="description"
                placeholder="매체에 대한 상세한 설명을 입력하세요"
                value={watch('description')}
                onChange={(value) => setValue('description', value)}
                rows={4}
              />

              <TextAreaField
                label="추가 정보"
                name="detailInfo"
                placeholder="기타 상세 정보를 입력하세요"
                value={watch('detailInfo')}
                onChange={(value) => setValue('detailInfo', value)}
                rows={3}
              />
            </FormGroup>
          </FormSection>
        </Card>

        <Card className="p-6">
          <FormSection title="이미지" description="매체 이미지를 업로드해주세요.">
            <FileUploadField
              label="매체 이미지"
              name="images"
              accept="image/*"
              multiple
              maxSize={10}
              value={imageFiles}
              onChange={setImageFiles}
              hint="최대 10MB, 여러 장 업로드 가능"
            />
          </FormSection>
        </Card>

        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            disabled={
              billboardCreateMutation.isPending ||
              busCreateMutation.isPending ||
              elevatorCreateMutation.isPending
            }
          >
            취소
          </Button>
          {billboardCreateMutation.isPending ||
          busCreateMutation.isPending ||
          elevatorCreateMutation.isPending ? (
            <LoadingButton>등록 중...</LoadingButton>
          ) : (
            <Button type="submit" className="bg-purple-600 hover:bg-purple-700">
              <Save className="mr-2 h-4 w-4" />
              매체 등록
            </Button>
          )}
        </div>
      </form>
    </div>
  )
}
