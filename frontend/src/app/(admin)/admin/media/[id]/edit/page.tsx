'use client'

import React, { use } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { LoadingPage } from '../../../_components/loading'
import { ErrorPage } from '../../../_components/error'
import { useAdminMediaData } from '../../_source/hooks/use-admin-media-data'
import { BillboardEditForm } from '../../_source/components/BillboardEditForm'
import { ElevatorEditForm } from '../../_source/components/ElevatorEditForm'
import { ElevatorPackageEditForm } from '../../_source/components/ElevatorPackageEditForm'
import { BusEditForm } from '../../_source/components/BusEditForm'
import { BusPackageEditForm } from '../../_source/components/BusPackageEditForm'

export default function MediaEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const searchParams = useSearchParams()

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
  } = useAdminMediaData({
    mediaId: id,
    mediaCategory: mediaCategory || undefined,
  })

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

  // 매체별 수정 폼 렌더링
  switch (mediaCategory) {
    case 'billboard':
      return <BillboardEditForm mediaId={id} initialData={media} />
    
    case 'bus':
      return <BusEditForm mediaId={id} initialData={media} />
    
    case 'bus_pkg':
      return <BusPackageEditForm mediaId={id} initialData={media} />
    
    case 'elevator':
      return <ElevatorEditForm mediaId={id} initialData={media} />
    
    case 'elevator_pkg':
      return <ElevatorPackageEditForm mediaId={id} initialData={media} />
    
    default:
      return (
        <ErrorPage
          statusCode={400}
          title="잘못된 매체 타입"
          message="지원하지 않는 매체 타입입니다."
          onGoBack={() => router.back()}
          onGoHome={() => router.push('/admin/media')}
        />
      )
  }
}