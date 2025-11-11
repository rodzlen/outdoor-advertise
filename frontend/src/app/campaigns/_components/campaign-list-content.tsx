'use client'

import { useState } from 'react'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { useV1CampaignsListQuery } from '@/generated/swagger/CampaignsList/CampaignsList.query'
import { V1CampaignsListParamsStatusEnumType } from '@/generated/swagger/@types/data-contracts'
import { formatPrice } from '@/lib/utils/price'
import { ChevronLeft } from 'lucide-react'

type CampaignStatus = 'planning' | 'inquiring' | 'active' | 'completed'

interface Campaign {
  id: string
  name: string
  budgetDisplay: string
  status: CampaignStatus
  imageUrl?: string
}

// 상태를 한글로 표시하기 위한 매핑
const statusDisplayMap: Record<CampaignStatus, string> = {
  'planning': '계획 중',
  'inquiring': '문의 중',
  'active': '진행 중',
  'completed': '종료'
}

const statusTabs: CampaignStatus[] = ['planning', 'inquiring', 'active', 'completed']

// API 상태값을 내부 상태값으로 매핑
const statusMapping: Record<CampaignStatus, V1CampaignsListParamsStatusEnumType> = {
  'planning': '계획중',
  'inquiring': '문의중', 
  'active': '진행중',
  'completed': '종료'
}

export function CampaignListContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  
  // URL에서 현재 상태와 페이지 가져오기
  const selectedStatus = (searchParams.get('status') as CampaignStatus) || 'planning'
  const currentPage = Number(searchParams.get('page') || '1')
  
  // API 호출 (페이지당 10개로 고정)
  const pageSize = 10
  const { data, isLoading, error } = useV1CampaignsListQuery({
    variables: {
      query: {
        status: statusMapping[selectedStatus],
        page: currentPage,
        size: pageSize
      }
    }
  })

  // API 응답을 컴포넌트 형식으로 변환
  const campaigns: Campaign[] = data?.results?.map(campaign => ({
    id: String(campaign.campaign_id),
    name: campaign.title,
    budgetDisplay: formatPrice(campaign.total_price, { includeWon: true }),
    status: Object.keys(statusMapping).find(
      key => statusMapping[key as CampaignStatus] === campaign.status
    ) as CampaignStatus || 'planning',
    imageUrl: undefined // API에 이미지 정보가 없음
  })) || []

  const handleCampaignClick = (campaignId: string) => {
    router.push(`/campaigns/${campaignId}`)
  }

  const handleStatusChange = (status: CampaignStatus) => {
    // URL 업데이트 (React Query가 자동으로 데이터 다시 가져옴)
    // 상태 변경 시 페이지를 1로 리셋
    const params = new URLSearchParams(searchParams.toString())
    params.set('status', status)
    params.set('page', '1')
    router.push(`${pathname}?${params.toString()}`)
  }

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('page', page.toString())
    router.push(`${pathname}?${params.toString()}`)
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-screen-3xl mx-auto">
        {/* 페이지 타이틀 */}
        <div className="sm:pt-8 md:pt-8 lg:pt-8 xl:pt- pb-8 sm:pb-8 md:pb-8 lg:pb-8 xl:pb-8">
          <h1 className="text-2xl sm:text-3xl md:text-3xl lg:text-4xl font-semibold text-gray-900 tracking-tight leading-tight">
            캠페인 리스트
          </h1>
        </div>

        {/* 상태 필터 섹션 */}
        <div className="flex flex-wrap gap-3 sm:gap-3.5 md:gap-4 mb-8 sm:mb-10 md:mb-12 lg:mb-14 xl:mb-16">
          {statusTabs.map(status => (
            <button
              key={status}
              onClick={() => handleStatusChange(status)}
              disabled={isLoading}
              className={`
                h-9 sm:h-9 md:h-10
                px-3 sm:px-3.5 md:px-4
                py-2 sm:py-2.5
                rounded-full
                text-xs sm:text-sm md:text-sm
                transition-all flex items-center justify-center tracking-tight
                ${selectedStatus === status
                  ? 'ring-1 ring-gray-900 text-gray-900 font-medium'
                  : 'border border-gray-200 text-gray-600 hover:border-gray-300'
                }
                ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}
              `}
            >
              {statusDisplayMap[status]}
            </button>
          ))}
        </div>

        {/* 캠페인 카드 그리드 섹션 */}
        <div>
          {isLoading ? (
            // 스켈레톤 로딩
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5 animate-pulse">
              {[...Array(10)].map((_, i) => (
                <div key={i} className="w-full">
                  {/* 이미지 스켈레톤 */}
                  <div className="w-full aspect-square rounded-2xl sm:rounded-2xl md:rounded-3xl bg-gray-200"></div>
                  {/* 텍스트 스켈레톤 */}
                  <div className="mt-3 sm:mt-4 md:mt-5 px-1 sm:px-1.5 md:px-2 space-y-2">
                    <div className="h-4 w-3/4 rounded bg-gray-200"></div>
                    <div className="h-3 w-1/2 rounded bg-gray-200"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5">
                {campaigns.map(campaign => (
                  <div
                    key={campaign.id}
                    onClick={() => handleCampaignClick(campaign.id)}
                    className="cursor-pointer group"
                  >
                    {/* 카드 컨테이너 */}
                    <div className="w-full">
                      {/* 이미지 영역 */}
                      <div className="relative w-full aspect-square rounded-2xl sm:rounded-2xl md:rounded-3xl overflow-hidden bg-gray-100">
                        <img
                          src={campaign.imageUrl || '/api/placeholder/333/333'}
                          alt={campaign.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        {/* 상태 뱃지 */}
                        <div className="absolute top-3 left-3 sm:top-4 sm:left-4 md:top-5 md:left-5">
                          <span className="px-2.5 py-1.5 sm:px-3 sm:py-2 bg-white border border-gray-200 rounded-full text-xs sm:text-xs md:text-sm text-gray-900 tracking-tight">
                            {statusDisplayMap[campaign.status]}
                          </span>
                        </div>
                      </div>
                      {/* 텍스트 영역 */}
                      <div className="mt-3 sm:mt-4 md:mt-5 px-1 sm:px-1.5 md:px-2">
                        <h3 className="text-sm sm:text-base md:text-base font-semibold text-gray-900 tracking-tight leading-snug truncate">
                          {campaign.name}
                        </h3>
                        <p className="text-xs sm:text-sm md:text-sm text-gray-600 mt-0.5 sm:mt-1 tracking-tight leading-snug">
                          {campaign.budgetDisplay}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* 빈 상태 메시지 */}
              {campaigns.length === 0 && (
                <div className="flex flex-col items-center justify-center py-16 sm:py-20">
                  <p className="text-base sm:text-lg text-gray-600 text-center">
                    {statusDisplayMap[selectedStatus]} 상태의 캠페인이 없습니다.
                  </p>
                </div>
              )}

              {/* 페이지네이션 - 데이터가 있고 총 페이지가 1보다 클 때만 표시 */}
              {!isLoading && data?.count && Math.ceil(data.count / pageSize) > 1 && (
                <div className="flex items-center justify-center gap-2 py-16">
                  {/* 이전 페이지 버튼 */}
                  <button
                    className="cursor-pointer rounded-lg p-2 transition-colors hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                  >
                    <ChevronLeft className={`h-5 w-5 ${currentPage === 1 ? 'text-gray-400' : 'text-gray-900'}`} />
                  </button>

                  {/* 페이지 번호들 */}
                  {Array.from({ length: Math.min(5, Math.ceil(data.count / pageSize)) }, (_, i) => {
                    const totalPages = Math.ceil(data.count / pageSize)
                    let pageNum
                    
                    if (totalPages <= 5) {
                      // 총 페이지가 5개 이하면 모두 표시
                      pageNum = i + 1
                    } else if (currentPage <= 3) {
                      // 현재 페이지가 3 이하면 1-5 표시
                      pageNum = i + 1
                    } else if (currentPage >= totalPages - 2) {
                      // 현재 페이지가 끝에서 2번째 이내면 마지막 5개 표시
                      pageNum = totalPages - 4 + i
                    } else {
                      // 그 외의 경우 현재 페이지 중심으로 표시
                      pageNum = currentPage - 2 + i
                    }

                    return (
                      <button
                        key={pageNum}
                        onClick={() => handlePageChange(pageNum)}
                        className={`h-8 w-8 cursor-pointer rounded-lg text-sm font-medium transition-colors ${
                          currentPage === pageNum
                            ? 'bg-gray-900 text-white'
                            : 'text-gray-700 hover:bg-gray-100'
                        }`}
                      >
                        {pageNum}
                      </button>
                    )
                  })}

                  {/* 마지막 페이지 표시 (현재 페이지가 끝에서 3번째 이전이고 총 페이지가 5개 초과일 때) */}
                  {currentPage < Math.ceil(data.count / pageSize) - 2 && Math.ceil(data.count / pageSize) > 5 && (
                    <>
                      <span className="px-2 text-gray-700">...</span>
                      <button
                        onClick={() => handlePageChange(Math.ceil(data.count / pageSize))}
                        className="h-8 w-8 rounded-lg text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100"
                      >
                        {Math.ceil(data.count / pageSize)}
                      </button>
                    </>
                  )}

                  {/* 다음 페이지 버튼 */}
                  <button
                    className="cursor-pointer rounded-lg p-2 transition-colors hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === Math.ceil(data.count / pageSize)}
                  >
                    <ChevronLeft className={`h-5 w-5 rotate-180 ${currentPage === Math.ceil(data.count / pageSize) ? 'text-gray-400' : 'text-gray-900'}`} />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}