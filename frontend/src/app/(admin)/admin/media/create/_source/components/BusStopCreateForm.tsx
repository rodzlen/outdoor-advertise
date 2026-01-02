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

import { busStopSchema, type BusStopFormData } from '../schemas/bus-stop-schema'
import { useBusStopCreate } from '../hooks/useBusStopCreate'

export function BusStopCreateForm() {
  const { createBusStop, isLoading } = useBusStopCreate()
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

  // 버스 정류장별 옵션 매핑 (UI용)
  const [busStopOptionsMapping, setBusStopOptionsMapping] = useState<{
    [addressId: string]: Array<{
      transmission_second: number
      transmission_per_day: number
      price: number
      description?: string
    }>
  }>({})

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    setFocus,
  } = useForm<BusStopFormData>({
    resolver: zodResolver(busStopSchema) as any,
    defaultValues: {
      category: 'busStop',
      priceUnit: 'month',
      periodValue: '' as any,
      name: '',
      media_classification: '',
      type: '',
      orientation: '',
      placement: '',
      start_at: '',
      end_at: '',
      device: '' as any,
      surface: '' as any,
      total_structure_count: '' as any,
      location: {},
      bus_codes: [],
      bus_options: [],
      specifications: {},
    },
  })

  // busStopOptionsMapping 변경 시 폼 데이터 동기화
  const updateBusStopOptions = useCallback(
    (newMapping: typeof busStopOptionsMapping) => {
      setBusStopOptionsMapping(newMapping)

      // bus_options 폼 데이터 업데이트
      const allOptions: any[] = []
      Object.values(newMapping).forEach((options) => {
        options.forEach((option) => {
          allOptions.push(option)
        })
      })
      setValue('bus_options', allOptions)
    },
    [setValue]
  )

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
    console.log('Current errors:', errors) // 디버깅
    const firstErrorField = getFirstErrorField(errors)
    console.log('First error field found:', firstErrorField) // 디버깅
    if (firstErrorField) {
      let selector: string = `form [name="${firstErrorField}"]`

      // 다양한 필드 패턴 처리
      if (firstErrorField.includes('options.')) {
        // 배열 필드: options.0.transmission_second -> transmission_second_0
        const parts = firstErrorField.split('.')
        if (parts.length >= 3) {
          const index = parts[1]
          const field = parts[2]
          selector = `form [name="${field}_${index}"]`
        }
      } else if (firstErrorField.startsWith('location.')) {
        // location 관련 에러는 AddressInput 필드로 연결
        selector = 'form [name="bus_codes"]'
      } else if (firstErrorField === 'bus_codes') {
        // 위치 정보 필드는 AddressInput 내부 input 찾기
        selector = 'form [name="bus_codes"]'
      } else if (firstErrorField === 'option_type') {
        // SelectField는 select 태그로 렌더링됨
        selector = 'form select[name="option_type"]'
      } else if (firstErrorField.includes('.')) {
        // 중첩 객체: specifications.width -> name="specifications.width"
        selector = `form [name="${firstErrorField}"]`
      } else {
        // 기본 필드는 form 내부에서 찾기
        selector = `form [name="${firstErrorField}"]`
      }

      let element = document.querySelector(selector) as HTMLElement

      // 요소를 찾지 못한 경우 다른 선택자들도 시도
      if (!element && firstErrorField === 'option_type') {
        const alternativeSelectors = [
          'form select[name="option_type"]',
          'select[name="option_type"]',
          'form [id*="option_type"]',
          'form [data-name="option_type"]',
          'button[role="combobox"]',
        ]

        for (const altSelector of alternativeSelectors) {
          element = document.querySelector(altSelector) as HTMLElement
          if (element) {
            console.log('Found option_type field with selector:', altSelector)
            break
          }
        }
      }

      if (element) {
        console.log('Scrolling to element:', element, 'with selector:', selector) // 디버깅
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
        console.log(
          'Element not found for selector:',
          selector,
          'firstErrorField:',
          firstErrorField
        )
        console.log('Available select elements:', document.querySelectorAll('select'))
        console.log(
          'Available elements with option_type:',
          document.querySelectorAll('[*|*="option_type" i]')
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

  const onSubmit = async (data: BusStopFormData) => {
    try {
      // 버스 정류장 선택 확인
      if (addresses.length === 0) {
        addNotification({
          type: 'error',
          title: '위치 정보 필요',
          message: '최소 1개의 버스 정류장을 선택해주세요.',
        })
        return
      }

      // 옵션 정보 확인
      if (!data.bus_options || data.bus_options.length === 0) {
        addNotification({
          type: 'error',
          title: '옵션 정보 필요',
          message: '최소 1개의 옵션이 필요합니다.',
        })
        return
      }

      await createBusStop(data, imageFiles, addresses, busStopOptionsMapping)
    } catch (error) {
      console.error('버스정류장 등록 오류:', error)
      addNotification({
        type: 'error',
        title: '등록 실패',
        message: '버스정류장 등록 중 오류가 발생했습니다.',
      })
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit as any)} className="space-y-6">
      {/* 기본 정보 */}
      <Card className="p-6">
        <FormSection title="기본 정보" description="버스정류장의 기본 정보를 입력해주세요.">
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

      {/* 운영 시간 */}
      <Card className="p-6">
        <FormSection title="운영 시간" description="버스정류장의 운영 시간을 설정해주세요.">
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

      {/* 버스정류장 전용 정보 */}
      <Card className="p-6">
        <FormSection
          title="버스정류장 전용 정보"
          description="버스정류장 매체의 추가 정보를 입력해주세요."
        >
          <FormGroup>
            <SelectField
              label="옵션 방식"
              name="option_type"
              value={watch('option_type')}
              onChange={(value) => setValue('option_type', value as any)}
              options={[
                { value: 'type A', label: 'type A (정류장별 개별 옵션)' },
                { value: 'type B', label: 'type B (공통 옵션)' },
              ]}
              placeholder="옵션 방식을 선택하세요"
              error={errors.option_type?.message}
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
                value={watch('device')?.toString() || ''}
                onChange={(value) => setValue('device', value === '' ? ('' as any) : Number(value))}
                error={errors.device?.message}
              />

              <TextField
                label="면 수"
                name="surface"
                type="number"
                required
                placeholder="예: 1"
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

      {/* 위치 정보 */}
      <Card className="p-6">
        <FormSection title="위치 정보" description="버스정류장 위치 정보를 입력해주세요.">
          <FormGroup>
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                버스 정류장 <span className="text-red-500">*</span>
              </label>
              <AddressInput
                mode="busStop"
                name="bus_codes"
                value={addresses}
                onChange={(newAddresses) => {
                  // 버스 정류장의 경우 중복 제거
                  const uniqueAddresses = newAddresses.filter(
                    (addr, index, arr) =>
                      arr.findIndex((a) => a.legalCode === addr.legalCode) === index
                  )

                  setAddresses(uniqueAddresses)

                  // 버스 정류장인 경우 상태 관리
                  // 새로운 버스 코드 리스트 생성
                  const newBusCodesArray = uniqueAddresses.map((addr) => ({
                    bus_stop_code: addr.legalCode,
                  }))
                  setValue('bus_codes', newBusCodesArray)

                  // UI용 옵션 매핑 관리
                  const newBusStopOptionsMapping = { ...busStopOptionsMapping }

                  // 새로 추가된 정류장에 기본 옵션 추가
                  uniqueAddresses.forEach((addr) => {
                    if (!newBusStopOptionsMapping[addr.id]) {
                      newBusStopOptionsMapping[addr.id] = [
                        {
                          transmission_second: 10,
                          transmission_per_day: 100,
                          price: 0,
                          description: '',
                        },
                      ]
                    }
                  })

                  // 제거된 정류장의 옵션 삭제
                  Object.keys(newBusStopOptionsMapping).forEach((addressId) => {
                    if (!uniqueAddresses.find((addr) => addr.id === addressId)) {
                      delete newBusStopOptionsMapping[addressId]
                    }
                  })

                  updateBusStopOptions(newBusStopOptionsMapping)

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
                }}
                error={errors.bus_codes?.message || errors.location?.address?.message}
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
          description="버스정류장의 계약 기간과 가격 단위를 설정해주세요."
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

      {/* 버스 정류장별 옵션 */}
      {addresses.length > 0 && (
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

              {addresses.map((address, addressIndex) => {
                // type B는 첫 번째 정류장만 옵션 설정
                const isTypeB = watch('option_type') === 'type B'
                const shouldShowOptions = !isTypeB || addressIndex === 0

                return (
                  <div
                    key={`${address.id}-${addressIndex}`}
                    className={`mb-6 rounded-lg border p-4 ${
                      shouldShowOptions ? 'bg-gray-50' : 'bg-gray-100 opacity-75'
                    }`}
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900">
                          {address.address}
                          {isTypeB && addressIndex === 0 && (
                            <span className="ml-2 rounded bg-green-100 px-2 py-1 text-xs text-green-700">
                              공통 옵션 설정
                            </span>
                          )}
                          {isTypeB && addressIndex > 0 && (
                            <span className="ml-2 rounded bg-gray-100 px-2 py-1 text-xs text-gray-600">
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
                      <div className="rounded-md border border-gray-200 bg-gray-50 p-3">
                        <p className="text-center text-sm text-gray-600">
                          type B 모드: 첫 번째 정류장의 옵션이 이 정류장에도 적용됩니다.
                        </p>
                      </div>
                    )}

                    {/* 해당 정류장의 옵션 목록 (type B는 첫 번째만) */}
                    {shouldShowOptions &&
                      busStopOptionsMapping[address.id]?.map((option, optionIndex) => (
                        <div
                          key={optionIndex}
                          className="mb-4 rounded-lg border border-gray-200 bg-white p-4"
                        >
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
                                    [address.id]: newOptions,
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
                                newOptions[optionIndex].transmission_second =
                                  value === '' ? ('' as any) : Number(value)
                                updateBusStopOptions({
                                  ...busStopOptionsMapping,
                                  [address.id]: newOptions,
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
                                newOptions[optionIndex].transmission_per_day =
                                  value === '' ? ('' as any) : Number(value)
                                updateBusStopOptions({
                                  ...busStopOptionsMapping,
                                  [address.id]: newOptions,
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
                                newOptions[optionIndex].price =
                                  value === '' ? ('' as any) : Number(value)
                                updateBusStopOptions({
                                  ...busStopOptionsMapping,
                                  [address.id]: newOptions,
                                })
                              }}
                            />

                            <TextField
                              label="옵션 설명"
                              name={`busStop-${address.id}-option-${optionIndex}-description`}
                              value={option.description || ''}
                              onChange={(value) => {
                                const newOptions = [...busStopOptionsMapping[address.id]]
                                newOptions[optionIndex].description = value
                                updateBusStopOptions({
                                  ...busStopOptionsMapping,
                                  [address.id]: newOptions,
                                })
                              }}
                            />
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
                            const newOptions = [...(busStopOptionsMapping[address.id] || [])]
                            newOptions.push({
                              transmission_second: 10,
                              transmission_per_day: 100,
                              price: 0,
                              description: '',
                            })
                            updateBusStopOptions({
                              ...busStopOptionsMapping,
                              [address.id]: newOptions,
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

      {/* 상세 사양 */}
      <Card className="p-6">
        <FormSection title="상세 사양" description="버스정류장의 상세 사양을 입력해주세요.">
          <FormGroup>
            <div className="grid grid-cols-2 gap-4">
              <TextField
                label="화면 크기 (인치)"
                name="specifications.spec"
                placeholder="예: 55인치"
                value={watch('specifications.spec')}
                onChange={(value) => setValue('specifications.spec', value)}
              />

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
              placeholder="버스정류장에 대한 상세한 설명을 입력하세요"
              value={watch('description')}
              onChange={(value) => setValue('description', value)}
              rows={4}
            />
          </FormGroup>
        </FormSection>
      </Card>

      {/* 이미지 */}
      <Card className="p-6">
        <FormSection title="이미지" description="버스정류장 이미지를 업로드해주세요.">
          <FileUploadField
            label="버스정류장 이미지"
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
            버스정류장 등록
          </Button>
        )}
      </div>
    </form>
  )
}
