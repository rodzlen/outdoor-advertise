'use client'

import React, { useState, useEffect, useCallback } from 'react'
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
import { useNotification } from '@/app/(admin)/admin/_components/notification'

import { apartmentSchema, type ApartmentFormData } from '../schemas/apartment-schema'
import { useApartmentCreate } from '../hooks/useApartmentCreate'

export function ApartmentCreateForm() {
  const { createApartment, isLoading } = useApartmentCreate()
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

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    setFocus,
  } = useForm<ApartmentFormData>({
    resolver: zodResolver(apartmentSchema) as any,
    defaultValues: {
      category: 'apartment',
      priceUnit: 'month',
      periodValue: '' as any,
      name: '',
      media_classification: '',
      brand: '',
      type: '',
      orientation: '',
      placement: '',
      complex_name: '',
      building_type: '',
      occupancy_year: '' as any,
      households: '' as any,
      total_structure: '' as any,
      ev_internal_monitor: '' as any,
      waiting_area_monitor: '' as any,
      unit_price: '' as any,
      start_at: '',
      end_at: '',
      location: {},
      locations: [],
      coordinates: [],
      options: [],
      specifications: {
        spec: '' as any,
        resolution_width: '' as any,
        resolution_height: '' as any,
      },
      description: '',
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
      // 다양한 필드명 패턴 처리
      let selector = `[name="${firstErrorField}"]`

      // 다양한 필드 패턴 처리
      if (firstErrorField.includes('options.')) {
        // 배열 필드: options.0.transmission_second -> transmission_second_0
        const parts = firstErrorField.split('.')
        if (parts.length >= 3) {
          const index = parts[1]
          const field = parts[2]
          // price 필드는 option_price_로 시작함
          if (field === 'price') {
            selector = `[name="option_price_${index}"]`
          } else {
            selector = `[name="${field}_${index}"]`
          }
        }
      } else if (firstErrorField.startsWith('location.')) {
        // location 관련 에러는 AddressInput 필드로 연결
        selector = '[name="locations"]'
      } else if (firstErrorField === 'locations') {
        // 위치 정보 필드는 AddressInput 내부 input 찾기
        selector = '[name="locations"]'
      } else if (firstErrorField.includes('.')) {
        // 중첩 객체: specifications.width -> name="specifications.width"
        selector = `[name="${firstErrorField}"]`
      }

      let element = document.querySelector(selector) as HTMLElement

      // 첫 번째 selector로 찾지 못했을 경우 대체 방법들 시도
      if (!element) {
        // 라벨 텍스트로 찾기 (SelectField 등)
        const labelMap: Record<string, string[]> = {
          building_type: ['건물유형'],
          priceUnit: ['가격 단위'],
          complex_name: ['단지명'],
          brand: ['브랜드'],
          type: ['타입'],
          orientation: ['방향'],
          placement: ['설치위치'],
          options: ['옵션 정보'],
        }

        if (labelMap[firstErrorField]) {
          for (const labelText of labelMap[firstErrorField]) {
            const labelElement = Array.from(document.querySelectorAll('label')).find((label) =>
              label.textContent?.includes(labelText)
            )
            if (labelElement) {
              // 라벨의 부모나 다음 요소에서 input/select 찾기
              element = labelElement
                .closest('.space-y-2, .mb-2, .grid')
                ?.querySelector('input, select, button[role="combobox"]') as HTMLElement
              if (element) break
            }
          }
        }

        // 여전히 찾지 못했다면 data-field-name 속성으로 찾기
        if (!element) {
          element = document.querySelector(`[data-field-name="${firstErrorField}"]`) as HTMLElement
        }
      }

      if (element) {
        // 부드러운 스크롤
        element.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
          inline: 'nearest',
        })

        // 포커스 (약간의 딜레이 후)
        setTimeout(() => {
          element.focus()
        }, 300)
      } else {
        // 요소를 찾지 못한 경우 디버깅 로그
        console.log(
          'Element not found for selector:',
          selector,
          'firstErrorField:',
          firstErrorField
        )
      }
    }
  }, [errors, getFirstErrorField])

  // 에러 발생 시 자동 스크롤
  useEffect(() => {
    if (Object.keys(errors).length > 0) {
      scrollToError()
    }
  }, [errors, scrollToError])

  const onSubmit = async (data: ApartmentFormData) => {
    try {
      // 위치 정보 확인
      if (!data.locations || data.locations.length === 0) {
        addNotification({
          type: 'error',
          title: '위치 정보 필요',
          message: '최소 1개의 위치 정보가 필요합니다.',
        })
        return
      }

      // 옵션 정보 확인
      if (!data.options || data.options.length === 0) {
        addNotification({
          type: 'error',
          title: '옵션 정보 필요',
          message: '최소 1개의 옵션이 필요합니다.',
        })
        return
      }

      await createApartment(data, imageFiles)
    } catch (error) {
      console.error('아파트 등록 오류:', error)
      addNotification({
        type: 'error',
        title: '등록 실패',
        message: '아파트 등록 중 오류가 발생했습니다.',
      })
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit as any)} className="space-y-6">
      {/* 기본 정보 */}
      <Card className="p-6">
        <FormSection title="기본 정보" description="아파트의 기본 정보를 입력해주세요.">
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
              label="매체 구분"
              name="media_classification"
              placeholder="예: 강남역, 대형전광판, 프리미엄 등"
              value={watch('media_classification') || ''}
              onChange={(value) => setValue('media_classification', value)}
              error={errors.media_classification?.message}
              hint="매체의 특정 키워드나 구분을 입력하세요 (선택사항)"
            />
          </FormGroup>
        </FormSection>
      </Card>

      {/* 아파트 전용 정보 */}
      <Card className="p-6">
        <FormSection title="아파트 전용 정보" description="아파트의 특화된 정보를 입력해주세요.">
          <FormGroup>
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
              label="타입"
              name="type"
              required
              placeholder="예: 디지털, 대기실 전용"
              value={watch('type')}
              onChange={(value) => setValue('type', value)}
              error={errors.type?.message}
            />

            <TextField
              label="방향"
              name="orientation"
              required
              placeholder="예: 가로형, 세로형 등"
              value={watch('orientation')}
              onChange={(value) => setValue('orientation', value)}
              error={errors.orientation?.message}
            />

            <TextField
              label="설치위치"
              name="placement"
              required
              placeholder="예: 엘리베이터 내부, 대기실"
              value={watch('placement')}
              onChange={(value) => setValue('placement', value)}
              error={errors.placement?.message}
            />

            <TextField
              label="단지명"
              name="complex_name"
              required
              placeholder="예: 래미안 강남아파트"
              value={watch('complex_name')}
              onChange={(value) => setValue('complex_name', value)}
              error={errors.complex_name?.message}
            />

            <div className="grid grid-cols-2 gap-4">
              <div data-field-name="building_type">
                <SelectField
                  label="건물유형"
                  name="building_type"
                  required
                  options={[
                    { value: '아파트', label: '아파트' },
                    { value: '오피스텔', label: '오피스텔' },
                    { value: '상가', label: '상가' },
                    { value: '빌딩', label: '빌딩' },
                  ]}
                  value={watch('building_type')}
                  onChange={(value) => setValue('building_type', value)}
                  error={errors.building_type?.message}
                />
              </div>

              <TextField
                label="입주년도"
                name="occupancy_year"
                type="number"
                required
                placeholder="예: 2020"
                value={watch('occupancy_year')?.toString()}
                onChange={(value) =>
                  setValue('occupancy_year', value === '' ? ('' as any) : Number(value))
                }
                error={errors.occupancy_year?.message}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <TextField
                label="세대수"
                name="households"
                type="number"
                required
                placeholder="예: 500"
                value={watch('households')?.toString()}
                onChange={(value) =>
                  setValue('households', value === '' ? ('' as any) : Number(value))
                }
                error={errors.households?.message}
              />

              <TextField
                label="총 구좌 수"
                name="total_structure"
                type="number"
                required
                placeholder="예: 1"
                value={watch('total_structure')?.toString()}
                onChange={(value) =>
                  setValue('total_structure', value === '' ? ('' as any) : Number(value))
                }
                error={errors.total_structure?.message}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <TextField
                label="엘리베이터 내부 모니터 수량"
                name="ev_internal_monitor"
                type="number"
                placeholder="예: 2"
                value={watch('ev_internal_monitor')?.toString()}
                onChange={(value) =>
                  setValue('ev_internal_monitor', value === '' ? ('' as any) : Number(value))
                }
                error={errors.ev_internal_monitor?.message}
                hint="대"
              />

              <TextField
                label="대기실 모니터 수량"
                name="waiting_area_monitor"
                type="number"
                placeholder="예: 1"
                value={watch('waiting_area_monitor')?.toString()}
                onChange={(value) =>
                  setValue('waiting_area_monitor', value === '' ? ('' as any) : Number(value))
                }
                error={errors.waiting_area_monitor?.message}
                hint="대"
              />
            </div>

            <TextField
              label="단가"
              name="unit_price"
              type="number"
              required
              placeholder="예: 50000"
              value={watch('unit_price')?.toString()}
              onChange={(value) =>
                setValue('unit_price', value === '' ? ('' as any) : Number(value))
              }
              error={errors.unit_price?.message}
              hint="원 단위로 입력"
            />
          </FormGroup>
        </FormSection>
      </Card>

      {/* 운영 시간 */}
      <Card className="p-6">
        <FormSection title="운영 시간" description="아파트의 운영 시간을 설정해주세요.">
          <FormGroup>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">운영 시작 시간</label>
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
                <label className="text-sm font-medium">운영 종료 시간</label>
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
          </FormGroup>
        </FormSection>
      </Card>

      {/* 위치 정보 */}
      <Card className="p-6">
        <FormSection title="위치 정보" description="아파트가 설치된 위치 정보를 입력해주세요.">
          <FormGroup>
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                아파트 설치 주소 <span className="text-red-500">*</span>
              </label>
              <AddressInput
                mode="address"
                name="locations"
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
                error={errors.locations?.message}
              />
            </div>

            <div className="mt-4 rounded-md bg-gray-50 p-4">
              <p className="text-sm text-gray-600">
                <strong>대표 주소 정보</strong> (첫 번째 입력 주소 기준)
              </p>
              <div className="mt-2 grid grid-cols-3 gap-4">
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
              </div>
              <p className="mt-2 text-xs text-gray-400">
                * 좌표는 각 주소 항목에서 직접 수정할 수 있습니다.
              </p>
            </div>
          </FormGroup>
        </FormSection>
      </Card>

      {/* 기간 및 가격 설정 */}
      <Card className="p-6">
        <FormSection
          title="기간 및 가격 설정"
          description="아파트의 계약 기간과 가격 단위를 설정해주세요."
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
                onChange={(value) =>
                  setValue('periodValue', value === '' ? ('' as any) : Number(value))
                }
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
          description="아파트의 송출 및 가격 정보를 설정해주세요. 여러 옵션을 추가할 수 있습니다."
        >
          <FormGroup>
            {errors.options && (!watch('options') || watch('options')?.length === 0) && (
              <div
                className="mb-4 rounded-md border border-red-300 bg-red-50 p-3"
                data-field-name="options"
              >
                <p className="text-sm text-red-600">{errors.options.message}</p>
              </div>
            )}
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
                      updatedOptions[index].transmission_second =
                        value === '' ? ('' as any) : Number(value)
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
                      updatedOptions[index].transmission_per_day =
                        value === '' ? ('' as any) : Number(value)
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
                      updatedOptions[index].price = value === '' ? ('' as any) : Number(value)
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
                    transmission_second: 0,
                    transmission_per_day: 0,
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
        <FormSection title="상세 사양" description="아파트의 상세 사양을 입력해주세요.">
          <FormGroup>
            <div className="grid grid-cols-3 gap-4">
              <TextField
                label="화면 크기 (인치)"
                name="specifications.spec"
                type="number"
                placeholder="예: 55"
                value={watch('specifications.spec')?.toString()}
                onChange={(value) =>
                  setValue('specifications.spec', value === '' ? ('' as any) : Number(value))
                }
              />

              <TextField
                label="해상도 가로"
                name="specifications.resolution_width"
                type="number"
                placeholder="예: 1920"
                value={watch('specifications.resolution_width')?.toString()}
                onChange={(value) =>
                  setValue(
                    'specifications.resolution_width',
                    value === '' ? ('' as any) : Number(value)
                  )
                }
              />

              <TextField
                label="해상도 세로"
                name="specifications.resolution_height"
                type="number"
                placeholder="예: 1080"
                value={watch('specifications.resolution_height')?.toString()}
                onChange={(value) =>
                  setValue(
                    'specifications.resolution_height',
                    value === '' ? ('' as any) : Number(value)
                  )
                }
              />
            </div>

            <TextAreaField
              label="상세 설명"
              name="description"
              placeholder="아파트에 대한 상세한 설명을 입력하세요"
              value={watch('description')}
              onChange={(value) => setValue('description', value)}
              rows={4}
            />
          </FormGroup>
        </FormSection>
      </Card>

      {/* 이미지 */}
      <Card className="p-6">
        <FormSection title="이미지" description="아파트 이미지를 업로드해주세요.">
          <FileUploadField
            label="아파트 이미지"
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
          <Button type="submit" className="bg-purple-600 hover:bg-purple-700" disabled={isLoading}>
            <Save className="mr-2 h-4 w-4" />
            아파트 등록
          </Button>
        )}
      </div>
    </form>
  )
}
