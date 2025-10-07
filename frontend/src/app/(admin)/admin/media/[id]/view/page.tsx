'use client'

import React, { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  ArrowLeft,
  Edit,
  Trash2,
  MapPin,
  Calendar,
  Eye,
  DollarSign,
  Info,
  Image as ImageIcon,
} from 'lucide-react'
import { LoadingPage } from '@/app/admin/_source/components/loading'
import { ErrorPage } from '@/app/admin/_source/components/error'
import { useNotification } from '@/app/admin/_source/components/notification'

interface Media {
  id: string
  name: string
  category: 'billboard' | 'subway' | 'busStop' | 'apartment'
  location: {
    lat?: number
    lng?: number
    address: string
    district?: string
    city?: string
  }
  price: number
  priceUnit: 'day' | 'week' | 'month'
  availability: 'available' | 'booked' | 'maintenance'
  status: 'active' | 'inactive'
  imageUrl?: string
  specifications?: {
    width?: number
    height?: number
    resolution?: string
    format?: string
  }
  exposureInfo?: string
  rating?: number
  tags?: string[]
  description?: string
  detailInfo?: string
  images?: string[]
  createdAt: string
  updatedAt?: string
}

export default function MediaDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const { addNotification } = useNotification()
  const [media, setMedia] = useState<Media | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedImage, setSelectedImage] = useState(0)

  useEffect(() => {
    fetchMediaDetail()
  }, [id])

  const fetchMediaDetail = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/admin/media/${id}`)

      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('매체를 찾을 수 없습니다.')
        }
        throw new Error('매체 정보를 불러오는데 실패했습니다.')
      }

      const data = await response.json()
      setMedia(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : '오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!media || !confirm(`"${media.name}" 매체를 삭제하시겠습니까?`)) {
      return
    }

    try {
      const response = await fetch(`/api/admin/media/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error('매체 삭제에 실패했습니다.')
      }

      addNotification({
        type: 'success',
        title: '매체가 삭제되었습니다.',
        message: `"${media.name}" 매체가 성공적으로 삭제되었습니다.`,
      })

      router.push('/admin/media')
    } catch (err) {
      addNotification({
        type: 'error',
        title: '삭제 실패',
        message: err instanceof Error ? err.message : '매체 삭제에 실패했습니다.',
      })
    }
  }

  if (loading) {
    return <LoadingPage message="매체 정보를 불러오는 중입니다..." />
  }

  if (error || !media) {
    return (
      <ErrorPage
        statusCode={404}
        title={error || '매체를 찾을 수 없습니다'}
        message="요청하신 매체 정보를 찾을 수 없습니다."
        onGoBack={() => router.back()}
        onGoHome={() => router.push('/admin/media')}
      />
    )
  }

  const typeLabels: Record<string, string> = {
    digital: '디지털',
    outdoor: '옥외',
    transit: '대중교통',
    indoor: '실내',
  }

  const unitLabels: Record<string, string> = {
    day: '일',
    week: '주',
    month: '월',
  }

  const statusColors: Record<string, string> = {
    available: 'success',
    booked: 'secondary',
    maintenance: 'destructive',
  }

  const statusLabels: Record<string, string> = {
    available: '이용가능',
    booked: '예약됨',
    maintenance: '점검중',
  }

  const allImages = media.images && media.images.length > 0
    ? media.images
    : media.imageUrl
    ? [media.imageUrl]
    : []

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-6">
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          뒤로 가기
        </Button>

        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold">{media.name}</h1>
          </div>

          <div className="flex gap-2">
            <Button
              onClick={() => router.push(`/admin/media/${id}/edit`)}
              variant="outline"
            >
              <Edit className="w-4 h-4 mr-2" />
              수정
            </Button>
            <Button
              onClick={handleDelete}
              variant="destructive"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              삭제
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 이미지 갤러리 */}
        <div className="lg:col-span-2">
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">매체 이미지</h2>
            {allImages.length > 0 ? (
              <div className="space-y-4">
                <div className="aspect-video bg-gray-100 rounded-lg overflow-hidden">
                  <img
                    src={allImages[selectedImage]}
                    alt={`${media.name} - ${selectedImage + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
                {allImages.length > 1 && (
                  <div className="grid grid-cols-4 gap-2">
                    {allImages.map((img, idx) => (
                      <button
                        key={idx}
                        onClick={() => setSelectedImage(idx)}
                        className={`aspect-video bg-gray-100 rounded overflow-hidden border-2 ${
                          selectedImage === idx ? 'border-purple-600' : 'border-transparent'
                        }`}
                      >
                        <img
                          src={img}
                          alt={`${media.name} - ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="aspect-video bg-gray-100 rounded-lg flex items-center justify-center">
                <ImageIcon className="w-12 h-12 text-gray-400" />
              </div>
            )}
          </Card>

          <Card className="p-6 mt-6">
            <h2 className="text-lg font-semibold mb-4">상세 정보</h2>
            <div className="space-y-4">
              {media.description && (
                <div>
                  <h3 className="font-medium text-gray-700 mb-2">설명</h3>
                  <p className="text-gray-600">{media.description}</p>
                </div>
              )}

              {media.detailInfo && (
                <div>
                  <h3 className="font-medium text-gray-700 mb-2">추가 정보</h3>
                  <p className="text-gray-600">{media.detailInfo}</p>
                </div>
              )}

              {media.specifications && (
                <div>
                  <h3 className="font-medium text-gray-700 mb-2">사양</h3>
                  <dl className="grid grid-cols-2 gap-4">
                    {media.specifications.width && (
                      <div>
                        <dt className="text-sm text-gray-500">가로</dt>
                        <dd className="font-medium">{media.specifications.width}mm</dd>
                      </div>
                    )}
                    {media.specifications.height && (
                      <div>
                        <dt className="text-sm text-gray-500">세로</dt>
                        <dd className="font-medium">{media.specifications.height}mm</dd>
                      </div>
                    )}
                    {media.specifications.resolution && (
                      <div>
                        <dt className="text-sm text-gray-500">해상도</dt>
                        <dd className="font-medium">{media.specifications.resolution}</dd>
                      </div>
                    )}
                    {media.specifications.format && (
                      <div>
                        <dt className="text-sm text-gray-500">지원 형식</dt>
                        <dd className="font-medium">{media.specifications.format}</dd>
                      </div>
                    )}
                  </dl>
                </div>
              )}

              {media.tags && media.tags.length > 0 && (
                <div>
                  <h3 className="font-medium text-gray-700 mb-2">태그</h3>
                  <div className="flex flex-wrap gap-2">
                    {media.tags.map((tag, idx) => (
                      <Badge key={idx} variant="secondary">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* 우측 정보 패널 */}
        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">기본 정보</h2>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-gray-400 mt-0.5" />
                <div className="flex-1">
                  <p className="font-medium">{media.location.district || media.location.city}</p>
                  <p className="text-sm text-gray-500">{media.location.address}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <DollarSign className="w-5 h-5 text-gray-400" />
                <div className="flex-1">
                  <p className="font-medium">
                    {media.price.toLocaleString()}원/{unitLabels[media.priceUnit]}
                  </p>
                  <p className="text-sm text-gray-500">가격</p>
                </div>
              </div>

              {media.exposureInfo && (
                <div className="flex items-center gap-3">
                  <Info className="w-5 h-5 text-gray-400" />
                  <div className="flex-1">
                    <p className="font-medium">{media.exposureInfo}</p>
                    <p className="text-sm text-gray-500">노출 정보</p>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3">
                <Calendar className="w-5 h-5 text-gray-400" />
                <div className="flex-1">
                  <p className="font-medium">
                    {new Date(media.createdAt).toLocaleDateString()}
                  </p>
                  <p className="text-sm text-gray-500">등록일</p>
                </div>
              </div>

              {media.updatedAt && (
                <div className="flex items-center gap-3">
                  <Calendar className="w-5 h-5 text-gray-400" />
                  <div className="flex-1">
                    <p className="font-medium">
                      {new Date(media.updatedAt).toLocaleDateString()}
                    </p>
                    <p className="text-sm text-gray-500">수정일</p>
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}