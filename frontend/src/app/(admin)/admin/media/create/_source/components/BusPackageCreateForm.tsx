'use client'

import React, { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { TextField, TextAreaField, SelectField, FileUploadField, FormSection, FormGroup } from '../../../../_components/form-fields'
import { LoadingButton } from '../../../../_components/loading'
import { Save, X } from 'lucide-react'
import { AddressInput } from '@/components/AddressInput'
import { useV1AdminsBusStopsSearchListQuery } from '@/generated/swagger/AdminsBusStop/AdminsBusStop.query'

import { busPackageSchema, type BusPackageFormData } from '../schemas/bus-package-schema'
import { useBusPackageCreate } from '../hooks/useBusPackageCreate'

export function BusPackageCreateForm() {
  const { createBusPackage, isLoading } = useBusPackageCreate()
  const [images, setImages] = useState<File[]>([])
  const [selectedBusStops, setSelectedBusStops] = useState<{bus_stop_id: number, code: number, name: string}[]>([])
  const [busStopSearchForm, setBusStopSearchForm] = useState({
    search: ''
  })
  const [showBusStopSearch, setShowBusStopSearch] = useState(false)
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
  const [packageOptions, setPackageOptions] = useState<Array<{
    transmission_second: number
    transmission_per_day: number
    price: number
    description: string
    bus_stop_code?: number
  }>>([{
    transmission_second: 10,
    transmission_per_day: 100,
    price: 50000,
    description: ''
  }])

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<BusPackageFormData>({
    resolver: zodResolver(busPackageSchema),
    defaultValues: {
      name: '',
      title: '',
      description: '',
      address_description: '',
      start_at: '06:00:00',
      end_at: '22:00:00',
      period_value: 1,
      period_type: '개월',
      is_visible: true,
      shelter_type: '디지털쉘터',
      type: '디지털',
      orientation: '세로형',
      placement: '실외',
      device: 1,
      surface: 1,
      total_structure_count: 1,
      location: {},
      locations: [],
      coordinates: [],
      bus_stop_items: [],
      options: [{
        transmission_second: 10,
        transmission_per_day: 100,
        price: 50000,
        description: ''
      }],
    },
  })


  // 버스 정류소 검색
  const { 
    data: busStopsSearchResponse, 
    isLoading: busStopsLoading,
    refetch: refetchBusStops 
  } = useV1AdminsBusStopsSearchListQuery({
    variables: { 
      query: {
        search: busStopSearchForm.search || undefined,
        size: 50
      }
    },
    options: {
      enabled: showBusStopSearch && !!busStopSearchForm.search,
    }
  })

  // 선택된 정류소가 변경될 때 폼 데이터 업데이트
  useEffect(() => {
    const busStopItems = selectedBusStops.map(busStop => ({
      bus_stop_code: busStop.code
    }))
    setValue('bus_stop_items', busStopItems)
  }, [selectedBusStops, setValue])

  // 옵션이 변경될 때 폼 데이터 업데이트
  useEffect(() => {
    setValue('options', packageOptions)
  }, [packageOptions, setValue])

  const handleBusStopAdd = (busStop: {bus_stop_id: number, code: number, name: string}) => {
    if (!selectedBusStops.find(stop => stop.bus_stop_id === busStop.bus_stop_id)) {
      setSelectedBusStops(prev => [...prev, busStop])
    }
  }

  const handleBusStopRemove = (busStopId: number) => {
    setSelectedBusStops(prev => prev.filter(stop => stop.bus_stop_id !== busStopId))
  }

  const handleBusStopSearch = () => {
    refetchBusStops()
  }

  const onSubmit = async (data: BusPackageFormData) => {
    if (selectedBusStops.length === 0) {
      alert('최소 1개의 정류소를 선택해주세요.')
      return
    }

    if (!data.options || data.options.length === 0) {
      alert('최소 1개의 옵션이 필요합니다.')
      return
    }

    await createBusPackage(data, images)
  }

  return (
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
        <FormSection title="버스 패키지 전용 정보" description="버스 패키지의 특화된 정보를 입력해주세요.">
          <FormGroup>
            <div className="grid grid-cols-2 gap-4">
              <SelectField
                label="쉘터 타입"
                name="shelter_type"
                required
                options={[
                  { value: '스마트쉘터', label: '스마트쉘터' },
                  { value: '디지털쉘터', label: '디지털쉘터' },
                ]}
                value={watch('shelter_type')}
                onChange={(value) => setValue('shelter_type', value as '스마트쉘터' | '디지털쉘터')}
                error={errors.shelter_type?.message}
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
                onChange={(value) => setValue('device', Number(value))}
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
                onChange={(value) => setValue('surface', Number(value))}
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
                onChange={(value) => setValue('total_structure_count', Number(value))}
                error={errors.total_structure_count?.message}
                hint="총 구조물 개수"
              />
            </div>
          </FormGroup>
        </FormSection>
      </Card>

      {/* 위치 정보 */}
      <Card className="p-6">
        <FormSection title="위치 정보" description="버스 패키지가 커버하는 대표 위치를 설정해주세요.">
          <FormGroup>
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                대표 주소 <span className="text-red-500">*</span>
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

                  // locations 배열 업데이트 (주소 정보)
                  const newLocations = newAddresses.map((addr) => addr.address)
                  setValue('locations', newLocations)

                  // coordinates 배열 업데이트
                  const newCoordinates = newAddresses.map((addr) => ({
                    lat: addr.lat,
                    lon: addr.lon,
                    address: addr.address,
                  }))
                  setValue('coordinates', newCoordinates)
                }}
                maxAddresses={3}
                error={errors.locations?.message}
              />
            </div>

            {addresses.length > 0 && (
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
            )}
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
              <TextField
                label="운영 시작 시간"
                name="start_at"
                required
                placeholder="예: 06:00:00"
                value={watch('start_at')}
                onChange={(value) => setValue('start_at', value)}
                error={errors.start_at?.message}
                hint="HH:MM:SS 형식으로 입력하세요"
              />

              <TextField
                label="운영 종료 시간"
                name="end_at"
                required
                placeholder="예: 22:00:00"
                value={watch('end_at')}
                onChange={(value) => setValue('end_at', value)}
                error={errors.end_at?.message}
                hint="HH:MM:SS 형식으로 입력하세요"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <TextField
                label="계약 기간"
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
            {/* 현재 선택된 정류소 목록 */}
            <div className="mb-6">
              <p className="text-sm font-medium text-gray-700 mb-3">
                선택된 정류소 ({selectedBusStops.length}개)
              </p>
              {selectedBusStops.length > 0 ? (
                <div className="grid gap-2">
                  {selectedBusStops.map((busStop) => (
                    <div
                      key={busStop.bus_stop_id}
                      className="flex items-center justify-between p-3 border border-gray-200 rounded-lg bg-gray-50"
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
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 border-2 border-dashed border-gray-300 rounded-lg">
                  <p className="text-sm text-gray-500">선택된 정류소가 없습니다</p>
                  <p className="text-xs text-gray-400 mt-1">아래 검색을 통해 정류소를 추가해주세요</p>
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
                  className="w-full bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100"
                >
                  + 정류소 추가
                </Button>
              ) : (
                <div className="space-y-4 p-4 border border-blue-200 rounded-lg bg-blue-50">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium text-blue-800">정류소 검색</h4>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowBusStopSearch(false)}
                      className="text-blue-600"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                  
                  {/* 검색 폼 */}
                  <div className="space-y-3">
                    <input
                      type="text"
                      placeholder="정류소명으로 검색하세요 (예: 송도병원앞)"
                      value={busStopSearchForm.search}
                      onChange={(e) => setBusStopSearchForm(prev => ({ ...prev, search: e.target.value }))}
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
                      <p className="text-sm font-medium text-gray-700 mb-3">
                        검색 결과 ({busStopsSearchResponse.results?.length || 0}개)
                      </p>
                      {busStopsSearchResponse.results && busStopsSearchResponse.results.length > 0 ? (
                        <div className="max-h-60 overflow-y-auto space-y-2">
                          {busStopsSearchResponse.results.map((busStop: any) => {
                            const isSelected = selectedBusStops.find(stop => stop.bus_stop_id === busStop.bus_stop_id)
                            return (
                              <div
                                key={busStop.bus_stop_id}
                                className={`flex items-center justify-between p-3 border rounded-lg ${
                                  isSelected ? 'bg-green-50 border-green-200' : 'bg-white border-gray-200'
                                }`}
                              >
                                <div>
                                  <p className="text-sm font-medium text-gray-900">{busStop.bus_stop_name}</p>
                                  <p className="text-xs text-gray-500">
                                    코드: {busStop.bus_stop_code} | ID: {busStop.bus_stop_id}
                                  </p>
                                </div>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleBusStopAdd({
                                    bus_stop_id: busStop.bus_stop_id,
                                    code: parseInt(busStop.bus_stop_code),
                                    name: busStop.bus_stop_name
                                  })}
                                  disabled={!!isSelected}
                                  className={isSelected ? 'text-green-600 border-green-200' : ''}
                                >
                                  {isSelected ? '추가됨' : '추가'}
                                </Button>
                              </div>
                            )
                          })}
                        </div>
                      ) : (
                        <p className="text-sm text-gray-500 text-center py-4">검색 결과가 없습니다</p>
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
                    value={option.transmission_second.toString()}
                    onChange={(value) => {
                      const updatedOptions = [...packageOptions]
                      updatedOptions[index].transmission_second = Number(value)
                      setPackageOptions(updatedOptions)
                    }}
                  />

                  <TextField
                    label="하루 송출 횟수"
                    name={`transmission_per_day_${index}`}
                    type="number"
                    required
                    placeholder="예: 100"
                    value={option.transmission_per_day.toString()}
                    onChange={(value) => {
                      const updatedOptions = [...packageOptions]
                      updatedOptions[index].transmission_per_day = Number(value)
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
                    value={option.price.toString()}
                    onChange={(value) => {
                      const updatedOptions = [...packageOptions]
                      updatedOptions[index].price = Number(value)
                      setPackageOptions(updatedOptions)
                    }}
                  />

                  <TextField
                    label="옵션 설명"
                    name={`option_description_${index}`}
                    placeholder="예: 프라임 타임 옵션"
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
                  setPackageOptions([...packageOptions, {
                    transmission_second: 10,
                    transmission_per_day: 100,
                    price: 0,
                    description: ''
                  }])
                }}
                className="border-2 border-dashed border-gray-300 text-gray-600 hover:border-gray-400 hover:text-gray-700"
              >
                + 옵션 추가
              </Button>
            </div>
          </FormGroup>
        </FormSection>
      </Card>

      {/* 노출 설정 */}
      <Card className="p-6">
        <FormSection
          title="노출 설정"
          description="매체의 노출 상태를 설정할 수 있습니다."
        >
          <FormGroup>
            <div className="flex items-center justify-between">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  노출 상태
                </label>
                <p className="text-sm text-gray-500">
                  활성화하면 사용자에게 노출되고, 비활성화하면 숨겨집니다.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={watch('is_visible')}
                  onChange={(e) => setValue('is_visible', e.target.checked)}
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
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
          description="버스 패키지 이미지를 추가할 수 있습니다."
        >
          <FormGroup>
            <FileUploadField
              label="패키지 이미지"
              name="images"
              accept="image/*"
              multiple={true}
              maxSize={10}
              value={images}
              onChange={setImages}
              hint="최대 10MB, 여러 장 업로드 가능"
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
          <Button type="submit" className="bg-purple-600 hover:bg-purple-700">
            <Save className="mr-2 h-4 w-4" />
            버스 패키지 등록
          </Button>
        )}
      </div>
    </form>
  )
}