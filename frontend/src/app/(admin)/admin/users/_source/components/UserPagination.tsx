'use client'

import React from 'react'
import { Button } from '@/components/ui/button'
import {
  ChevronsLeft,
  ChevronLeft,
  ChevronRight,
  ChevronsRight,
} from 'lucide-react'
import type { UserListResponse } from '../types/user'

interface UserPaginationProps {
  data?: UserListResponse
  currentPage: number
  onPageChange: (page: number) => void
}

export function UserPagination({
  data,
  currentPage,
  onPageChange,
}: UserPaginationProps) {
  if (!data) return null

  const totalCount = data.count || 0
  const pageSize = 20
  const totalPages = Math.ceil(totalCount / pageSize)

  if (totalPages <= 1) return null

  return (
    <div className="bg-white px-6 py-4 border-t border-gray-200 rounded-b-lg">
      <div className="flex items-center justify-between">
        {/* Left Side - Item Count */}
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">
            총 {totalCount}개 중 {((currentPage - 1) * pageSize) + 1}-{Math.min(currentPage * pageSize, totalCount)}
          </span>
        </div>

        {/* Right Side - Navigation Controls */}
        <div className="flex items-center gap-2">
          {/* First Page Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(1)}
            disabled={currentPage === 1}
          >
            <ChevronsLeft className="w-4 h-4" />
          </Button>

          {/* Previous Page Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>

          {/* Current Page / Total Pages */}
          <span className="text-sm">
            {currentPage} / {totalPages}
          </span>

          {/* Next Page Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
          >
            <ChevronRight className="w-4 h-4" />
          </Button>

          {/* Last Page Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(totalPages)}
            disabled={currentPage === totalPages}
          >
            <ChevronsRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}