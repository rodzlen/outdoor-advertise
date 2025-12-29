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
import { Save, X } from 'lucide-react'
import { AddressInput } from '@/app/campaign/enterprise/_source/components/steps/AddressInput'
import { useV1AdminsBusStopsSearchListQuery } from '@/generated/swagger/AdminsBusStop/AdminsBusStop.query'
import { useNotification } from '@/app/(admin)/admin/_components/notification'

import { busPackageSchema, type BusPackageFormData } from '../schemas/bus-package-schema'
import { useBusPackageCreate } from '../hooks/useBusPackageCreate'

export function BusPackageCreateForm() {
  const { createBusPackage, isLoading } = useBusPackageCreate()
  const { addNotification } = useNotification()
  const [images, setImages] = useState<File[]>([])
  const [selectedBusStops, setSelectedBusStops] = useState<
    { bus_stop_id: number; code: string; name: string }[]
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
  const [packageOptions, setPackageOptions] = useState<
    Array<{
      transmission_second: number
      transmission_per_day: number
      price: number
      description: string
      bus_stop_code?: string
    }>
  >([])

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    setFocus,
  } = useForm<BusPackageFormData>({
    resolver: zodResolver(busPackageSchema) as any,
    defaultValues: {
      name: '',
      title: '',
      description: '',
      address_description: '',
      start_at: '',
      end_at: '',
      period_value: '' as any,
      period_type: '개월',
      is_visible: true,
      option_type: 'type A',
      type: '',
      orientation: '',
      placement: '',
      device: '' as any,
      surface: '' as any,
      total_structure_count: '' as any,
      location: {},
      locations: [],
      coordinates: [],
      bus_stop_items: [],
      options: [],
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
          selector = `[name="${field}_${index}"]`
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

  // 선택된 정류소가 변경될 때 폼 데이터 업데이트
  useEffect(() => {
    const busStopItems = selectedBusStops.map((busStop) => ({
      bus_stop_code: busStop.code,
    }))
    setValue('bus_stop_items', busStopItems)
  }, [selectedBusStops, setValue])

  // 옵션이 변경될 때 폼 데이터 업데이트
  useEffect(() => {
    setValue('options', packageOptions as any)
  }, [packageOptions, setValue])

  const handleBusStopAdd = (busStop: { bus_stop_id: number; code: string; name: string }) => {
    if (!selectedBusStops.find((stop) => stop.bus_stop_id === busStop.bus_stop_id)) {
      setSelectedBusStops((prev) => [...prev, busStop])
    }
  }

  const handleBusStopRemove = (busStopId: number) => {
    setSelectedBusStops((prev) => prev.filter((stop) => stop.bus_stop_id !== busStopId))
  }

  const handleBusStopSearch = () => {
    refetchBusStops()
  }

  const onSubmit = async (data: BusPackageFormData) => {
    try {
      if (selectedBusStops.length === 0) {
        addNotification({
          type: 'error',
          title: '정류소 선택 필요',
          message: '최소 1개의 정류소를 선택해주세요.',
        })
        return
      }

      if (!data.options || data.options.length === 0) {
        addNotification({
          type: 'error',
          title: '옵션 정보 필요',
          message: '최소 1개의 옵션이 필요합니다.',
        })
        return
      }

      await createBusPackage(data, images)
    } catch (error) {
      console.error('버스 패키지 등록 오류:', error)
      addNotification({
        type: 'error',
        title: '등록 실패',
        message: '버스 패키지 등록 중 오류가 발생했습니다.',
      })
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit as any)} className="space-y-6">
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
              required
              placeholder="버스 패키지에 대한 상세한 설명을 입력하세요"
              value={watch('description')}
              onChange={(value) => setValue('description', value)}
              error={errors.description?.message}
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

      {/* 버스 패키지 전용 정보 */}
      <Card className="p-6">
        <FormSection
          title="버스 패키지 전용 정보"
          description="버스 패키지의 특화된 정보를 입력해주세요."
        >
          <FormGroup>
            <div className="grid grid-cols-2 gap-4">
              <SelectField
                label="옵션 방식"
                name="option_type"
                required
                options={[
                  { value: 'type A', label: 'type A (정류장별 개별 옵션)' },
                  { value: 'type B', label: 'type B (공통 옵션)' },
                ]}
                value={watch('option_type')}
                onChange={(value) => setValue('option_type', value as 'type A' | 'type B')}
                error={errors.option_type?.message}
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
            </div>

            <div className="grid grid-cols-2 gap-4">
              <SelectField
                label="방향"
                name="orientation"
                required
                options={[
                  { value: '가로형', label: '가로형' },
                  { value: '세로형', label: '세로형' },
                ]}
                value={watch('orientation')}
                onChange={(value) => setValue('orientation', value)}
                error={errors.orientation?.message}
              />

              <SelectField
                label="설치위치"
                name="placement"
                required
                options={[
                  { value: '실내', label: '실내' },
                  { value: '실외', label: '실외' },
                ]}
                value={watch('placement')}
                onChange={(value) => setValue('placement', value)}
                error={errors.placement?.message}
              />
            </div>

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
                hint="설치된 기기의 개수"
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
                hint="버스 패키지 면의 개수"
              />

              <TextField
                label="총 구조물 수"
                name="total_structure_count"
                type="number"
                required
                placeholder="예: 1"
                value={watch('total_structure_count')?.toString() || ''}
                onChange={(value) =>
                  setValue('total_structure_count', value === '' ? ('' as any) : Number(value))
                }
                error={errors.total_structure_count?.message}
                hint="총 구조물 개수"
              />
            </div>
          </FormGroup>
        </FormSection>
      </Card>

      {/* 위치 정보 */}
      <Card className="p-6">
        <FormSection
          title="위치 정보"
          description="버스 패키지가 커버하는 대표 위치를 설정해주세요."
        >
          <FormGroup>
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                대표 주소 <span className="text-red-500">*</span>
              </label>
              <AddressInput
                name="locations"
                value={addresses}
                onChange={(newAddresses) => {
                  setAddresses(newAddresses)

                  // 첫 번째 주소로 기본 폼 필드 업데이트
                  if (newAddresses.length > 0) {
                    const firstAddress = newAddresses[0]
                    setValue('location.address' as any, firstAddress.address)
                    setValue('location.district' as any, firstAddress.district || '')
                    setValue('location.city' as any, firstAddress.city || '')
                  } else {
                    setValue('location.address' as any, '')
                    setValue('location.district' as any, '')
                    setValue('location.city' as any, '')
                    setValue('location.lat' as any, undefined)
                    setValue('location.lng' as any, undefined)
                  }

                  // locations 배열 업데이트 (주소 정보를 객체 형태로)
                  const newLocations = newAddresses.map((addr) => ({ address: addr.address }))
                  setValue('locations', newLocations as any)
                }}
                maxAddresses={3}
                error={errors.locations?.message}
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

      {/* 정류소 관리 */}
      <Card className="p-6">
        <FormSection
          title="정류소 관리"
          description="패키지에 포함될 버스 정류소를 관리할 수 있습니다."
        >
          <FormGroup>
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
              {errors.bus_stop_items && (
                <p className="mt-1 text-sm text-red-600">{errors.bus_stop_items.message}</p>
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

      {/* 상세 사양 */}
      <Card className="p-6">
        <FormSection title="상세 사양" description="버스 패키지의 상세 사양을 입력해주세요.">
          <FormGroup>
            <div className="grid grid-cols-2 gap-4">
              <TextField
                label="화면 크기"
                name="spec"
                placeholder="예: 55인치"
                value={watch('spec')}
                onChange={(value) => setValue('spec', value)}
                error={errors.spec?.message}
                hint="최대 50자"
              />

              <TextField
                label="해상도"
                name="resolution"
                placeholder="예: 1920x1080"
                value={watch('resolution')}
                onChange={(value) => setValue('resolution', value)}
                error={errors.resolution?.message}
                hint="최대 50자"
              />
            </div>

            <TextField
              label="이미지 대체 텍스트"
              name="image_alt"
              placeholder="이미지에 대한 설명을 입력하세요"
              value={watch('image_alt')}
              onChange={(value) => setValue('image_alt', value)}
              error={errors.image_alt?.message}
              hint="접근성을 위한 이미지 설명 (최대 100자)"
            />
          </FormGroup>
        </FormSection>
      </Card>

      {/* 옵션 정보 */}
      <Card className="p-6">
        <FormSection
          title="옵션 정보"
          description="버스 패키지의 송출 및 가격 정보를 설정해주세요. 여러 옵션을 추가할 수 있습니다."
        >
          <FormGroup>
            {/* 옵션 목록 */}
            {packageOptions.map((option, index) => (
              <div key={index} className="mb-4 rounded-lg border border-gray-200 p-4">
                <div className="mb-4 flex items-center justify-between">
                  <h4 className="font-medium text-gray-900">옵션 {index + 1}</h4>
                  {packageOptions.length > 1 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const updatedOptions = packageOptions.filter((_, i) => i !== index)
                        setPackageOptions(updatedOptions)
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
                    value={option.transmission_second?.toString() || ''}
                    onChange={(value) => {
                      const updatedOptions = [...packageOptions]
                      updatedOptions[index].transmission_second =
                        value === '' ? ('' as any) : Number(value)
                      setPackageOptions(updatedOptions)
                    }}
                  />

                  <TextField
                    label="하루 송출 횟수"
                    name={`transmission_per_day_${index}`}
                    type="number"
                    required
                    placeholder="예: 100"
                    value={option.transmission_per_day?.toString() || ''}
                    onChange={(value) => {
                      const updatedOptions = [...packageOptions]
                      updatedOptions[index].transmission_per_day =
                        value === '' ? ('' as any) : Number(value)
                      setPackageOptions(updatedOptions)
                    }}
                  />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-4">
                  <TextField
                    label="옵션 가격"
                    name={`option_price_${index}`}
                    type="number"
                    required
                    placeholder="0"
                    value={option.price?.toString() || ''}
                    onChange={(value) => {
                      const updatedOptions = [...packageOptions]
                      updatedOptions[index].price = value === '' ? ('' as any) : Number(value)
                      setPackageOptions(updatedOptions)
                    }}
                  />

                  <TextField
                    label="옵션 설명"
                    name={`option_description_${index}`}
                    value={option.description}
                    onChange={(value) => {
                      const updatedOptions = [...packageOptions]
                      updatedOptions[index].description = value
                      setPackageOptions(updatedOptions)
                    }}
                    hint="옵션에 대한 추가 설명 (최대 50자)"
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
                  setPackageOptions([
                    ...packageOptions,
                    {
                      transmission_second: '' as any,
                      transmission_per_day: '' as any,
                      price: '' as any,
                      description: '',
                    },
                  ])
                }}
                className="border-2 border-dashed border-gray-300 text-gray-600 hover:border-gray-400 hover:text-gray-700"
              >
                + 옵션 추가
              </Button>
            </div>
          </FormGroup>
        </FormSection>
      </Card>

      {/* 이미지 관리 */}
      <Card className="p-6">
        <FormSection title="이미지 관리" description="버스 패키지 이미지를 추가할 수 있습니다.">
          <FormGroup>
            <FileUploadField
              label="패키지 이미지"
              name="images"
              accept="image/png,image/jpeg,image/jpg,image/webp"
              multiple={true}
              maxSize={10}
              maxFiles={8} // 최대 8개
              currentTotal={0} // 생성시에는 기존 이미지 없음
              value={images}
              onChange={setImages}
              hint="PNG, JPEG, JPG, WEBP 형식 / 최대 10MB, 최대 8장 업로드 가능"
            />
          </FormGroup>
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
            버스 패키지 등록
          </Button>
        )}
      </div>
    </form>
  )
}
