'use client'

import React, { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  TextField,
  TextAreaField,
  SelectField,
  FileUploadField,
  FormSection,
  FormGroup,
} from '../../../../_components/form-fields'
import { LoadingButton } from '../../../../_components/loading'
import { Save } from 'lucide-react'
import { AddressInput } from '@/components/AddressInput'

import { billboardSchema, type BillboardFormData } from '../schemas/billboard-schema'
import { useBillboardCreate } from '../hooks/useBillboardCreate'

export function BillboardCreateForm() {
  const { createBillboard, isLoading } = useBillboardCreate()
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

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<BillboardFormData>({
    resolver: zodResolver(billboardSchema),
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
      specifications: {},
    },
  })

  const onSubmit = async (data: BillboardFormData) => {
    try {
      // 위치 정보 확인
      if (!data.locations || data.locations.length === 0) {
        alert('최소 1개의 위치 정보가 필요합니다.')
        return
      }

      await createBillboard(data, imageFiles)
    } catch (error) {
      console.error('전광판 등록 오류:', error)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* 기본 정보 */}
      <Card className="p-6">
        <FormSection title="기본 정보" description="전광판의 기본 정보를 입력해주세요.">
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
          </FormGroup>
        </FormSection>
      </Card>

      {/* 전광판 전용 정보 */}
      <Card className="p-6">
        <FormSection title="전광판 전용 정보" description="전광판의 특화된 정보를 입력해주세요.">
          <FormGroup>
            <TextField
              label="타입"
              name="type"
              placeholder="예: 디지털"
              value={watch('type')}
              onChange={(value) => setValue('type', value)}
              error={errors.type?.message}
            />

            <TextField
              label="방향"
              name="orientation"
              placeholder="예: 가로형, 세로형 등"
              value={watch('orientation')}
              onChange={(value) => setValue('orientation', value)}
              error={errors.orientation?.message}
            />

            <TextField
              label="설치위치"
              name="placement"
              placeholder="예: 실외"
              value={watch('placement')}
              onChange={(value) => setValue('placement', value)}
              error={errors.placement?.message}
            />
          </FormGroup>
        </FormSection>
      </Card>

      {/* 전광판 전용 사양 정보 */}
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

      {/* 운영 시간 */}
      <Card className="p-6">
        <FormSection title="운영 시간" description="전광판의 운영 시간을 설정해주세요.">
          <FormGroup>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">운영 시작 시간</label>
                <input
                  type="time"
                  className="w-full rounded-md border border-gray-300 px-3 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                  value={watch('start_at') || ''}
                  onChange={(e) => setValue('start_at', e.target.value)}
                />
                {errors.start_at && <p className="text-sm text-red-500">{errors.start_at.message}</p>}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">운영 종료 시간</label>
                <input
                  type="time"
                  className="w-full rounded-md border border-gray-300 px-3 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                  value={watch('end_at') || ''}
                  onChange={(e) => setValue('end_at', e.target.value)}
                />
                {errors.end_at && <p className="text-sm text-red-500">{errors.end_at.message}</p>}
              </div>
            </div>
          </FormGroup>
        </FormSection>
      </Card>

      {/* 위치 정보 */}
      <Card className="p-6">
        <FormSection title="위치 정보" description="전광판이 설치된 위치 정보를 입력해주세요.">
          <FormGroup>
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                전광판 설치 주소 <span className="text-red-500">*</span>
              </label>
              <AddressInput
                mode="address"
                value={addresses}
                onChange={(newAddresses) => {
                  setAddresses(newAddresses)

                  // 첫 번째 주소로 기본 폼 필드 업데이트
                  if (newAddresses.length > 0) {
                    const firstAddress = newAddresses[0]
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

      {/* 기간 및 가격 설정 */}
      <Card className="p-6">
        <FormSection
          title="기간 및 가격 설정"
          description="전광판의 계약 기간과 가격 단위를 설정해주세요."
        >
          <FormGroup>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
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

      {/* 옵션 정보 */}
      <Card className="p-6">
        <FormSection
          title="옵션 정보"
          description="전광판의 송출 및 가격 정보를 설정해주세요. 여러 옵션을 추가할 수 있습니다."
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

      {/* 상세 사양 */}
      <Card className="p-6">
        <FormSection title="상세 사양" description="전광판의 상세 사양을 입력해주세요.">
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
              placeholder="전광판에 대한 상세한 설명을 입력하세요"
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

      {/* 이미지 */}
      <Card className="p-6">
        <FormSection title="이미지" description="전광판 이미지를 업로드해주세요.">
          <FileUploadField
            label="전광판 이미지"
            name="images"
            accept="image/png,image/jpeg,image/jpg,image/webp"
            multiple
            maxSize={10}
            maxFiles={8} // 최대 8개
            currentTotal={0} // 생성시에는 기존 이미지 없음
            value={imageFiles}
            onChange={setImageFiles}
            hint="PNG, JPEG, JPG, WEBP 형식 / 최대 10MB, 최대 8장 업로드 가능"
          />
        </FormSection>
      </Card>

      <div className="flex justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => window.history.back()}
          disabled={isLoading}
        >
          취소
        </Button>
        {isLoading ? (
          <LoadingButton>등록 중...</LoadingButton>
        ) : (
          <Button 
            type="submit" 
            className="bg-purple-600 hover:bg-purple-700"
            disabled={isLoading}
          >
            <Save className="mr-2 h-4 w-4" />
            전광판 등록
          </Button>
        )}
      </div>
    </form>
  )
}
