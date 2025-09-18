'use client'

import React, { useState, useEffect } from 'react'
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
} from '@/components/admin/form-fields'
import { LoadingButton, LoadingPage } from '@/components/admin/loading'
import { ErrorPage } from '@/components/admin/error'
import { useNotification } from '@/components/admin/notification'
import { ArrowLeft, Save } from 'lucide-react'

const mediaSchema = z.object({
  name: z.string().min(1, '매체명을 입력해주세요'),
  category: z.enum(['billboard', 'subway', 'busStop', 'apartment']),
  categoryId: z.string().min(1, '카테고리를 선택해주세요'),
  location: z.object({
    address: z.string().min(1, '주소를 입력해주세요'),
    district: z.string().optional(),
    city: z.string().optional(),
    lat: z.number().optional(),
    lng: z.number().optional(),
  }),
  price: z.number().min(0, '가격을 입력해주세요'),
  priceUnit: z.enum(['day', 'week', 'month']),
  availability: z.enum(['available', 'booked', 'maintenance']),
  specifications: z.object({
    width: z.number().optional(),
    height: z.number().optional(),
    resolution: z.string().optional(),
    format: z.string().optional(),
  }),
  impressions: z.number().optional(),
  exposureInfo: z.string().optional(),
  description: z.string().optional(),
  detailInfo: z.string().optional(),
  tags: z.array(z.string()).optional(),
})

type MediaFormData = z.infer<typeof mediaSchema>

interface MediaCategory {
  id: string
  name: string
  code: string
  priceMultiplier: number
  isActive: boolean
}

export default function MediaEditPage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const { addNotification } = useNotification()
  const [loading, setLoading] = useState(false)
  const [dataLoading, setDataLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [categories, setCategories] = useState<MediaCategory[]>([])
  const [imageFiles, setImageFiles] = useState<File[]>([])
  const [existingImages, setExistingImages] = useState<string[]>([])

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<MediaFormData>({
    resolver: zodResolver(mediaSchema),
  })

  useEffect(() => {
    fetchData()
  }, [params.id])

  const fetchData = async () => {
    try {
      setDataLoading(true)

      // 카테고리 목록 가져오기
      const categoriesResponse = await fetch('/api/admin/media-categories')
      if (categoriesResponse.ok) {
        const categoriesData = await categoriesResponse.json()
        setCategories(categoriesData.data || [])
      }

      // 매체 정보 가져오기
      const mediaResponse = await fetch(`/api/admin/media/${params.id}`)
      if (!mediaResponse.ok) {
        if (mediaResponse.status === 404) {
          throw new Error('매체를 찾을 수 없습니다.')
        }
        throw new Error('매체 정보를 불러오는데 실패했습니다.')
      }

      const mediaData = await mediaResponse.json()

      // 카테고리 ID 찾기
      const category = categories.find(cat => cat.name === mediaData.category)

      // 폼 데이터 설정
      reset({
        name: mediaData.name,
        category: mediaData.category,
        categoryId: category?.id || '',
        location: mediaData.location || {},
        price: mediaData.price,
        priceUnit: mediaData.priceUnit || 'month',
        availability: mediaData.availability || 'available',
        specifications: mediaData.specifications || {},
        impressions: mediaData.impressions,
        exposureInfo: mediaData.exposureInfo,
        description: mediaData.description,
        detailInfo: mediaData.detailInfo,
        tags: mediaData.tags || [],
      })

      // 기존 이미지 설정
      if (mediaData.images && mediaData.images.length > 0) {
        setExistingImages(mediaData.images)
      } else if (mediaData.imageUrl) {
        setExistingImages([mediaData.imageUrl])
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '오류가 발생했습니다.')
    } finally {
      setDataLoading(false)
    }
  }

  const onSubmit = async (data: MediaFormData) => {
    try {
      setLoading(true)

      // 이미지 처리 (실제 구현에서는 파일 업로드 API 사용)
      const newImageUrls = imageFiles.map(file => URL.createObjectURL(file))
      const allImages = [...existingImages, ...newImageUrls]

      const response = await fetch(`/api/admin/media/${params.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...data,
          imageUrl: allImages[0],
          images: allImages,
          status: 'active',
        }),
      })

      if (!response.ok) {
        throw new Error('매체 수정에 실패했습니다.')
      }

      addNotification({
        type: 'success',
        title: '매체가 수정되었습니다.',
        message: '매체 정보가 성공적으로 수정되었습니다.',
      })

      router.push(`/admin/media/${params.id}/view`)
    } catch (error) {
      addNotification({
        type: 'error',
        title: '수정 실패',
        message: error instanceof Error ? error.message : '매체 수정에 실패했습니다.',
      })
    } finally {
      setLoading(false)
    }
  }

  if (dataLoading) {
    return <LoadingPage message="매체 정보를 불러오는 중입니다..." />
  }

  if (error) {
    return (
      <ErrorPage
        statusCode={404}
        title={error}
        message="요청하신 매체 정보를 찾을 수 없습니다."
        onGoBack={() => router.back()}
        onGoHome={() => router.push('/admin/media')}
      />
    )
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
        <h1 className="text-2xl font-bold">매체 수정</h1>
        <p className="text-gray-500 mt-1">
          매체 정보를 수정할 수 있습니다.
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

              <div className="grid grid-cols-2 gap-4">
                <SelectField
                  label="매체 타입"
                  name="category"
                  required
                  options={[
                    { value: 'billboard', label: '전광판' },
                    { value: 'subway', label: '지하철' },
                    { value: 'busStop', label: '버스정류장' },
                    { value: 'apartment', label: '아파트' },
                  ]}
                  value={watch('category')}
                  onChange={(value) => setValue('category', value as any)}
                  error={errors.category?.message}
                />

                <SelectField
                  label="카테고리"
                  name="categoryId"
                  required
                  options={categories
                    .filter(cat => cat.isActive)
                    .map(cat => ({
                      value: cat.id,
                      label: cat.name,
                    }))}
                  placeholder="카테고리 선택"
                  value={watch('categoryId')}
                  onChange={(value) => setValue('categoryId', value)}
                  error={errors.categoryId?.message}
                />
              </div>

              <SelectField
                label="이용 가능 상태"
                name="availability"
                required
                options={[
                  { value: 'available', label: '이용 가능' },
                  { value: 'booked', label: '예약됨' },
                  { value: 'maintenance', label: '점검중' },
                ]}
                value={watch('availability')}
                onChange={(value) => setValue('availability', value as any)}
                error={errors.availability?.message}
              />
            </FormGroup>
          </FormSection>
        </Card>

        <Card className="p-6">
          <FormSection
            title="위치 정보"
            description="매체가 설치된 위치 정보를 입력해주세요."
          >
            <FormGroup>
              <TextField
                label="주소"
                name="location.address"
                required
                placeholder="전체 주소를 입력하세요"
                value={watch('location.address')}
                onChange={(value) => setValue('location.address', value)}
                error={errors.location?.address?.message}
              />

              <div className="grid grid-cols-2 gap-4">
                <TextField
                  label="구/군"
                  name="location.district"
                  placeholder="예: 강남구"
                  value={watch('location.district')}
                  onChange={(value) => setValue('location.district', value)}
                />

                <TextField
                  label="시/도"
                  name="location.city"
                  placeholder="예: 서울특별시"
                  value={watch('location.city')}
                  onChange={(value) => setValue('location.city', value)}
                />
              </div>
            </FormGroup>
          </FormSection>
        </Card>

        <Card className="p-6">
          <FormSection
            title="가격 정보"
            description="매체의 가격 정보를 설정해주세요."
          >
            <FormGroup>
              <div className="grid grid-cols-2 gap-4">
                <TextField
                  label="가격"
                  name="price"
                  type="number"
                  required
                  placeholder="0"
                  value={watch('price')?.toString()}
                  onChange={(value) => setValue('price', Number(value))}
                  error={errors.price?.message}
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
                  onChange={(value) => setValue('priceUnit', value as any)}
                  error={errors.priceUnit?.message}
                />
              </div>

              <TextField
                label="예상 노출 수"
                name="impressions"
                type="number"
                placeholder="예: 10000"
                value={watch('impressions')?.toString()}
                onChange={(value) => setValue('impressions', Number(value))}
                hint="일일 예상 노출 수를 입력하세요"
              />

              <TextField
                label="노출 정보"
                name="exposureInfo"
                placeholder="예: 20초 (1일 100회)"
                value={watch('exposureInfo')}
                onChange={(value) => setValue('exposureInfo', value)}
                hint="노출 시간 및 횟수 정보"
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
            {existingImages.length > 0 && (
              <div className="mb-4">
                <p className="text-sm font-medium text-gray-700 mb-2">기존 이미지</p>
                <div className="grid grid-cols-4 gap-2">
                  {existingImages.map((img, idx) => (
                    <div key={idx} className="aspect-video bg-gray-100 rounded overflow-hidden">
                      <img
                        src={img}
                        alt={`기존 이미지 ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <FileUploadField
              label="새 이미지 추가"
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
            disabled={loading}
          >
            취소
          </Button>
          {loading ? (
            <LoadingButton>수정 중...</LoadingButton>
          ) : (
            <Button
              type="submit"
              className="bg-purple-600 hover:bg-purple-700"
            >
              <Save className="w-4 h-4 mr-2" />
              매체 수정
            </Button>
          )}
        </div>
      </form>
    </div>
  )
}