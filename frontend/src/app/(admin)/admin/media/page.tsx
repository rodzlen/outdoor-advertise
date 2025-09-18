'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { DataTable } from '@/components/admin/data-table'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Plus,
  Edit,
  Trash2,
  Eye,
  MoreVertical,
  Filter,
  Download,
} from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { LoadingTable } from '@/components/admin/loading'
import { ErrorMessage } from '@/components/admin/error'
import { useNotification } from '@/components/admin/notification'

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
  impressions?: number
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

  const handleDelete = async (media: Media) => {
    if (!confirm(`"${media.name}" 매체를 삭제하시겠습니까?`)) {
      return
    }

    try {
      const response = await fetch(`/api/admin/media/${media.id}`, {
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

      fetchMediaList()
    } catch (err) {
      addNotification({
        type: 'error',
        title: '삭제 실패',
        message: err instanceof Error ? err.message : '매체 삭제에 실패했습니다.',
      })
    }
  }

  const handleBulkDelete = async (selectedRows: Media[]) => {
    if (!confirm(`선택한 ${selectedRows.length}개의 매체를 삭제하시겠습니까?`)) {
      return
    }

    try {
      const deletePromises = selectedRows.map(media =>
        fetch(`/api/admin/media/${media.id}`, { method: 'DELETE' })
      )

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
      render: (value: string, row: Media) => (
        <div>
          <div className="font-medium">{value}</div>
          {row.tags && row.tags.length > 0 && (
            <div className="flex gap-1 mt-1">
              {row.tags.slice(0, 2).map((tag, idx) => (
                <span key={idx} className="text-xs bg-gray-100 px-1.5 py-0.5 rounded">
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'category',
      label: '카테고리',
      sortable: true,
      render: (value: string) => {
        const categoryLabels: Record<string, string> = {
          billboard: '전광판',
          subway: '지하철',
          busStop: '버스정류장',
          apartment: '아파트',
        }
        return (
          <Badge variant="outline">
            {categoryLabels[value] || value}
          </Badge>
        )
      },
    },
    {
      key: 'location',
      label: '위치',
      render: (value: Media['location']) => (
        <div className="text-sm">
          <div className="font-medium">
            {value.district || value.city || '서울특별시'}
          </div>
          <div className="text-gray-500 text-xs truncate max-w-[250px]">
            {value.address}
          </div>
        </div>
      ),
    },
    {
      key: 'price',
      label: '가격',
      sortable: true,
      render: (value: number, row: Media) => {
        const unitLabels: Record<string, string> = {
          day: '일',
          week: '주',
          month: '월',
        }
        return (
          <div className="text-right">
            <div className="font-medium">
              {value.toLocaleString()}원
            </div>
            <div className="text-xs text-gray-500">
              /{unitLabels[row.priceUnit]}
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
      onClick: (row: Media) => router.push(`/admin/media/${row.id}/view`),
      icon: <Eye className="w-4 h-4" />,
      variant: 'ghost' as const,
    },
    {
      label: '수정',
      onClick: (row: Media) => router.push(`/admin/media/${row.id}/edit`),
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
        data={mediaList}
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