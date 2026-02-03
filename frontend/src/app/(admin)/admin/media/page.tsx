'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { DataTable } from '../_components/data-table'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Plus, Edit, Trash2, Eye } from 'lucide-react'
import { LoadingTable } from '../_components/loading'
import { ErrorMessage } from '../_components/error'
import { useNotification } from '../_components/notification'
import {
  useV1AdminsMediasListQuery,
  useV1AdminsMediasDeleteCreateMutation,
} from '@/generated/swagger/AdminsMedia/AdminsMedia.query'
import type { MediaListType } from '@/generated/swagger/@types/data-contracts'
import { MediaFilters } from './_source/components/MediaFilters'

interface Media {
  id: string
  name: string
  category: 'billboard' | 'busStop' | 'apartment'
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
  status?: 'active' | 'inactive'
  imageUrl?: string
  rating?: number
  specifications?: {
    width?: number
    height?: number
    resolution?: string
    format?: string
  }
  tags?: string[]
  createdAt?: string
  updatedAt?: string
}

export default function MediaListPage() {
  const router = useRouter()
  const { addNotification } = useNotification()
  const [selectedMedia, setSelectedMedia] = useState<Set<string>>(new Set())
  const [currentPage, setCurrentPage] = useState(1)

  // 필터 및 검색 상태
  const [searchTerm, setSearchTerm] = useState('')
  const [isPackageFilter, setIsPackageFilter] = useState<'all' | 'true' | 'false'>('all')
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'billboard' | 'bus' | 'elevator'>(
    'all'
  )
  const [orderBy, setOrderBy] = useState<'name' | '-name' | 'created_at' | '-created_at'>(
    '-created_at'
  )

  // 실제 API 호출 - 페이지네이션, 필터 및 검색 포함
  const { data, isLoading, error, refetch } = useV1AdminsMediasListQuery({
    variables: {
      query: {
        page: currentPage,
        size: 100,
        ...(searchTerm && { name: searchTerm }),
        ...(isPackageFilter !== 'all' && { is_package: isPackageFilter === 'true' }),
        ...(categoryFilter !== 'all' && { media_category: categoryFilter as any }),
        order_by: orderBy as any,
      },
    },
  })

  // 벌크 삭제 mutation
  const deleteMediaMutation = useV1AdminsMediasDeleteCreateMutation({
    options: {
      onSuccess: () => {
        addNotification({
          type: 'success',
          title: '삭제 완료',
          message: '선택한 매체가 성공적으로 삭제되었습니다.',
        })
        refetch()
      },
      onError: (error) => {
        addNotification({
          type: 'error',
          title: '삭제 실패',
          message: error.message || '매체 삭제에 실패했습니다.',
        })
      },
    },
  })

  // API 응답을 기존 컴포넌트에서 사용할 수 있는 형태로 변환
  const mediaList: (Media & { apiCategory: string })[] =
    data?.results?.map((item: MediaListType) => ({
      id: String(item.media_id),
      name: item.name,
      category: mapApiCategoryToLocal(item.media_category),
      apiCategory: item.media_category, // 원본 API 카테고리 보존
      location: {
        city: item.location?.city || undefined,
        district: item.location?.district || undefined,
        address:
          `${item.location?.city || ''} ${item.location?.district || ''} ${item.location?.town || ''}`.trim(),
      },
      price: item.min_price,
      priceUnit: mapApiPeriodToLocal(item.period_type),
      availability: 'available' as const, // 임시값
      status: item.is_visible ? ('active' as const) : ('inactive' as const),
    })) || []

  // 카테고리 매핑 함수들
  function mapApiCategoryToLocal(apiCategory: string): Media['category'] {
    switch (apiCategory) {
      case 'billboard':
        return 'billboard'
      case 'bus':
      case 'bus_pkg':
        return 'busStop'
      case 'elevator':
      case 'elevator_pkg':
        return 'apartment'
      default:
        return 'billboard'
    }
  }

  function mapApiPeriodToLocal(periodType: string): Media['priceUnit'] {
    switch (periodType) {
      case '월':
        return 'month'
      case '주':
        return 'week'
      default:
        return 'month'
    }
  }

  const handleDelete = async (media: Record<string, unknown>) => {
    const mediaItem = media as unknown as Media
    if (!confirm(`"${mediaItem.name}" 매체를 삭제하시겠습니까?`)) {
      return
    }

    // 벌크 삭제 API 사용 (단일 삭제도 배열로 처리)
    deleteMediaMutation.mutate({
      data: {
        media_ids: [Number(mediaItem.id)],
      },
    })
  }

  const handleBulkDelete = async (selectedRows: Record<string, unknown>[]) => {
    if (!confirm(`선택한 ${selectedRows.length}개의 매체를 삭제하시겠습니까?`)) {
      return
    }

    // 선택된 매체들의 ID 추출
    const mediaIds = selectedRows.map((row) => {
      const media = row as unknown as Media
      return Number(media.id)
    })

    // 벌크 삭제 API 호출
    deleteMediaMutation.mutate({
      data: {
        media_ids: mediaIds,
      },
    })
  }

  const columns = [
    {
      key: 'name',
      label: '매체명',
      sortable: false,
      searchable: true,
      render: (value: unknown, row: Record<string, unknown>) => {
        const media = row as unknown as Media
        return (
          <div>
            <div className="font-medium">{value as string}</div>
            {media.tags && media.tags.length > 0 && (
              <div className="mt-1 flex gap-1">
                {media.tags.slice(0, 2).map((tag, idx) => (
                  <span key={idx} className="rounded bg-gray-100 px-1.5 py-0.5 text-xs">
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        )
      },
    },
    {
      key: 'category',
      label: '카테고리',
      sortable: false,
      render: (value: unknown) => {
        const categoryLabels: Record<string, string> = {
          billboard: '전광판',
          busStop: '버스정류장',
          apartment: '엘리베이터',
        }
        return (
          <Badge variant="outline">{categoryLabels[value as string] || (value as string)}</Badge>
        )
      },
    },
    {
      key: 'location',
      label: '위치',
      sortable: false,
      render: (value: unknown) => (
        <div className="text-sm">
          <div className="font-medium">
            {(value as Media['location']).district ||
              (value as Media['location']).city ||
              '서울특별시'}
          </div>
          <div className="max-w-[250px] truncate text-xs text-gray-500">
            {(value as Media['location']).address}
          </div>
        </div>
      ),
    },
    {
      key: 'price',
      label: '가격',
      sortable: false,
      render: (value: unknown, row: Record<string, unknown>) => {
        const unitLabels: Record<string, string> = {
          day: '일',
          week: '주',
          month: '개월',
        }
        
        // null 또는 undefined 체크
        if (value == null) {
          return (
            <div className="text-right">
              <div className="font-medium text-gray-400">-</div>
              <div className="text-xs text-gray-500">
                /{unitLabels[(row as unknown as Media).priceUnit] || ''}
              </div>
            </div>
          )
        }
        
        return (
          <div className="text-right">
            <div className="font-medium">{(value as number).toLocaleString()}원</div>
            <div className="text-xs text-gray-500">
              /{unitLabels[(row as unknown as Media).priceUnit]}
            </div>
          </div>
        )
      },
      align: 'right' as const,
    },
  ]

  const actions = [
    {
      label: '보기',
      onClick: (row: Record<string, unknown>) => {
        const media = row as unknown as Media & { apiCategory: string }
        window.open(`/admin/media/${row.id}/view?category=${media.apiCategory}`, '_blank')
      },
      icon: <Eye className="h-4 w-4" />,
      variant: 'ghost' as const,
    },
    {
      label: '수정',
      onClick: (row: Record<string, unknown>) => {
        const media = row as unknown as Media & { apiCategory: string }
        router.push(`/admin/media/${row.id}/edit?category=${media.apiCategory}`)
      },
      icon: <Edit className="h-4 w-4" />,
      variant: 'ghost' as const,
    },
    {
      label: '삭제',
      onClick: handleDelete,
      icon: <Trash2 className="h-4 w-4" />,
      variant: 'ghost' as const,
    },
  ]

  const bulkActions = [
    {
      label: '삭제',
      onClick: handleBulkDelete,
      icon: <Trash2 className="mr-2 h-4 w-4" />,
      variant: 'destructive' as const,
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">매체 관리</h1>
          <p className="mt-1 text-gray-500">
            등록된 매체를 관리하고 새로운 매체를 추가할 수 있습니다.
          </p>
        </div>
        <Button
          onClick={() => router.push('/admin/media/create')}
          className="bg-brand-primary hover:bg-brand-primary-light rounded-full"
        >
          <Plus className="mr-2 h-4 w-4" />
          매체 등록
        </Button>
      </div>

      {/* 필터 컴포넌트 */}
      <MediaFilters
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        isPackageFilter={isPackageFilter}
        setIsPackageFilter={setIsPackageFilter}
        categoryFilter={categoryFilter}
        setCategoryFilter={setCategoryFilter}
        orderBy={orderBy}
        setOrderBy={setOrderBy}
        onFilterChange={() => setCurrentPage(1)}
      />

      {/* 테이블 영역 - 로딩/에러 상태 처리 */}
      {isLoading ? (
        <LoadingTable rows={10} columns={5} />
      ) : error ? (
        <ErrorMessage
          title="오류 발생"
          message="매체 목록을 불러오는데 실패했습니다."
          onRetry={() => refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={mediaList as unknown as Record<string, unknown>[]}
          actions={actions}
          bulkActions={bulkActions}
          onRowClick={(row) => {
            const media = row as unknown as Media & { apiCategory: string }
            window.open(`/admin/media/${row.id}/view?category=${media.apiCategory}`, '_blank')
          }}
          exportable
          customizable
          pageSize={100}
          totalCount={data?.count || 0}
          currentPage={currentPage}
          onPageChange={setCurrentPage}
          serverSidePagination
        />
      )}
    </div>
  )
}
