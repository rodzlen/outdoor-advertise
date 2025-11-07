'use client'

import React, { useState, useMemo, useEffect } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Search,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Download,
  Filter,
  Settings,
} from 'lucide-react'
import { cn } from '@/lib/utils'

export interface ColumnDef<T> {
  key: keyof T | string
  label: string
  sortable?: boolean
  searchable?: boolean
  render?: (value: any, row: T) => React.ReactNode
  width?: string | number
  align?: 'left' | 'center' | 'right'
}

export interface Filter {
  key: string
  label: string
  type: 'text' | 'select' | 'date' | 'number'
  options?: { value: string; label: string }[]
}

export interface TableAction<T> {
  label: string
  onClick: (row: T) => void
  icon?: React.ReactNode
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost'
  condition?: (row: T) => boolean
}

export interface BulkAction<T> {
  label: string
  onClick: (rows: T[]) => void
  icon?: React.ReactNode
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost'
  condition?: (rows: T[]) => boolean
}

interface DataTableProps<T extends Record<string, any>> {
  columns: ColumnDef<T>[]
  data: T[]
  searchKey?: string
  filters?: Filter[]
  actions?: TableAction<T>[]
  bulkActions?: BulkAction<T>[]
  onRowClick?: (row: T) => void
  exportable?: boolean
  customizable?: boolean
  pageSize?: number
  pageSizeOptions?: number[]
  loading?: boolean
  emptyMessage?: string
  rowKey?: keyof T
  // 서버 사이드 페이지네이션 관련
  serverSidePagination?: boolean
  totalCount?: number
  currentPage?: number
  onPageChange?: (page: number) => void
}

type SortDirection = 'asc' | 'desc' | null

export function DataTable<T extends Record<string, any>>({
  columns,
  data,
  searchKey,
  filters = [],
  actions = [],
  bulkActions = [],
  onRowClick,
  exportable = false,
  customizable = false,
  pageSize: initialPageSize = 10,
  pageSizeOptions = [10, 25, 50, 100],
  loading = false,
  emptyMessage = '데이터가 없습니다.',
  rowKey = 'id' as keyof T,
  // 서버 사이드 페이지네이션 관련
  serverSidePagination = false,
  totalCount,
  currentPage: externalCurrentPage,
  onPageChange,
}: DataTableProps<T>) {
  const [internalCurrentPage, setInternalCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(initialPageSize)
  
  // 서버 사이드 페이지네이션일 때는 외부에서 관리하는 상태 사용
  const currentPage = serverSidePagination ? (externalCurrentPage || 1) : internalCurrentPage
  const [searchTerm, setSearchTerm] = useState('')
  const [sortColumn, setSortColumn] = useState<string | null>(null)
  const [sortDirection, setSortDirection] = useState<SortDirection>(null)
  const [selectedRows, setSelectedRows] = useState<Set<T[keyof T]>>(new Set())
  const [visibleColumns, setVisibleColumns] = useState<Set<string>>(
    new Set(columns.map(col => String(col.key)))
  )
  const [activeFilters, setActiveFilters] = useState<Record<string, string | number>>({})

  // Reset page when data changes (클라이언트 사이드만)
  useEffect(() => {
    if (!serverSidePagination) {
      setInternalCurrentPage(1)
    }
    setSelectedRows(new Set())
  }, [data, serverSidePagination])

  // Filter and search data
  const filteredData = useMemo(() => {
    let filtered = [...data]

    // Apply search
    if (searchTerm && searchKey) {
      filtered = filtered.filter(row => {
        const searchableColumns = columns.filter(col => col.searchable !== false)
        return searchableColumns.some(col => {
          const value = String(row[col.key as keyof T] || '')
          return value.toLowerCase().includes(searchTerm.toLowerCase())
        })
      })
    }

    // Apply filters
    Object.entries(activeFilters).forEach(([key, value]) => {
      if (value) {
        filtered = filtered.filter(row => {
          const rowValue = row[key]
          if (typeof value === 'string') {
            return String(rowValue).toLowerCase().includes(value.toLowerCase())
          }
          return rowValue === value
        })
      }
    })

    // Apply sorting
    if (sortColumn && sortDirection) {
      filtered.sort((a, b) => {
        const aValue = a[sortColumn]
        const bValue = b[sortColumn]

        if (aValue === null || aValue === undefined) return 1
        if (bValue === null || bValue === undefined) return -1

        if (aValue < bValue) return sortDirection === 'asc' ? -1 : 1
        if (aValue > bValue) return sortDirection === 'asc' ? 1 : -1
        return 0
      })
    }

    return filtered
  }, [data, searchTerm, searchKey, columns, activeFilters, sortColumn, sortDirection])

  // Pagination
  const totalPages = serverSidePagination 
    ? Math.ceil((totalCount || 0) / pageSize)
    : Math.ceil(filteredData.length / pageSize)
    
  const paginatedData = useMemo(() => {
    if (serverSidePagination) {
      // 서버 사이드 페이지네이션일 때는 받은 데이터 그대로 사용
      return data
    }
    // 클라이언트 사이드 페이지네이션
    const start = (currentPage - 1) * pageSize
    const end = start + pageSize
    return filteredData.slice(start, end)
  }, [serverSidePagination, data, filteredData, currentPage, pageSize])

  // Handle sorting
  const handleSort = (column: string) => {
    if (sortColumn === column) {
      if (sortDirection === 'asc') {
        setSortDirection('desc')
      } else if (sortDirection === 'desc') {
        setSortDirection(null)
        setSortColumn(null)
      }
    } else {
      setSortColumn(column)
      setSortDirection('asc')
    }
  }

  // Handle row selection
  const handleRowSelect = (row: T) => {
    const key = row[rowKey] as T[keyof T]
    const newSelected = new Set(selectedRows)
    if (newSelected.has(key)) {
      newSelected.delete(key)
    } else {
      newSelected.add(key)
    }
    setSelectedRows(newSelected)
  }

  const handleSelectAll = () => {
    if (selectedRows.size === paginatedData.length) {
      setSelectedRows(new Set())
    } else {
      const newSelected = new Set(paginatedData.map(row => row[rowKey] as T[keyof T]))
      setSelectedRows(newSelected)
    }
  }

  // Export data
  const handleExport = () => {
    const csv = [
      columns.map(col => col.label).join(','),
      ...filteredData.map(row =>
        columns.map(col => {
          const value = row[col.key as keyof T]
          return typeof value === 'string' && value.includes(',')
            ? `"${value}"`
            : value
        }).join(',')
      ),
    ].join('\n')

    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `export-${Date.now()}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const getSortIcon = (column: string) => {
    if (sortColumn !== column) {
      return <ArrowUpDown className="w-4 h-4 ml-2 text-gray-400" />
    }
    if (sortDirection === 'asc') {
      return <ArrowUp className="w-4 h-4 ml-2 text-purple-600" />
    }
    return <ArrowDown className="w-4 h-4 ml-2 text-purple-600" />
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header Actions */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 flex-1">
          {searchKey && (
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="검색..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
          )}

          {filters.length > 0 && (
            <Button variant="outline" size="sm">
              <Filter className="w-4 h-4 mr-2" />
              필터
            </Button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {selectedRows.size > 0 && bulkActions.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">
                {selectedRows.size}개 선택됨
              </span>
              {bulkActions.map((action, index) => {
                const selectedData = data.filter(row =>
                  selectedRows.has(row[rowKey])
                )
                if (action.condition && !action.condition(selectedData)) {
                  return null
                }
                return (
                  <Button
                    key={index}
                    variant={action.variant || 'outline'}
                    size="sm"
                    onClick={() => action.onClick(selectedData)}
                  >
                    {action.icon}
                    {action.label}
                  </Button>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-lg border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              {bulkActions.length > 0 && (
                <TableHead className="w-12">
                  <Checkbox
                    checked={selectedRows.size === paginatedData.length && paginatedData.length > 0}
                    onCheckedChange={handleSelectAll}
                  />
                </TableHead>
              )}
              {columns
                .filter(col => visibleColumns.has(String(col.key)))
                .map((column, index) => (
                  <TableHead
                    key={index}
                    className={cn(
                      column.align === 'center' && 'text-center',
                      column.align === 'right' && 'text-right',
                      column.sortable !== false && 'cursor-pointer select-none'
                    )}
                    style={{ width: column.width }}
                    onClick={() => column.sortable !== false && handleSort(String(column.key))}
                  >
                    <div className={cn(
                      "flex items-center",
                      column.align === 'center' && 'justify-center',
                      column.align === 'right' && 'justify-end'
                    )}>
                      {column.label}
                      {column.sortable !== false && getSortIcon(String(column.key))}
                    </div>
                  </TableHead>
                ))}
              {actions.length > 0 && (
                <TableHead className="text-right">작업</TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedData.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length + (bulkActions.length > 0 ? 1 : 0) + (actions.length > 0 ? 1 : 0)}
                  className="h-24 text-center"
                >
                  {emptyMessage}
                </TableCell>
              </TableRow>
            ) : (
              paginatedData.map((row, rowIndex) => (
                <TableRow
                  key={String(row[rowKey]) || rowIndex}
                  className={cn(
                    onRowClick && 'cursor-pointer hover:bg-gray-50',
                    selectedRows.has(row[rowKey] as T[keyof T]) && 'bg-purple-50'
                  )}
                  onClick={() => onRowClick && onRowClick(row)}
                >
                  {bulkActions.length > 0 && (
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        checked={selectedRows.has(row[rowKey] as T[keyof T])}
                        onCheckedChange={() => handleRowSelect(row)}
                      />
                    </TableCell>
                  )}
                  {columns
                    .filter(col => visibleColumns.has(String(col.key)))
                    .map((column, colIndex) => (
                      <TableCell
                        key={colIndex}
                        className={cn(
                          column.align === 'center' && 'text-center',
                          column.align === 'right' && 'text-right'
                        )}
                      >
                        {column.render
                          ? column.render(row[column.key as keyof T], row)
                          : String(row[column.key as keyof T] ?? '')}
                      </TableCell>
                    ))}
                  {actions.length > 0 && (
                    <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-2">
                        {actions.map((action, actionIndex) => {
                          if (action.condition && !action.condition(row)) {
                            return null
                          }
                          return (
                            <Button
                              key={actionIndex}
                              variant={action.variant || 'ghost'}
                              size="sm"
                              onClick={() => action.onClick(row)}
                            >
                              {action.icon}
                              {action.label}
                            </Button>
                          )
                        })}
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {!serverSidePagination && (
            <>
              <span className="text-sm text-gray-500">표시</span>
              <Select
                value={String(pageSize)}
                onValueChange={(value) => {
                  setPageSize(Number(value))
                  setInternalCurrentPage(1)
                }}
              >
                <SelectTrigger className="w-20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {pageSizeOptions.map(size => (
                    <SelectItem key={size} value={String(size)}>
                      {size}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </>
          )}
          <span className="text-sm text-gray-500">
            {serverSidePagination ? (
              <>총 {totalCount || 0}개 중 {(currentPage - 1) * pageSize + 1}-
              {Math.min(currentPage * pageSize, totalCount || 0)}</>
            ) : (
              <>총 {filteredData.length}개 중 {(currentPage - 1) * pageSize + 1}-
              {Math.min(currentPage * pageSize, filteredData.length)}</>
            )}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              if (serverSidePagination) {
                onPageChange?.(1)
              } else {
                setInternalCurrentPage(1)
              }
            }}
            disabled={currentPage === 1}
          >
            <ChevronsLeft className="w-4 h-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              if (serverSidePagination) {
                onPageChange?.(currentPage - 1)
              } else {
                setInternalCurrentPage(currentPage - 1)
              }
            }}
            disabled={currentPage === 1}
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="text-sm">
            {currentPage} / {totalPages || 1}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              if (serverSidePagination) {
                onPageChange?.(currentPage + 1)
              } else {
                setInternalCurrentPage(currentPage + 1)
              }
            }}
            disabled={currentPage === totalPages || totalPages === 0}
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              if (serverSidePagination) {
                onPageChange?.(totalPages)
              } else {
                setInternalCurrentPage(totalPages)
              }
            }}
            disabled={currentPage === totalPages || totalPages === 0}
          >
            <ChevronsRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}