'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { DataTable } from '@/app/admin/_source/components/data-table'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Plus,
  Edit,
  Trash2,
  Eye,
} from 'lucide-react'
import { LoadingTable } from '@/app/admin/_source/components/loading'
import { ErrorMessage } from '@/app/admin/_source/components/error'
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
  const [mediaList, setMediaList] = useState<Media[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedMedia, setSelectedMedia] = useState<Set<string>>(new Set())

  useEffect(() => {
    fetchMediaList()
  }, [])

  const fetchMediaList = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/admin/media?limit=50')
      if (!response.ok) {
        throw new Error('매체 목록을 불러오는데 실패했습니다.')
      }
      const data = await response.json()
      setMediaList(data.data || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : '오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (media: Record<string, unknown>) => {
    const mediaItem = media as unknown as Media
    if (!confirm(`"${mediaItem.name}" 매체를 삭제하시겠습니까?`)) {
      return
    }

    try {
      const response = await fetch(`/api/admin/media/${mediaItem.id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error('매체 삭제에 실패했습니다.')
      }

      addNotification({
        type: 'success',
        title: '매체가 삭제되었습니다.',
        message: `"${mediaItem.name}" 매체가 성공적으로 삭제되었습니다.`,
      })

      fetchMediaList()
    } catch (err) {
      addNotification({
        type: 'error',
        title: '삭제 실패',
        message: err instanceof Error ? err.message : '매체 삭제에 실패했습니다.',
      })
    }
  }

  const handleBulkDelete = async (selectedRows: Record<string, unknown>[]) => {
    if (!confirm(`선택한 ${selectedRows.length}개의 매체를 삭제하시겠습니까?`)) {
      return
    }

    try {
      const deletePromises = selectedRows.map(row => {
        const media = row as unknown as Media
        return fetch(`/api/admin/media/${media.id}`, { method: 'DELETE' })
      })

      await Promise.all(deletePromises)

      addNotification({
        type: 'success',
        title: '매체가 삭제되었습니다.',
        message: `${selectedRows.length}개의 매체가 성공적으로 삭제되었습니다.`,
      })

      fetchMediaList()
    } catch (err) {
      addNotification({
        type: 'error',
        title: '삭제 실패',
        message: '일부 매체 삭제에 실패했습니다.',
      })
    }
  }


  const columns = [
    {
      key: 'name',
      label: '매체명',
      sortable: true,
      searchable: true,
      render: (value: unknown, row: Record<string, unknown>) => {
        const media = row as unknown as Media
        return (
          <div>
            <div className="font-medium">{value as string}</div>
            {media.tags && media.tags.length > 0 && (
              <div className="flex gap-1 mt-1">
                {media.tags.slice(0, 2).map((tag, idx) => (
                  <span key={idx} className="text-xs bg-gray-100 px-1.5 py-0.5 rounded">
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
      sortable: true,
      render: (value: unknown) => {
        const categoryLabels: Record<string, string> = {
          billboard: '전광판',
          subway: '지하철',
          busStop: '버스정류장',
          apartment: '아파트',
        }
        return (
          <Badge variant="outline">
            {categoryLabels[value as string] || value as string}
          </Badge>
        )
      },
    },
    {
      key: 'location',
      label: '위치',
      render: (value: unknown) => (
        <div className="text-sm">
          <div className="font-medium">
            {(value as Media['location']).district || (value as Media['location']).city || '서울특별시'}
          </div>
          <div className="text-gray-500 text-xs truncate max-w-[250px]">
            {(value as Media['location']).address}
          </div>
        </div>
      ),
    },
    {
      key: 'price',
      label: '가격',
      sortable: true,
      render: (value: unknown, row: Record<string, unknown>) => {
        const unitLabels: Record<string, string> = {
          day: '일',
          week: '주',
          month: '월',
        }
        return (
          <div className="text-right">
            <div className="font-medium">
              {(value as number).toLocaleString()}원
            </div>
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
      onClick: (row: Record<string, unknown>) => router.push(`/admin/media/${row.id}/view`),
      icon: <Eye className="w-4 h-4" />,
      variant: 'ghost' as const,
    },
    {
      label: '수정',
      onClick: (row: Record<string, unknown>) => router.push(`/admin/media/${row.id}/edit`),
      icon: <Edit className="w-4 h-4" />,
      variant: 'ghost' as const,
    },
    {
      label: '삭제',
      onClick: handleDelete,
      icon: <Trash2 className="w-4 h-4" />,
      variant: 'ghost' as const,
    },
  ]

  const bulkActions = [
    {
      label: '삭제',
      onClick: handleBulkDelete,
      icon: <Trash2 className="w-4 h-4 mr-2" />,
      variant: 'destructive' as const,
    },
  ]

  if (loading) {
    return <LoadingTable rows={10} columns={5} />
  }

  if (error) {
    return (
      <ErrorMessage
        title="오류 발생"
        message={error}
        onRetry={fetchMediaList}
      />
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">매체 관리</h1>
          <p className="text-gray-500 mt-1">
            등록된 매체를 관리하고 새로운 매체를 추가할 수 있습니다.
          </p>
        </div>
        <Button
          onClick={() => router.push('/admin/media/create')}
          className="bg-purple-600 hover:bg-purple-700"
        >
          <Plus className="w-4 h-4 mr-2" />
          매체 등록
        </Button>
      </div>

      <DataTable
        columns={columns}
        data={mediaList as unknown as Record<string, unknown>[]}
        searchKey="name"
        actions={actions}
        bulkActions={bulkActions}
        onRowClick={(row) => router.push(`/admin/media/${row.id}/view`)}
        exportable
        customizable
        pageSize={25}
        pageSizeOptions={[10, 25, 50, 100]}
      />
    </div>
  )
}