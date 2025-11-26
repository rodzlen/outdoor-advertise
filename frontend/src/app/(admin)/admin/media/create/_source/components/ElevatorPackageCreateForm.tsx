'use client'

import React, { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { TextField, TextAreaField, SelectField, FileUploadField, FormSection, FormGroup } from '../../../../_components/form-fields'
import { LoadingButton } from '../../../../_components/loading'
import { Save, X, Plus, Trash2 } from 'lucide-react'
import { AddressInput } from '@/components/AddressInput'

import { elevatorPackageSchema, type ElevatorPackageFormData } from '../schemas/elevator-package-schema'
import { useElevatorPackageCreate } from '../hooks/useElevatorPackageCreate'
import { ElevatorItemSelector } from './ElevatorItemSelector'

interface ElevatorItem {
  id: number
  name: string
  brand: string
  location: {
    city: string | null
    district: string | null
    town: string | null
  }
}

export function ElevatorPackageCreateForm() {
  const { createElevatorPackage, isLoading } = useElevatorPackageCreate()
  const [images, setImages] = useState<File[]>([])
  const [selectedElevatorItems, setSelectedElevatorItems] = useState<ElevatorItem[]>([])
  const [showElevatorSelector, setShowElevatorSelector] = useState(false)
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
  } = useForm({
    resolver: zodResolver(elevatorPackageSchema),
    defaultValues: {
      name: '',
      title: '',
      description: '',
      brand: '',
      region_description: '',
      spec: 32,
      resolution_width: 1080,
      resolution_height: 1920,
      start_at: '06:00:00',
      end_at: '23:00:00',
      period_value: 1,
      period_type: '개월',
      is_visible: true,
      location_address: '',
      location: {},
      coordinates: [],
      elevator_items: [],
      options: [{
        transmission_second: 10,
        transmission_per_day: 100,
        price: 50000,
        description: ''
      }],
    },
  })

  const watchedBrand = watch('brand')

  // 선택된 엘리베이터 아이템이 변경될 때 폼 데이터 업데이트
  useEffect(() => {
    const elevatorItemsForForm = selectedElevatorItems.map(item => ({ id: item.id }))
    setValue('elevator_items', elevatorItemsForForm)
  }, [selectedElevatorItems, setValue])

  // 옵션이 변경될 때 폼 데이터 업데이트
  useEffect(() => {
    setValue('options', packageOptions)
  }, [packageOptions, setValue])

  const onSubmit = async (data: any) => {
    if (selectedElevatorItems.length === 0) {
      alert('최소 1개의 엘리베이터를 선택해주세요.')
      return
    }

    if (!data.options || data.options.length === 0) {
      alert('최소 1개의 옵션이 필요합니다.')
      return
    }

    await createElevatorPackage(data, images)
  }

  const handleAddOption = () => {
    setPackageOptions(prev => [...prev, {
      transmission_second: 10,
      transmission_per_day: 100,
      price: 50000,
      description: ''
    }])
  }

  const handleRemoveOption = (index: number) => {
    setPackageOptions(prev => prev.filter((_, i) => i !== index))
  }

  const handleOptionChange = (index: number, field: string, value: string | number) => {
    setPackageOptions(prev => prev.map((option, i) => 
      i === index ? { ...option, [field]: value } : option
    ))
  }

  const handleElevatorItemsSelected = (items: ElevatorItem[]) => {
    setSelectedElevatorItems(items)
    setShowElevatorSelector(false)
  }

  const handleRemoveElevatorItem = (itemId: number) => {
    setSelectedElevatorItems(prev => prev.filter(item => item.id !== itemId))
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* 기본 정보 섹션 */}
      <Card className="p-6">
        <FormSection title="기본 정보">
          <FormGroup>
            <TextField
              label="패키지명"
              name="name"
              required
              placeholder="패키지명을 입력해주세요"
              value={watch('name')}
              onChange={(value) => setValue('name', value)}
              error={errors.name?.message}
            />
            <TextField
              label="SEO 타이틀"
              name="title"
              required
              placeholder="SEO 타이틀을 입력해주세요"
              value={watch('title')}
              onChange={(value) => setValue('title', value)}
              error={errors.title?.message}
            />
          </FormGroup>
          <TextAreaField
            label="설명"
            name="description"
            required
            placeholder="패키지 설명을 입력해주세요"
            value={watch('description')}
            onChange={(value) => setValue('description', value)}
            error={errors.description?.message}
            rows={3}
          />
          <TextField
            label="이미지 Alt 텍스트"
            name="image_alt"
            placeholder="이미지 설명을 입력해주세요 (선택사항)"
            value={watch('image_alt') || ''}
            onChange={(value) => setValue('image_alt', value)}
            error={errors.image_alt?.message}
          />
          <FileUploadField
            label="이미지 업로드"
            name="images"
            accept="image/*"
            multiple
            value={images}
            onChange={setImages}
          />
        </FormSection>
      </Card>

      {/* 엘리베이터 매체 정보 섹션 */}
      <Card className="p-6">
        <FormSection title="엘리베이터 매체 정보">
          <FormGroup>
            <TextField
              label="브랜드"
              name="brand"
              required
              placeholder="브랜드명을 입력해주세요"
              value={watch('brand')}
              onChange={(value) => setValue('brand', value)}
              error={errors.brand?.message}
            />
            <TextField
              label="지역 설명"
              name="region_description"
              placeholder="지역 설명을 입력해주세요 (선택사항)"
              value={watch('region_description') || ''}
              onChange={(value) => setValue('region_description', value)}
              error={errors.region_description?.message}
            />
          </FormGroup>
          <FormGroup>
            <TextField
              label="화면 크기 (인치)"
              name="spec"
              type="number"
              required
              placeholder="32"
              value={watch('spec').toString()}
              onChange={(value) => setValue('spec', parseInt(value) || 32)}
              error={errors.spec?.message}
            />
            <TextField
              label="가로 해상도"
              name="resolution_width"
              type="number"
              required
              placeholder="1080"
              value={watch('resolution_width').toString()}
              onChange={(value) => setValue('resolution_width', parseInt(value) || 1080)}
              error={errors.resolution_width?.message}
            />
            <TextField
              label="세로 해상도"
              name="resolution_height"
              type="number"
              required
              placeholder="1920"
              value={watch('resolution_height').toString()}
              onChange={(value) => setValue('resolution_height', parseInt(value) || 1920)}
              error={errors.resolution_height?.message}
            />
          </FormGroup>
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              위치 주소 <span className="text-red-500">*</span>
            </label>
            <AddressInput
              mode="address"
              value={addresses}
              onChange={(newAddresses) => {
                setAddresses(newAddresses)

                // 첫 번째 주소로 기본 폼 필드 업데이트
                if (newAddresses.length > 0) {
                  const firstAddress = newAddresses[0]
                  setValue('location_address', firstAddress.address) // API 요구사항
                  setValue('location.address', firstAddress.address)
                  setValue('location.district', firstAddress.region.sigungu)
                  setValue('location.city', firstAddress.region.sido)
                  setValue('location.lat', Number(firstAddress.lat))
                  setValue('location.lng', Number(firstAddress.lon))
                } else {
                  setValue('location_address', '') // API 요구사항
                  setValue('location.address', '')
                  setValue('location.district', '')
                  setValue('location.city', '')
                  setValue('location.lat', undefined)
                  setValue('location.lng', undefined)
                }

                // coordinates 배열 업데이트
                const newCoordinates = newAddresses.map((addr) => ({
                  lat: addr.lat,
                  lon: addr.lon,
                  address: addr.address,
                }))
                setValue('coordinates', newCoordinates)
              }}
              maxAddresses={3} // 엘리베이터 패키지는 최대 3개 주소
              error={errors.location_address?.message}
            />
          </div>

          {addresses.length > 0 && (
            <div className="mt-4 rounded-md bg-gray-50 p-4">
              <p className="text-sm text-gray-600">
                <strong>설정된 위치 정보</strong>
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
        </FormSection>
      </Card>

      {/* 운영 시간 섹션 */}
      <Card className="p-6">
        <FormSection title="운영 시간">
          <FormGroup>
            <div className="space-y-2">
              <label className="text-sm font-medium">시작 시간</label>
              <input
                type="time"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                value={watch('start_at')}
                onChange={(e) => setValue('start_at', e.target.value)}
              />
              {errors.start_at && <p className="text-sm text-red-500">{errors.start_at.message}</p>}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">종료 시간</label>
              <input
                type="time"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                value={watch('end_at')}
                onChange={(e) => setValue('end_at', e.target.value)}
              />
              {errors.end_at && <p className="text-sm text-red-500">{errors.end_at.message}</p>}
            </div>
          </FormGroup>
        </FormSection>
      </Card>

      {/* 계약 정보 섹션 */}
      <Card className="p-6">
        <FormSection title="계약 정보">
          <FormGroup>
            <TextField
              label="계약 기간"
              name="period_value"
              type="number"
              required
              placeholder="1"
              value={watch('period_value').toString()}
              onChange={(value) => setValue('period_value', parseInt(value) || 1)}
              error={errors.period_value?.message}
            />
            <SelectField
              label="기간 단위"
              name="period_type"
              required
              options={[
                { value: '개월', label: '개월' },
                { value: '주', label: '주' },
              ]}
              value={watch('period_type')}
              onChange={(value) => setValue('period_type', value as '개월' | '주')}
              error={errors.period_type?.message}
            />
          </FormGroup>
        </FormSection>
      </Card>

      {/* 엘리베이터 선택 섹션 */}
      <Card className="p-6">
        <FormSection title="엘리베이터 선택">
          <div className="space-y-4">
            {!watchedBrand ? (
              <div className="text-sm text-gray-500 bg-yellow-50 p-3 rounded-md">
                브랜드를 먼저 입력해주세요. 입력한 브랜드와 동일한 엘리베이터만 선택할 수 있습니다.
              </div>
            ) : (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowElevatorSelector(true)}
                  className="w-full sm:w-auto"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  {watchedBrand} 브랜드 엘리베이터 추가
                </Button>

                {selectedElevatorItems.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-gray-700">
                      선택된 엘리베이터 ({selectedElevatorItems.length}개)
                    </p>
                    <div className="space-y-2">
                      {selectedElevatorItems.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between p-3 bg-gray-50 rounded-md"
                        >
                          <div>
                            <p className="font-medium text-sm">{item.name}</p>
                            <p className="text-xs text-gray-500">
                              {item.location.city} {item.location.district} {item.location.town}
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveElevatorItem(item.id)}
                            className="text-red-500 hover:text-red-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedElevatorItems.length === 0 && (
                  <div className="text-sm text-red-500">
                    최소 1개의 엘리베이터를 선택해주세요.
                  </div>
                )}
              </>
            )}
          </div>
        </FormSection>
      </Card>

      {/* 옵션 설정 섹션 */}
      <Card className="p-6">
        <FormSection title="옵션 설정">
          <div className="space-y-4">
            {packageOptions.map((option, index) => (
              <div key={index} className="p-4 border rounded-md space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium">옵션 {index + 1}</h4>
                  {packageOptions.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveOption(index)}
                      className="text-red-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
                <FormGroup>
                  <TextField
                    label="송출 시간 (초)"
                    name={`option_${index}_transmission_second`}
                    type="number"
                    value={option.transmission_second.toString()}
                    onChange={(value) => handleOptionChange(index, 'transmission_second', parseInt(value) || 0)}
                  />
                  <TextField
                    label="하루 송출 횟수"
                    name={`option_${index}_transmission_per_day`}
                    type="number"
                    value={option.transmission_per_day.toString()}
                    onChange={(value) => handleOptionChange(index, 'transmission_per_day', parseInt(value) || 0)}
                  />
                  <TextField
                    label="가격 (원)"
                    name={`option_${index}_price`}
                    type="number"
                    value={option.price.toString()}
                    onChange={(value) => handleOptionChange(index, 'price', parseInt(value) || 0)}
                  />
                </FormGroup>
                <TextField
                  label="설명 (선택사항)"
                  name={`option_${index}_description`}
                  placeholder="옵션 설명"
                  value={option.description}
                  onChange={(value) => handleOptionChange(index, 'description', value)}
                />
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              onClick={handleAddOption}
              className="w-full sm:w-auto"
            >
              <Plus className="w-4 h-4 mr-2" />
              옵션 추가
            </Button>
          </div>
        </FormSection>
      </Card>

      {/* 제출 버튼 */}
      <div className="flex justify-end gap-4">
        <Button
          type="button"
          variant="outline"
          onClick={() => window.history.back()}
        >
          <X className="w-4 h-4 mr-2" />
          취소
        </Button>
        {isLoading ? (
          <LoadingButton>
            <Save className="w-4 h-4 mr-2" />
            패키지 생성 중...
          </LoadingButton>
        ) : (
          <Button 
            type="submit"
            disabled={selectedElevatorItems.length === 0}
          >
            <Save className="w-4 h-4 mr-2" />
            패키지 생성
          </Button>
        )}
      </div>

      {/* 엘리베이터 선택 모달 */}
      {showElevatorSelector && (
        <ElevatorItemSelector
          isOpen={showElevatorSelector}
          onClose={() => setShowElevatorSelector(false)}
          packageBrand={watchedBrand}
          existingItemIds={selectedElevatorItems.map(item => item.id)}
          onSelectItems={handleElevatorItemsSelected}
        />
      )}
    </form>
  )
}