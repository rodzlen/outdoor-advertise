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

export default function MediaDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const searchParams = useSearchParams()
  const { addNotification } = useNotification()
  const [selectedImage, setSelectedImage] = useState(0)

  // URL에서 매체 카테고리 가져오기
  const mediaCategory = searchParams.get('category') as 'billboard' | 'bus' | 'bus_pkg' | 'elevator' | 'elevator_pkg' | null

  // Admin API 호출
  const { data: media, isLoading, error, refetch } = useAdminMediaData({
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
      case 'billboard': return '전광판'
      case 'bus': return '버스 단일'
      case 'bus_pkg': return '버스 패키지'
      case 'elevator': return '엘리베이터 단일'
      case 'elevator_pkg': return '엘리베이터 패키지'
      default: return '알 수 없음'
    }
  }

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
            <div className="mt-2 flex items-center gap-3">
              <Badge variant="outline">{getCategoryLabel(mediaCategory)}</Badge>
              <Badge variant="default">활성</Badge>
            </div>
            <p className="mt-2 text-gray-600">매체 ID: {id}</p>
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
            {(media as any).image_url && (media as any).image_url.length > 0 ? (
              <div className="space-y-4">
                <div className="aspect-video bg-gray-100 rounded-lg overflow-hidden">
                  <img
                    src={(media as any).image_url[selectedImage]}
                    alt={`${media.name} - ${selectedImage + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
                {(media as any).image_url.length > 1 && (
                  <div className="grid grid-cols-4 gap-2">
                    {(media as any).image_url.map((img: string, idx: number) => (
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
                <div className="ml-4">
                  <p className="text-gray-600">이미지 없음</p>
                  <p className="text-sm text-gray-500">등록된 이미지가 없습니다.</p>
                </div>
              </div>
            )}
          </Card>

          <Card className="p-6 mt-6">
            <h2 className="text-lg font-semibold mb-4">상세 정보</h2>
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-bold text-gray-800 mb-3 border-b border-gray-200 pb-1">📋 매체명</h3>
                <p className="text-gray-600">{media.name}</p>
              </div>
              
              <div>
                <h3 className="text-lg font-bold text-gray-800 mb-3 border-b border-gray-200 pb-1">🏷️ 카테고리</h3>
                <p className="text-gray-600">{getCategoryLabel(mediaCategory)}</p>
              </div>

              <div>
                <h3 className="text-lg font-bold text-gray-800 mb-3 border-b border-gray-200 pb-1">📝 설명</h3>
                <p className="text-gray-600">{(media as any).description || '설명 정보가 없습니다.'}</p>
              </div>
              
              <div>
                <h3 className="text-lg font-bold text-gray-800 mb-3 border-b border-gray-200 pb-1">📌 제목</h3>
                <p className="text-gray-600">{(media as any).title || '제목 정보가 없습니다.'}</p>
              </div>

              <div>
                <h3 className="text-lg font-bold text-gray-800 mb-3 border-b border-gray-200 pb-1">⏰ 운영 시간</h3>
                <p className="text-gray-600">
                  {(media as any).start_at && (media as any).end_at 
                    ? `${(media as any).start_at} ~ ${(media as any).end_at}`
                    : '운영 시간 정보가 없습니다.'
                  }
                </p>
              </div>

              <div>
                <h3 className="text-lg font-bold text-gray-800 mb-3 border-b border-gray-200 pb-1">⚙️ 사양 정보</h3>
                <div className="text-gray-600 space-y-1">
                  {/* 전광판 사양 정보 */}
                  {(media as any).width && (media as any).height && (
                    <p>크기: {(media as any).width}m × {(media as any).height}m</p>
                  )}
                  {(media as any).pixel_weight && (media as any).pixel_height && (
                    <p>해상도: {(media as any).pixel_weight} × {(media as any).pixel_height}</p>
                  )}
                  {(media as any).device_amount && (
                    <p>기기 수: {(media as any).device_amount}개</p>
                  )}
                  {(media as any).surface_amount && (
                    <p>면 수: {(media as any).surface_amount}개</p>
                  )}

                  {/* 버스 사양 정보 */}
                  {(media as any).type && (
                    <p>타입: {(media as any).type}</p>
                  )}
                  {(media as any).spec && (
                    <p>스펙: {(media as any).spec}</p>
                  )}
                  {(media as any).resolution && (
                    <p>해상도: {(media as any).resolution}</p>
                  )}
                  {(media as any).device && (
                    <p>기기 수: {(media as any).device}개</p>
                  )}
                  {(media as any).surface && (
                    <p>면 수: {(media as any).surface}개</p>
                  )}
                  {(media as any).total_structure_count && (
                    <p>총 구조물 수: {(media as any).total_structure_count}개</p>
                  )}
                </div>
              </div>

              {/* 버스 단일 - 정류장 정보 */}
              {(media as any).bus_stop_items && (media as any).bus_stop_items.length > 0 && (
                <div>
                  <h3 className="text-lg font-bold text-gray-800 mb-3 border-b border-gray-200 pb-1">🚌 정류장 정보</h3>
                  <div className="text-gray-600 space-y-2">
                    {(media as any).bus_stop_items.map((stop: any, idx: number) => (
                      <div key={idx} className="p-3 bg-gray-50 rounded-lg">
                        <p className="font-medium">{stop.bus_stop_name}</p>
                        <p className="text-sm">정류장 코드: {stop.bus_stop_code}</p>
                        <p className="text-sm">좌표: {stop.lat}, {stop.lon}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 버스 패키지 - 패키지 정보 */}
              {(media as any).media_options && (media as any).media_options.length > 0 && !((media as any).bus_stop_items) && mediaCategory === 'bus_pkg' && (
                <div>
                  <h3 className="text-lg font-bold text-gray-800 mb-3 border-b border-gray-200 pb-1">📦 패키지 구성</h3>
                  <div className="text-gray-600 space-y-3">
                    <div className="p-3 bg-blue-50 rounded-lg border-l-4 border-blue-500">
                      <p className="font-medium text-blue-800">📦 패키지 상품</p>
                      <p className="text-sm text-blue-600">여러 정류장을 묶은 통합 광고 상품입니다</p>
                    </div>
                    
                    <div className="space-y-2">
                      <p className="font-medium">포함 지역:</p>
                      <p className="text-sm bg-gray-50 p-2 rounded">
                        {(media as any).name?.includes('홍대') && (media as any).name?.includes('합정') 
                          ? '🎯 홍대입구역 + 합정역 (MZ세대 핫플레이스)'
                          : '복수 지역 통합 광고'
                        }
                      </p>
                    </div>

                    <div className="space-y-2">
                      <p className="font-medium">광고 옵션:</p>
                      {(media as any).media_options.map((option: any, idx: number) => (
                        <div key={idx} className="p-3 bg-gray-50 rounded-lg">
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <p className="font-medium">{option.transmission_second}초 노출</p>
                              <p className="text-sm">하루 {option.transmission_per_day}회 송출</p>
                              {option.description && (
                                <p className="text-sm text-gray-500 mt-1">{option.description}</p>
                              )}
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-purple-600">
                                {option.price?.toLocaleString()}원
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 운영 정보 */}
              <div>
                <h3 className="text-lg font-bold text-gray-800 mb-3 border-b border-gray-200 pb-1">🎛️ 운영 정보</h3>
                <div className="text-gray-600 space-y-1">
                  {(media as any).period_value && (media as any).period_type && (
                    <p>계약 기간: {(media as any).period_value} {(media as any).period_type}</p>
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
            <h2 className="text-lg font-semibold mb-4">기본 정보</h2>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <Info className="w-5 h-5 text-gray-400 mt-0.5" />
                <div className="flex-1">
                  <p className="font-medium">매체 ID: {id}</p>
                  <p className="text-sm text-gray-500">매체 식별자</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Info className="w-5 h-5 text-gray-400" />
                <div className="flex-1">
                  <p className="font-medium">카테고리: {getCategoryLabel(mediaCategory)}</p>
                  <p className="text-sm text-gray-500">매체 유형</p>
                </div>
              </div>

              {(media as any).media_locations && (media as any).media_locations.length > 0 && (
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-gray-400 mt-0.5" />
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
                  <DollarSign className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div className="flex-1">
                    <p className="font-medium">
                      {(media as any).bus_stop_items ? '가격 옵션' : '패키지 요금'}
                    </p>
                    <div className="text-sm text-gray-500 space-y-2">
                      {(media as any).media_options.slice(0, 2).map((option: any, idx: number) => (
                        <div key={idx} className={`p-2 rounded ${!(media as any).bus_stop_items ? 'bg-purple-50 border border-purple-200' : ''}`}>
                          <p className="font-medium">
                            {option.transmission_second}초 × {option.transmission_per_day}회/일
                          </p>
                          <p className={`font-bold ${!(media as any).bus_stop_items ? 'text-purple-700' : ''}`}>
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
                <Info className="w-5 h-5 text-gray-400" />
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