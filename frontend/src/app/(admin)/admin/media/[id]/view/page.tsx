'use client'

import React, { useState, use } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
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
import { LoadingPage } from '../../../_components/loading'
import { ErrorPage } from '../../../_components/error'
import { useNotification } from '../../../_components/notification'
import { useAdminMediaData } from '../../_source/hooks/use-admin-media-data'
import { useV1AdminsMediasDeleteCreateMutation } from '@/generated/swagger/AdminsMedia/AdminsMedia.query'
import { BillboardDetail } from '../../_source/components/BillboardDetail'
import { BusDetail } from '../../_source/components/BusDetail'
import { BusPackageDetail } from '../../_source/components/BusPackageDetail'
import { ElevatorDetail } from '../../_source/components/ElevatorDetail'
import { ElevatorPackageDetail } from '../../_source/components/ElevatorPackageDetail'

export default function MediaDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const searchParams = useSearchParams()
  const { addNotification } = useNotification()
  const [selectedImage, setSelectedImage] = useState(0)

  // URL에서 매체 카테고리 가져오기
  const mediaCategory = searchParams.get('category') as
    | 'billboard'
    | 'bus'
    | 'bus_pkg'
    | 'elevator'
    | 'elevator_pkg'
    | null

  // Admin API 호출
  const {
    data: media,
    isLoading,
    error,
    refetch,
  } = useAdminMediaData({
    mediaId: id,
    mediaCategory: mediaCategory || undefined,
  })

  // 삭제 mutation
  const deleteMutation = useV1AdminsMediasDeleteCreateMutation({
    options: {
      onSuccess: () => {
        addNotification({
          type: 'success',
          title: '매체가 삭제되었습니다.',
          message: `"${media?.name}" 매체가 성공적으로 삭제되었습니다.`,
        })
        router.push('/admin/media')
      },
      onError: (error) => {
        addNotification({
          type: 'error',
          title: '삭제 실패',
          message: '매체 삭제에 실패했습니다.',
        })
      },
    },
  })

  const handleDelete = async () => {
    if (!media || !confirm(`"${media.name}" 매체를 삭제하시겠습니까?`)) {
      return
    }

    deleteMutation.mutate({
      data: {
        media_ids: [parseInt(id)],
      },
    })
  }

  if (isLoading) {
    return <LoadingPage message="매체 정보를 불러오는 중입니다..." />
  }

  if (error || !media) {
    return (
      <ErrorPage
        statusCode={404}
        title={error?.message || '매체를 찾을 수 없습니다'}
        message="요청하신 매체 정보를 찾을 수 없습니다."
        onGoBack={() => router.back()}
        onGoHome={() => router.push('/admin/media')}
      />
    )
  }

  // 카테고리 라벨
  const getCategoryLabel = (category: string | null) => {
    switch (category) {
      case 'billboard':
        return '전광판'
      case 'bus':
        return '버스 단일'
      case 'bus_pkg':
        return '버스 패키지'
      case 'elevator':
        return '엘리베이터 단일'
      case 'elevator_pkg':
        return '엘리베이터 패키지'
      default:
        return '알 수 없음'
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6">
        <Button variant="ghost" onClick={() => router.back()} className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          뒤로 가기
        </Button>

        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold">{media.name}</h1>
            <div className="mt-2 flex items-center gap-3">
              <Badge variant="outline">{getCategoryLabel(mediaCategory)}</Badge>
              <Badge
                variant={(media as any).is_visible ? 'default' : 'destructive'}
                className={(media as any).is_visible ? '' : 'text-white'}
              >
                {(media as any).is_visible ? '활성' : '비활성'}
              </Badge>
            </div>
            <p className="mt-2 text-gray-600">매체 ID: {id}</p>
          </div>

          <div className="flex gap-2">
            <Button
              onClick={() => router.push(`/admin/media/${id}/edit?category=${mediaCategory}`)}
              variant="outline"
            >
              <Edit className="mr-2 h-4 w-4" />
              수정
            </Button>
            <Button onClick={handleDelete} variant="destructive">
              <Trash2 className="mr-2 h-4 w-4" />
              삭제
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* 이미지 갤러리 */}
        <div className="lg:col-span-2">
          <Card className="p-6">
            <h2 className="mb-4 text-lg font-semibold">매체 이미지</h2>
            {(media as any).image_url && (media as any).image_url.length > 0 ? (
              <div className="space-y-4">
                <div className="aspect-video overflow-hidden rounded-lg bg-gray-100">
                  <img
                    src={(media as any).image_url[selectedImage]}
                    alt={`${media.name} - ${selectedImage + 1}`}
                    className="h-full w-full object-cover"
                  />
                </div>
                {(media as any).image_url.length > 1 && (
                  <div className="grid grid-cols-4 gap-2">
                    {(media as any).image_url.map((img: string, idx: number) => (
                      <button
                        key={idx}
                        onClick={() => setSelectedImage(idx)}
                        className={`aspect-video overflow-hidden rounded border-2 bg-gray-100 ${
                          selectedImage === idx ? 'border-purple-600' : 'border-transparent'
                        }`}
                      >
                        <img
                          src={img}
                          alt={`${media.name} - ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex aspect-video items-center justify-center rounded-lg bg-gray-100">
                <ImageIcon className="h-12 w-12 text-gray-400" />
                <div className="ml-4">
                  <p className="text-gray-600">이미지 없음</p>
                  <p className="text-sm text-gray-500">등록된 이미지가 없습니다.</p>
                </div>
              </div>
            )}
          </Card>

          <Card className="mt-6 p-6">
            <h2 className="mb-4 text-lg font-semibold">상세 정보</h2>
            <div className="space-y-6">
              <div>
                <h3 className="mb-3 border-b border-gray-200 pb-1 text-lg font-bold text-gray-800">
                  📋 매체명
                </h3>
                <p className="text-gray-600">{media.name}</p>
              </div>

              <div>
                <h3 className="mb-3 border-b border-gray-200 pb-1 text-lg font-bold text-gray-800">
                  🏷️ 카테고리
                </h3>
                <p className="text-gray-600">{getCategoryLabel(mediaCategory)}</p>
              </div>

              <div>
                <h3 className="mb-3 border-b border-gray-200 pb-1 text-lg font-bold text-gray-800">
                  📝 설명
                </h3>
                <p className="text-gray-600">
                  {(media as any).description || '설명 정보가 없습니다.'}
                </p>
              </div>

              <div>
                <h3 className="mb-3 border-b border-gray-200 pb-1 text-lg font-bold text-gray-800">
                  📌 SEO 타이틀
                </h3>
                <p className="text-gray-600">{(media as any).title || '제목 정보가 없습니다.'}</p>
              </div>

              <div>
                <h3 className="mb-3 border-b border-gray-200 pb-1 text-lg font-bold text-gray-800">
                  ⏰ 운영 시간
                </h3>
                <p className="text-gray-600">
                  {(media as any).start_at && (media as any).end_at
                    ? `${(media as any).start_at} ~ ${(media as any).end_at}`
                    : '운영 시간 정보가 없습니다.'}
                </p>
              </div>

              {/* 전광판 상세 정보 */}
              {mediaCategory === 'billboard' && <BillboardDetail media={media as any} />}

              {/* 버스 단일 상세 정보 */}
              {mediaCategory === 'bus' && <BusDetail media={media as any} />}

              {/* 버스 패키지 상세 정보 */}
              {mediaCategory === 'bus_pkg' && <BusPackageDetail media={media as any} />}

              {/* 엘리베이터 단일 상세 정보 */}
              {mediaCategory === 'elevator' && <ElevatorDetail media={media as any} />}

              {/* 엘리베이터 패키지 상세 정보 */}
              {mediaCategory === 'elevator_pkg' && <ElevatorPackageDetail media={media as any} />}

              {/* 운영 정보 */}
              <div>
                <h3 className="mb-3 border-b border-gray-200 pb-1 text-lg font-bold text-gray-800">
                  🎛️ 운영 정보
                </h3>
                <div className="space-y-1 text-gray-600">
                  {(media as any).period_value && (media as any).period_type && (
                    <p>
                      계약 기간: {(media as any).period_value} {(media as any).period_type}
                    </p>
                  )}
                  {(media as any).is_visible !== undefined && (
                    <p>노출 상태: {(media as any).is_visible ? '노출 중' : '숨김'}</p>
                  )}
                  {(media as any).address_description && (
                    <p>주소 설명: {(media as any).address_description}</p>
                  )}
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* 우측 정보 패널 */}
        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="mb-4 text-lg font-semibold">기본 정보</h2>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <Info className="mt-0.5 h-5 w-5 text-gray-400" />
                <div className="flex-1">
                  <p className="font-medium">매체 ID: {id}</p>
                  <p className="text-sm text-gray-500">매체 식별자</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Info className="h-5 w-5 text-gray-400" />
                <div className="flex-1">
                  <p className="font-medium">카테고리: {getCategoryLabel(mediaCategory)}</p>
                  <p className="text-sm text-gray-500">매체 유형</p>
                </div>
              </div>

              {(media as any).media_locations && (media as any).media_locations.length > 0 && (
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-5 w-5 text-gray-400" />
                  <div className="flex-1">
                    <p className="font-medium">위치 정보</p>
                    <div className="text-sm text-gray-500">
                      {(media as any).media_locations.map((location: any, idx: number) => (
                        <p key={idx}>
                          {location.city} {location.district} {location.town}
                        </p>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {(media as any).media_options && (media as any).media_options.length > 0 && (
                <div className="flex items-start gap-3">
                  <DollarSign className="mt-0.5 h-5 w-5 text-gray-400" />
                  <div className="flex-1">
                    <p className="font-medium">
                      {(media as any).bus_stop_items ? '가격 옵션' : '패키지 요금'}
                    </p>
                    <div className="space-y-2 text-sm text-gray-500">
                      {(media as any).media_options.slice(0, 2).map((option: any, idx: number) => (
                        <div
                          key={idx}
                          className={`rounded p-2 ${!(media as any).bus_stop_items ? 'border border-purple-200 bg-purple-50' : ''}`}
                        >
                          <p className="font-medium">
                            {option.transmission_second}초 × {option.transmission_per_day}회/일
                          </p>
                          <p
                            className={`font-bold ${!(media as any).bus_stop_items ? 'text-purple-700' : ''}`}
                          >
                            {option.price?.toLocaleString()}원
                          </p>
                          {option.bus_stop?.name && (
                            <p className="text-xs">정류장: {option.bus_stop.name}</p>
                          )}
                        </div>
                      ))}
                      {(media as any).media_options.length > 2 && (
                        <p>외 {(media as any).media_options.length - 2}개 옵션</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3">
                <Info className="h-5 w-5 text-gray-400" />
                <div className="flex-1">
                  <p className="font-medium">API 연동 상태</p>
                  <p className="text-sm text-green-600">성공적으로 연결됨</p>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
