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
            <div className="aspect-video bg-gray-100 rounded-lg flex items-center justify-center">
              <ImageIcon className="w-12 h-12 text-gray-400" />
              <div className="ml-4">
                <p className="text-gray-600">이미지 정보</p>
                <p className="text-sm text-gray-500">API 연동 후 표시 예정</p>
              </div>
            </div>
          </Card>

          <Card className="p-6 mt-6">
            <h2 className="text-lg font-semibold mb-4">상세 정보</h2>
            <div className="space-y-4">
              <div>
                <h3 className="font-medium text-gray-700 mb-2">매체명</h3>
                <p className="text-gray-600">{media.name}</p>
              </div>
              
              <div>
                <h3 className="font-medium text-gray-700 mb-2">카테고리</h3>
                <p className="text-gray-600">{getCategoryLabel(mediaCategory)}</p>
              </div>

              <div>
                <h3 className="font-medium text-gray-700 mb-2">설명</h3>
                <p className="text-gray-600">{(media as any).description || '설명 정보가 없습니다.'}</p>
              </div>
              
              <div>
                <h3 className="font-medium text-gray-700 mb-2">API 데이터 확인</h3>
                <p className="text-sm text-gray-500">API 호출 성공! 상세 필드 매핑은 추후 진행 예정</p>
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