'use client'

import React, { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { TextField, TextAreaField, FileUploadField, FormSection, FormGroup } from '../../../../_components/form-fields'
import { LoadingButton } from '../../../../_components/loading'
import { Save, X } from 'lucide-react'
import { useV1AdminsMediasOptionsCreateCreateMutation } from '@/generated/swagger/AdminsMediaOptions/AdminsMediaOptions.query'
import { useV1AdminsBusStopsSearchListQuery } from '@/generated/swagger/AdminsBusStop/AdminsBusStop.query'

import { busPackageSchema, type BusPackageFormData } from '../schemas/bus-package-schema'
import { useBusPackageCreate } from '../hooks/useBusPackageCreate'

export function BusPackageCreateForm() {
  const { createBusPackage, isLoading } = useBusPackageCreate()
  const [images, setImages] = useState<File[]>([])
  const [selectedOptions, setSelectedOptions] = useState<number[]>([])
  const [showNewOptionForm, setShowNewOptionForm] = useState(false)
  const [newOptionForm, setNewOptionForm] = useState({
    transmission_second: 10,
    transmission_per_day: 100,
    price: 50000,
    description: ''
  })
  const [selectedBusStops, setSelectedBusStops] = useState<{bus_stop_id: number, code: number, name: string}[]>([])
  const [busStopSearchForm, setBusStopSearchForm] = useState({
    search: ''
  })
  const [showBusStopSearch, setShowBusStopSearch] = useState(false)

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
      category: 'busPackage',
      description: '',
      address_description: '',
      start_at: '06:00:00',
      end_at: '22:00:00',
      period_value: 1,
      period_type: '개월',
      is_visible: true,
      bus_stop_items: [],
      option_ids: [],
    },
  })

  // 새 옵션 생성 (임시 - 실제로는 패키지 생성 후에 옵션 추가)
  const createOptionMutation = useV1AdminsMediasOptionsCreateCreateMutation({
    options: {
      onSuccess: (data) => {
        // 생성된 옵션을 선택된 옵션에 추가
        if (data && typeof data === 'object' && 'id' in data) {
          setSelectedOptions(prev => [...prev, data.id as number])
        }
        setShowNewOptionForm(false)
        setNewOptionForm({
          transmission_second: 10,
          transmission_per_day: 100,
          price: 50000,
          description: ''
        })
      },
      onError: (error) => {
        console.error('옵션 생성 실패:', error)
      },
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
      code: busStop.code
    }))
    setValue('bus_stop_items', busStopItems)
  }, [selectedBusStops, setValue])

  const handleCreateNewOption = async () => {
    // 임시 매체 ID로 옵션 생성 (실제로는 패키지 생성 후 옵션 연결)
    createOptionMutation.mutate({
      mediaId: 1, // 임시 ID
      data: {
        transmission_second: newOptionForm.transmission_second,
        transmission_per_day: newOptionForm.transmission_per_day,
        price: newOptionForm.price,
        description: newOptionForm.description,
      },
    })
  }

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

    await createBusPackage(data, images, selectedOptions)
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
                placeholder="예: 06:00:00"
                value={watch('start_at')}
                onChange={(value) => setValue('start_at', value)}
              />

              <TextField
                label="운영 종료 시간"
                name="end_at"
                placeholder="예: 22:00:00"
                value={watch('end_at')}
                onChange={(value) => setValue('end_at', value)}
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