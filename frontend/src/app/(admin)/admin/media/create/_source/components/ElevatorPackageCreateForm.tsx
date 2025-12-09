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
import { Save, X, Plus, Trash2 } from 'lucide-react'
import { AddressInput } from '@/app/campaign/enterprise/_source/components/steps/AddressInput'
import { useNotification } from '@/app/(admin)/admin/_components/notification'

import {
  elevatorPackageSchema,
  type ElevatorPackageFormData,
} from '../schemas/elevator-package-schema'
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
  const { addNotification } = useNotification()
  const [images, setImages] = useState<File[]>([])
  const [selectedElevatorItems, setSelectedElevatorItems] = useState<ElevatorItem[]>([])
  const [showElevatorSelector, setShowElevatorSelector] = useState(false)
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
    }>
  >([])

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    setFocus,
  } = useForm({
    resolver: zodResolver(elevatorPackageSchema) as any,
    defaultValues: {
      name: '',
      title: '',
      description: '',
      brand: '',
      region_description: '',
      spec: '' as any,
      resolution_width: '' as any,
      resolution_height: '' as any,
      start_at: '',
      end_at: '',
      period_value: '' as any,
      period_type: '개월',
      is_visible: true,
      location_address: '',
      location: {},
      locations: [],
      coordinates: [],
      elevator_items: [],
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
        selector = '[name="location_address"]'
      } else if (firstErrorField === 'location_address') {
        // 위치 정보 필드는 AddressInput 내부 input 찾기
        selector = '[name="location_address"]'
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

  const watchedBrand = watch('brand')

  // 선택된 엘리베이터 아이템이 변경될 때 폼 데이터 업데이트
  useEffect(() => {
    const elevatorItemsForForm = selectedElevatorItems.map((item) => ({ id: item.id }))
    setValue('elevator_items', elevatorItemsForForm as any)
  }, [selectedElevatorItems, setValue])

  // 옵션이 변경될 때 폼 데이터 업데이트
  useEffect(() => {
    setValue('options', packageOptions as any)
  }, [packageOptions, setValue])

  const onSubmit = async (data: any) => {
    try {
      if (selectedElevatorItems.length === 0) {
        addNotification({
          type: 'error',
          title: '엘리베이터 선택 필요',
          message: '최소 1개의 엘리베이터를 선택해주세요.',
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

      await createElevatorPackage(data, images)
    } catch (error) {
      console.error('엘리베이터 패키지 등록 오류:', error)
      addNotification({
        type: 'error',
        title: '등록 실패',
        message: '엘리베이터 패키지 등록 중 오류가 발생했습니다.',
      })
    }
  }

  const handleAddOption = () => {
    const newOptions = [
      ...packageOptions,
      {
        transmission_second: '' as any,
        transmission_per_day: '' as any,
        price: '' as any,
        description: '',
      },
    ]
    setPackageOptions(newOptions)
    setValue('options', newOptions as any) // React Hook Form에도 동기화
  }

  const handleRemoveOption = (index: number) => {
    const newOptions = packageOptions.filter((_, i) => i !== index)
    setPackageOptions(newOptions)
    setValue('options', newOptions as any) // React Hook Form에도 동기화
  }

  const handleOptionChange = (index: number, field: string, value: string | number) => {
    const newOptions = packageOptions.map((option, i) =>
      i === index ? { ...option, [field]: value } : option
    )
    setPackageOptions(newOptions)
    setValue('options', newOptions as any) // React Hook Form에도 동기화
  }

  const handleElevatorItemsSelected = (items: ElevatorItem[]) => {
    // 기존 ID 목록
    const existingIds = new Set(selectedElevatorItems.map((item) => item.id))

    // 새로 추가될 아이템들 (중복 제거)
    const newItems = items.filter((item) => !existingIds.has(item.id))

    // 기존 + 새로운 아이템
    setSelectedElevatorItems([...selectedElevatorItems, ...newItems])
    setShowElevatorSelector(false)
  }

  const handleRemoveElevatorItem = (itemId: number) => {
    setSelectedElevatorItems((prev) => prev.filter((item) => item.id !== itemId))
  }

  return (
    <form onSubmit={handleSubmit(onSubmit as any)} className="space-y-6">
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
            label="상세 설명"
            name="description"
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
            value={(watch as any)('image_alt') || ''}
            onChange={(value) => setValue('image_alt' as any, value)}
            error={(errors as any).image_alt?.message}
          />
          <FileUploadField
            label="이미지 업로드"
            name="images"
            accept="image/png,image/jpeg,image/jpg,image/webp"
            multiple
            maxSize={10}
            maxFiles={8} // 최대 8개
            currentTotal={0} // 생성시에는 기존 이미지 없음
            value={images}
            onChange={setImages}
            hint="PNG, JPEG, JPG, WEBP 형식 / 최대 10MB, 최대 8장 업로드 가능"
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
              value={watch('spec')?.toString() || ''}
              onChange={(value) => setValue('spec', value === '' ? ('' as any) : Number(value))}
              error={(errors as any).spec?.message}
            />
            <TextField
              label="가로 해상도"
              name="resolution_width"
              type="number"
              required
              placeholder="1080"
              value={watch('resolution_width')?.toString() || ''}
              onChange={(value) =>
                setValue('resolution_width', value === '' ? ('' as any) : Number(value))
              }
              error={(errors as any).resolution_width?.message}
            />
            <TextField
              label="세로 해상도"
              name="resolution_height"
              type="number"
              required
              placeholder="1920"
              value={watch('resolution_height').toString()}
              onChange={(value) =>
                setValue('resolution_height', value === '' ? ('' as any) : Number(value))
              }
              error={(errors as any).resolution_height?.message}
            />
          </FormGroup>
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              위치 주소 <span className="text-red-500">*</span>
            </label>
            <AddressInput
              name="location_address"
              value={addresses}
              onChange={(newAddresses) => {
                setAddresses(newAddresses)

                // 첫 번째 주소로 기본 폼 필드 업데이트
                if (newAddresses.length > 0) {
                  const firstAddress = newAddresses[0]
                  setValue('location_address', firstAddress.address) // API 요구사항
                  setValue('location.address' as any, firstAddress.address)
                  setValue('location.district' as any, firstAddress.district || '')
                  setValue('location.city' as any, firstAddress.city || '')
                  // Enterprise AddressInput은 좌표를 제공하지 않으므로 제거
                  setValue('location.lat' as any, undefined)
                  setValue('location.lng' as any, undefined)
                } else {
                  setValue('location_address', '') // API 요구사항
                  setValue('location.address' as any, '')
                  setValue('location.district' as any, '')
                  setValue('location.city' as any, '')
                  setValue('location.lat' as any, undefined)
                  setValue('location.lng' as any, undefined)
                }

                // locations 배열 업데이트 (주소 정보를 객체 형태로)
                const newLocations = newAddresses.map((addr) => ({
                  address: addr.address,
                }))
                setValue('locations', newLocations as any)

                // coordinates 배열 업데이트 - 좌표 정보 없이 주소만
                const newCoordinates = newAddresses.map((addr) => ({
                  lat: '0', // 더미 값
                  lon: '0', // 더미 값
                  address: addr.address,
                }))
                setValue('coordinates', newCoordinates as any)
              }}
              maxAddresses={3} // 엘리베이터 패키지는 최대 3개 주소
              error={errors.location_address?.message}
            />
          </div>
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
                name="start_at"
                className="w-full rounded-md border border-gray-300 px-3 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                value={watch('start_at')}
                onChange={(e) => setValue('start_at', e.target.value)}
              />
              {errors.start_at && <p className="text-sm text-red-500">{errors.start_at.message}</p>}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">종료 시간</label>
              <input
                type="time"
                name="end_at"
                className="w-full rounded-md border border-gray-300 px-3 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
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
              label="최소 계약 기간"
              name="period_value"
              type="number"
              required
              placeholder="1"
              value={watch('period_value')?.toString() || ''}
              onChange={(value) =>
                setValue('period_value', value === '' ? ('' as any) : Number(value))
              }
              error={(errors as any).period_value?.message}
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
              <div className="rounded-md bg-yellow-50 p-3 text-sm text-gray-500">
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
                  <Plus className="mr-2 h-4 w-4" />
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
                          className="flex items-center justify-between rounded-md bg-gray-50 p-3"
                        >
                          <div>
                            <p className="text-sm font-medium">{item.name}</p>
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
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedElevatorItems.length === 0 && (
                  <div className="text-sm text-red-500">최소 1개의 엘리베이터를 선택해주세요.</div>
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
            {packageOptions.length === 0 && (
              <div className="rounded-md bg-yellow-50 p-4 text-sm text-yellow-800">
                <p className="font-medium">옵션을 추가해주세요</p>
                <p className="mt-1">패키지에는 최소 1개 이상의 가격 옵션이 필요합니다.</p>
              </div>
            )}
            {packageOptions.map((option, index) => (
              <div key={index} className="space-y-4 rounded-md border p-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium">옵션 {index + 1}</h4>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemoveOption(index)}
                    className="text-red-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <FormGroup>
                  <TextField
                    label="송출 시간 (초)"
                    name={`option_${index}_transmission_second`}
                    type="number"
                    value={option.transmission_second.toString()}
                    onChange={(value) =>
                      handleOptionChange(
                        index,
                        'transmission_second',
                        value === '' ? ('' as any) : Number(value)
                      )
                    }
                    error={(errors as any).options?.[index]?.transmission_second?.message}
                  />
                  <TextField
                    label="하루 송출 횟수"
                    name={`option_${index}_transmission_per_day`}
                    type="number"
                    value={option.transmission_per_day.toString()}
                    onChange={(value) =>
                      handleOptionChange(
                        index,
                        'transmission_per_day',
                        value === '' ? ('' as any) : Number(value)
                      )
                    }
                    error={(errors as any).options?.[index]?.transmission_per_day?.message}
                  />
                  <TextField
                    label="가격 (원)"
                    name={`option_${index}_price`}
                    type="number"
                    value={option.price.toString()}
                    onChange={(value) =>
                      handleOptionChange(index, 'price', value === '' ? ('' as any) : Number(value))
                    }
                    error={(errors as any).options?.[index]?.price?.message}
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
              <Plus className="mr-2 h-4 w-4" />
              옵션 추가
            </Button>
          </div>
        </FormSection>
      </Card>

      {/* 제출 버튼 */}
      <div className="flex justify-end gap-4">
        <Button type="button" variant="outline" onClick={() => window.history.back()}>
          <X className="mr-2 h-4 w-4" />
          취소
        </Button>
        {isLoading ? (
          <LoadingButton>
            <Save className="mr-2 h-4 w-4" />
            패키지 생성 중...
          </LoadingButton>
        ) : (
          <Button type="submit" disabled={selectedElevatorItems.length === 0 || isLoading}>
            <Save className="mr-2 h-4 w-4" />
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
          existingItemIds={selectedElevatorItems.map((item) => item.id)}
          onSelectItems={handleElevatorItemsSelected}
        />
      )}
    </form>
  )
}
