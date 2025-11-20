'use client'

import React, { useState } from 'react'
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
} from '../../_components/form-fields'
import { LoadingButton } from '../../_components/loading'
import { useNotification } from '../../_components/notification'
import { ArrowLeft, Save } from 'lucide-react'
import { useV1AdminsBillboardsCreateMutation } from '@/generated/swagger/AdminsBillboard/AdminsBillboard.query'
import { useV1AdminsBusSinglesCreateMutation } from '@/generated/swagger/AdminsBusSingle/AdminsBusSingle.query'
import { useV1AdminsElevatorsCreateMutation } from '@/generated/swagger/AdminsElevator/AdminsElevator.query'
import { LocationSelector } from '@/components/LocationSelector'
import { getLocationCodeFromAddress, convertToLocationCodeInput, type LocationDetail } from '@/services/location/naver-search.service'

const mediaSchema = z.object({
  name: z.string().min(1, '매체명을 입력해주세요'),
  category: z.enum(['billboard', 'busStop', 'apartment']),
  
  // 공통 필드
  type: z.string().optional(),
  orientation: z.string().optional(),
  placement: z.string().optional(),
  
  // 버스 전용 필드
  shelter_type: z.enum(['스마트쉘터', '디지털쉘터']).optional(),
  
  location: z.object({
    address: z.string().min(1, '주소를 입력해주세요'),
    district: z.string().optional(),
    city: z.string().optional(),
    lat: z.number().optional(),
    lng: z.number().optional(),
  }),
  
  // 법정동코드 배열 (필수)
  locations: z.array(z.object({
    location_code: z.string().min(1, '위치 코드가 필요합니다')
  })).min(1, '최소 1개의 위치 정보가 필요합니다'),
  
  // 좌표 배열 (선택)
  coordinates: z.array(z.object({
    lat: z.string(),
    lon: z.string(),
    address: z.string().optional()
  })).optional(),
  
  // 옵션 배열 (선택)
  options: z.array(z.object({
    transmission_second: z.number().min(1, '송출 시간을 입력해주세요'),
    transmission_per_day: z.number().min(1, '하루 송출 횟수를 입력해주세요'),
    price: z.number().min(0, '가격을 입력해주세요'),
    description: z.string().optional()
  })).optional(),
  
  price: z.number().min(0, '가격을 입력해주세요'),
  priceUnit: z.enum(['day', 'week', 'month']),
  specifications: z.object({
    width: z.number().optional(),
    height: z.number().optional(),
    resolution: z.string().optional(),
    format: z.string().optional(),
  }),
  exposureInfo: z.string().optional(),
  description: z.string().optional(),
  detailInfo: z.string().optional(),
  tags: z.array(z.string()).optional(),
}).refine(
  (data) => {
    // 버스 카테고리일 때 shelter_type 필수
    if (data.category === 'busStop' && !data.shelter_type) {
      return false;
    }
    return true;
  },
  {
    message: "버스정류장은 쉘터 타입이 필요합니다",
    path: ["shelter_type"]
  }
).refine(
  (data) => {
    // 버스 카테고리일 때 orientation, placement 20자 제한
    if (data.category === 'busStop') {
      if (data.orientation && data.orientation.length > 20) {
        return false;
      }
      if (data.placement && data.placement.length > 20) {
        return false;
      }
    }
    return true;
  },
  {
    message: "버스정류장의 방향과 설치위치는 20자 이내여야 합니다",
    path: ["orientation"]
  }
)

type MediaFormData = z.infer<typeof mediaSchema>


export default function MediaCreatePage() {
  const router = useRouter()
  const { addNotification } = useNotification()
  const [imageFiles, setImageFiles] = useState<File[]>([])
  const [selectedLocations, setSelectedLocations] = useState<LocationDetail[]>([])

  // 각 매체별 생성 mutation
  const billboardCreateMutation = useV1AdminsBillboardsCreateMutation({
    options: {
      onSuccess: () => {
        addNotification({
          type: 'success',
          title: '전광판이 등록되었습니다.',
          message: '새로운 전광판이 성공적으로 등록되었습니다.',
        })
        router.push('/admin/media')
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
        router.push('/admin/media')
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
        router.push('/admin/media')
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
    formState: { errors },
    setValue,
    watch,
  } = useForm<MediaFormData>({
    resolver: zodResolver(mediaSchema),
    defaultValues: {
      category: 'billboard',
      priceUnit: 'month',
      location: {},
      locations: [],
      coordinates: [],
      options: [],
      specifications: {},
    },
  })


  const onSubmit = async (data: MediaFormData) => {
    try {
      // 위치 정보가 없으면 에러 처리
      if (!data.locations || data.locations.length === 0) {
        addNotification({
          type: 'error',
          title: '위치 정보 필요',
          message: '최소 1개의 위치 정보가 필요합니다.',
        })
        return
      }

      // FormData 생성 (multipart/form-data 지원)
      const formData = new FormData()
      formData.append('name', data.name)
      formData.append('description', data.description || '')
      formData.append('latitude', data.location.lat?.toString() || '')
      formData.append('longitude', data.location.lng?.toString() || '')
      formData.append('address', data.location.address)
      formData.append('district', data.location.district || '')
      formData.append('city', data.location.city || '')
      
      // 새로운 필드들 추가
      if (data.type) formData.append('type', data.type)
      if (data.orientation) formData.append('orientation', data.orientation)
      if (data.placement) formData.append('placement', data.placement)
      
      // 위치 정보 추가 (법정동코드 배열)
      data.locations.forEach((location, index) => {
        formData.append(`locations[${index}][location_code]`, location.location_code)
      })
      
      // 좌표 정보 추가
      if (data.coordinates && data.coordinates.length > 0) {
        data.coordinates.forEach((coordinate, index) => {
          formData.append(`coordinates[${index}][lat]`, coordinate.lat)
          formData.append(`coordinates[${index}][lon]`, coordinate.lon)
          if (coordinate.address) {
            formData.append(`coordinates[${index}][address]`, coordinate.address)
          }
        })
      }
      
      // 옵션 정보 추가
      if (data.options && data.options.length > 0) {
        data.options.forEach((option, index) => {
          formData.append(`options[${index}][transmission_second]`, option.transmission_second.toString())
          formData.append(`options[${index}][transmission_per_day]`, option.transmission_per_day.toString())
          formData.append(`options[${index}][price]`, option.price.toString())
          if (option.description) {
            formData.append(`options[${index}][description]`, option.description)
          }
        })
      }
      
      // 이미지 파일 추가
      imageFiles.forEach((file) => {
        formData.append('images', file)
      })

      // 카테고리별로 다른 API 호출
      switch (data.category) {
        case 'billboard':
          formData.append('width', data.specifications.width?.toString() || '0')
          formData.append('height', data.specifications.height?.toString() || '0')
          formData.append('pixel_weight', '1920') // 기본값
          formData.append('pixel_height', '1080') // 기본값
          formData.append('device_amount', '1') // 기본값
          formData.append('surface_amount', '1') // 기본값
          formData.append('period_value', '1') // 기본값
          formData.append('period_type', '개월') // 기본값
          formData.append('is_visible', 'true')
          billboardCreateMutation.mutate({ data: formData as any })
          break

        case 'busStop':
          if (data.shelter_type) formData.append('shelter_type', data.shelter_type)
          formData.append('device', '1') // 기본값
          formData.append('surface', '1') // 기본값
          formData.append('total_structure_count', '1') // 기본값
          formData.append('spec', data.specifications.resolution || '')
          formData.append('resolution', data.specifications.resolution || '')
          formData.append('period_value', '1') // 기본값
          formData.append('period_type', '개월') // 기본값
          formData.append('is_visible', 'true')
          busCreateMutation.mutate({ data: formData as any })
          break

        case 'apartment':
          formData.append('title', data.name) // title은 name과 동일하게
          formData.append('complex_name', data.location.district || '')
          formData.append('brand', '') // 기본값
          formData.append('building_type', '아파트') // 기본값
          formData.append('occupancy_year', new Date().getFullYear().toString())
          formData.append('households', '100') // 기본값
          formData.append('ev_internal_monitor', '1') // 기본값
          formData.append('waiting_area_monitor', '0') // 기본값
          formData.append('total_structure', '1') // 기본값
          formData.append('unit_price', '50000') // 기본값
          formData.append('spec', data.specifications.width?.toString() || '55')
          formData.append('resolution_width', data.specifications.width?.toString() || '1920')
          formData.append('resolution_height', data.specifications.height?.toString() || '1080')
          formData.append('period_value', '1') // 기본값
          formData.append('period_type', '개월') // 기본값
          formData.append('is_visible', 'true')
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
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          뒤로 가기
        </Button>
        <h1 className="text-2xl font-bold">매체 등록</h1>
        <p className="text-gray-500 mt-1">
          새로운 매체를 등록하고 관리할 수 있습니다.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Card className="p-6">
          <FormSection
            title="기본 정보"
            description="매체의 기본 정보를 입력해주세요."
          >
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
                onChange={(value) => setValue('category', value as 'billboard' | 'busStop' | 'apartment')}
                error={errors.category?.message}
              />
            </FormGroup>
          </FormSection>
        </Card>

        {/* 매체별 특화 필드 */}
        {watch('category') && (
          <Card className="p-6">
            <FormSection
              title={`${watch('category') === 'billboard' ? '전광판' : watch('category') === 'busStop' ? '버스정류장' : '아파트'} 전용 정보`}
              description="선택한 매체의 특화된 정보를 입력해주세요."
            >
              <FormGroup>
                {/* 버스정류장 전용: 쉘터 타입 */}
                {watch('category') === 'busStop' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      쉘터 타입 <span className="text-red-500">*</span>
                    </label>
                    <select
                      className="block w-full rounded-md border-gray-300 shadow-sm focus:border-purple-500 focus:ring-purple-500"
                      value={watch('shelter_type') || ''}
                      onChange={(e) => setValue('shelter_type', e.target.value as '스마트쉘터' | '디지털쉘터')}
                    >
                      <option value="">선택해주세요</option>
                      <option value="스마트쉘터">스마트쉘터</option>
                      <option value="디지털쉘터">디지털쉘터</option>
                    </select>
                    {errors.shelter_type && (
                      <p className="mt-1 text-sm text-red-600">{errors.shelter_type.message}</p>
                    )}
                  </div>
                )}

                {/* 공통 필드: 타입 */}
                <TextField
                  label="타입"
                  name="type"
                  placeholder={
                    watch('category') === 'billboard' ? '예: 세로형, 가로형' :
                    watch('category') === 'busStop' ? '예: 디지털, LED' :
                    '예: 디지털, 대기실 전용'
                  }
                  value={watch('type')}
                  onChange={(value) => setValue('type', value)}
                  error={errors.type?.message}
                />

                {/* 공통 필드: 방향 */}
                <TextField
                  label="방향"
                  name="orientation"
                  placeholder="예: 북향, 남향, 동향, 서향"
                  value={watch('orientation')}
                  onChange={(value) => setValue('orientation', value)}
                  error={errors.orientation?.message}
                  hint={watch('category') === 'busStop' ? '버스정류장은 20자 이내로 입력해주세요' : undefined}
                />

                {/* 공통 필드: 설치위치 */}
                <TextField
                  label="설치위치"
                  name="placement"
                  placeholder={
                    watch('category') === 'billboard' ? '예: 건물 외벽, 옥상, 지면' :
                    watch('category') === 'busStop' ? '예: 정류장 앞, 승강장 내부' :
                    '예: 엘리베이터 내부, 대기실'
                  }
                  value={watch('placement')}
                  onChange={(value) => setValue('placement', value)}
                  error={errors.placement?.message}
                  hint={watch('category') === 'busStop' ? '버스정류장은 20자 이내로 입력해주세요' : undefined}
                />
              </FormGroup>
            </FormSection>
          </Card>
        )}

        <Card className="p-6">
          <FormSection
            title="위치 정보"
            description="매체가 설치된 위치 정보를 입력해주세요."
          >
            <FormGroup>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  위치 선택 <span className="text-red-500">*</span>
                </label>
                <LocationSelector
                  selectedAreas={selectedLocations.map(loc => loc.displayName)}
                  onLocationDetailSelect={(detail) => {
                    const updatedLocations = [...selectedLocations, detail]
                    setSelectedLocations(updatedLocations)
                    setValue('location.address', detail.displayAddress)
                    setValue('location.district', detail.region.sigungu)
                    setValue('location.city', detail.region.sido)
                    // 법정동코드 배열 업데이트
                    const newLocations = updatedLocations.map(loc => ({ location_code: loc.legalCode }))
                    setValue('locations', newLocations)
                    // 좌표 배열 업데이트
                    const newCoordinates = updatedLocations.map(loc => ({
                      lat: (Number(loc.coordinates.y) / 10000000).toString(),
                      lon: (Number(loc.coordinates.x) / 10000000).toString(),
                      address: loc.displayAddress
                    }))
                    setValue('coordinates', newCoordinates)
                  }}
                  onLocationRemove={(locationName) => {
                    const updatedLocations = selectedLocations.filter(loc => loc.displayName !== locationName)
                    setSelectedLocations(updatedLocations)
                    // 첫 번째 위치로 폼 업데이트 (있는 경우)
                    if (updatedLocations.length > 0) {
                      const firstLocation = updatedLocations[0]
                      setValue('location.address', firstLocation.displayAddress)
                      setValue('location.district', firstLocation.region.sigungu)
                      setValue('location.city', firstLocation.region.sido)
                    } else {
                      setValue('location.address', '')
                      setValue('location.district', '')
                      setValue('location.city', '')
                    }
                    // 법정동코드 배열 업데이트
                    const newLocations = updatedLocations.map(loc => ({ location_code: loc.legalCode }))
                    setValue('locations', newLocations)
                    // 좌표 배열 업데이트
                    const newCoordinates = updatedLocations.map(loc => ({
                      lat: (Number(loc.coordinates.y) / 10000000).toString(),
                      lon: (Number(loc.coordinates.x) / 10000000).toString(),
                      address: loc.displayAddress
                    }))
                    setValue('coordinates', newCoordinates)
                  }}
                  allowMultiple={true}
                  selectedDisplayStyle="chips"
                  searchPlaceholder="매체가 설치될 위치를 검색하세요"
                />
                {errors.locations && (
                  <p className="mt-1 text-sm text-red-600">{errors.locations.message}</p>
                )}
              </div>

              <TextField
                label="주소"
                name="location.address"
                required
                placeholder="위치 선택 시 자동으로 입력됩니다"
                value={watch('location.address')}
                onChange={(value) => setValue('location.address', value)}
                error={errors.location?.address?.message}
                disabled={selectedLocations.length > 0}
              />

              <div className="grid grid-cols-2 gap-4">
                <TextField
                  label="구/군"
                  name="location.district"
                  placeholder="예: 강남구"
                  value={watch('location.district')}
                  onChange={(value) => setValue('location.district', value)}
                  disabled={selectedLocations.length > 0}
                />

                <TextField
                  label="시/도"
                  name="location.city"
                  placeholder="예: 서울특별시"
                  value={watch('location.city')}
                  onChange={(value) => setValue('location.city', value)}
                  disabled={selectedLocations.length > 0}
                />
              </div>
            </FormGroup>
          </FormSection>
        </Card>

        <Card className="p-6">
          <FormSection
            title="옵션 정보"
            description="매체의 송출 및 가격 정보를 설정해주세요."
          >
            <FormGroup>
              <div className="grid grid-cols-2 gap-4">
                <TextField
                  label="송출 시간 (초)"
                  name="transmission_second"
                  type="number"
                  required
                  placeholder="예: 20"
                  value={watch('options')?.[0]?.transmission_second?.toString() || ''}
                  onChange={(value) => {
                    const currentOptions = watch('options') || []
                    const updatedOptions = [...currentOptions]
                    if (!updatedOptions[0]) {
                      updatedOptions[0] = { transmission_second: 0, transmission_per_day: 0, price: 0 }
                    }
                    updatedOptions[0].transmission_second = Number(value)
                    setValue('options', updatedOptions)
                  }}
                  error={errors.options?.[0]?.transmission_second?.message}
                />

                <TextField
                  label="하루 송출 횟수"
                  name="transmission_per_day"
                  type="number"
                  required
                  placeholder="예: 100"
                  value={watch('options')?.[0]?.transmission_per_day?.toString() || ''}
                  onChange={(value) => {
                    const currentOptions = watch('options') || []
                    const updatedOptions = [...currentOptions]
                    if (!updatedOptions[0]) {
                      updatedOptions[0] = { transmission_second: 0, transmission_per_day: 0, price: 0 }
                    }
                    updatedOptions[0].transmission_per_day = Number(value)
                    setValue('options', updatedOptions)
                  }}
                  error={errors.options?.[0]?.transmission_per_day?.message}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <TextField
                  label="옵션 가격"
                  name="option_price"
                  type="number"
                  required
                  placeholder="0"
                  value={watch('options')?.[0]?.price?.toString() || ''}
                  onChange={(value) => {
                    const currentOptions = watch('options') || []
                    const updatedOptions = [...currentOptions]
                    if (!updatedOptions[0]) {
                      updatedOptions[0] = { transmission_second: 0, transmission_per_day: 0, price: 0 }
                    }
                    updatedOptions[0].price = Number(value)
                    setValue('options', updatedOptions)
                  }}
                  error={errors.options?.[0]?.price?.message}
                />

                <SelectField
                  label="가격 단위"
                  name="priceUnit"
                  required
                  options={[
                    { value: 'day', label: '일' },
                    { value: 'week', label: '주' },
                    { value: 'month', label: '월' },
                  ]}
                  value={watch('priceUnit')}
                  onChange={(value) => setValue('priceUnit', value as 'day' | 'week' | 'month')}
                  error={errors.priceUnit?.message}
                />
              </div>

              <TextField
                label="옵션 설명"
                name="option_description"
                placeholder="예: 프라임 타임 옵션"
                value={watch('options')?.[0]?.description || ''}
                onChange={(value) => {
                  const currentOptions = watch('options') || []
                  const updatedOptions = [...currentOptions]
                  if (!updatedOptions[0]) {
                    updatedOptions[0] = { transmission_second: 0, transmission_per_day: 0, price: 0 }
                  }
                  updatedOptions[0].description = value
                  setValue('options', updatedOptions)
                }}
                hint="옵션에 대한 추가 설명"
              />
            </FormGroup>
          </FormSection>
        </Card>

        <Card className="p-6">
          <FormSection
            title="상세 사양"
            description="매체의 상세 사양을 입력해주세요."
          >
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

                <TextField
                  label="지원 형식"
                  name="specifications.format"
                  placeholder="예: JPG, PNG, MP4"
                  value={watch('specifications.format')}
                  onChange={(value) => setValue('specifications.format', value)}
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
          <FormSection
            title="이미지"
            description="매체 이미지를 업로드해주세요."
          >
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
            disabled={billboardCreateMutation.isPending || busCreateMutation.isPending || elevatorCreateMutation.isPending}
          >
            취소
          </Button>
          {(billboardCreateMutation.isPending || busCreateMutation.isPending || elevatorCreateMutation.isPending) ? (
            <LoadingButton>등록 중...</LoadingButton>
          ) : (
            <Button
              type="submit"
              className="bg-purple-600 hover:bg-purple-700"
            >
              <Save className="w-4 h-4 mr-2" />
              매체 등록
            </Button>
          )}
        </div>
      </form>
    </div>
  )
}