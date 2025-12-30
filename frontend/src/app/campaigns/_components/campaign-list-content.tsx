'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { useV1CampaignsListQuery } from '@/generated/swagger/CampaignsList/CampaignsList.query'
import { useV1CampaignsCreateCreateMutation } from '@/generated/swagger/CampaignsCreate/CampaignsCreate.query'
import { V1CampaignsListParamsStatusEnumType } from '@/generated/swagger/@types/data-contracts'
import { formatPrice } from '@/lib/utils/price'
import { ChevronLeft, Plus } from 'lucide-react'
import { CreateCampaignModal } from '@/components/ui/modal-v2/variants/campaign/create-campaign-modal'
import { useNotification } from '@/app/(admin)/admin/_components/notification'

type CampaignStatus = 'planning' | 'inquiring' | 'active' | 'completed'

interface Campaign {
  id: string
  name: string
  budgetDisplay: string
  status: CampaignStatus
  imageUrl?: string
  type: 'ai' | 'user'
}

// 상태를 한글로 표시하기 위한 매핑
const statusDisplayMap: Record<CampaignStatus, string> = {
  planning: '계획 중',
  inquiring: '문의 중',
  active: '진행 중',
  completed: '종료',
}

const statusTabs: CampaignStatus[] = ['planning', 'inquiring', 'active', 'completed']

// API 상태값을 내부 상태값으로 매핑
const statusMapping: Record<CampaignStatus, V1CampaignsListParamsStatusEnumType> = {
  planning: '계획중',
  inquiring: '문의중',
  active: '진행중',
  completed: '종료',
}

export function CampaignListContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const [showCreateModal, setShowCreateModal] = useState(false)
  const { addNotification } = useNotification()

  // URL에서 현재 상태와 페이지 가져오기
  const selectedStatus = (searchParams.get('status') as CampaignStatus) || 'planning'
  const currentPage = Number(searchParams.get('page') || '1')

  // API 호출 (페이지당 30개로 고정)
  const pageSize = 30
  const { data, isLoading, error, refetch } = useV1CampaignsListQuery({
    variables: {
      query: {
        status: statusMapping[selectedStatus],
        page: currentPage,
        size: pageSize,
      },
    },
    options: {
      refetchOnMount: 'always', // 컴포넌트 마운트 시 항상 새로고침
      refetchOnWindowFocus: true, // 윈도우 포커스 시 새로고침
    },
  })

  // 윈도우 포커스 시 캠페인 리스트 새로고침 (크로스탭 동기화)
  useEffect(() => {
    const handleFocus = () => {
      refetch()
    }

    window.addEventListener('focus', handleFocus)

    return () => {
      window.removeEventListener('focus', handleFocus)
    }
  }, [refetch])

  // 새 캠페인 생성 mutation
  const createCampaignMutation = useV1CampaignsCreateCreateMutation({
    options: {
      onSuccess: (data) => {
        setShowCreateModal(false)
        // 캠페인 목록 새로고침
        refetch()
        router.push(`/campaigns/${data.campaign_id}`)
        // 성공 알림 표시
        addNotification({
          type: 'success',
          title: '캠페인 생성 완료',
          message: '새로운 캠페인이 성공적으로 생성되었습니다.',
        })
      },
      onError: (error) => {
        console.error('Failed to create campaign:', error)
        // 에러 알림 표시
        addNotification({
          type: 'error',
          title: '캠페인 생성 실패',
          message: '캠페인 생성에 실패했습니다. 다시 시도해주세요.',
        })
      },
    },
  })

  // API 응답을 컴포넌트 형식으로 변환
  const campaigns: Campaign[] =
    data?.results?.map((campaign) => ({
      id: String(campaign.campaign_id),
      name: campaign.title,
      budgetDisplay: formatPrice(campaign.total_price, { includeWon: true }),
      status:
        (Object.keys(statusMapping).find(
          (key) => statusMapping[key as CampaignStatus] === campaign.status
        ) as CampaignStatus) || 'planning',
      imageUrl: campaign.image, // API의 image 필드 사용
      type: campaign.type as 'ai' | 'user',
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

  const handleCreateCampaign = (campaignName: string) => {
    createCampaignMutation.mutate({
      data: {
        title: campaignName,
      },
    })
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-screen-3xl mx-auto">
        {/* 페이지 타이틀 */}
        <div className="xl:pt- pb-8 sm:pt-8 sm:pb-8 md:pt-8 md:pb-8 lg:pt-8 lg:pb-8 xl:pb-8">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl leading-tight font-semibold tracking-tight text-gray-900 sm:text-3xl md:text-3xl lg:text-4xl">
              캠페인 리스트
            </h1>
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex cursor-pointer items-center gap-2 rounded-full bg-gray-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-black sm:px-5 sm:py-2.5 sm:text-base"
            >
              <Plus className="h-4 w-4 sm:h-5 sm:w-5" />
              캠페인 생성
            </button>
          </div>
        </div>

        {/* 상태 필터 섹션 */}
        <div className="mb-8 flex flex-wrap gap-3 sm:mb-10 sm:gap-3.5 md:mb-12 md:gap-4 lg:mb-14 xl:mb-16">
          {statusTabs.map((status) => (
            <button
              key={status}
              onClick={() => handleStatusChange(status)}
              disabled={isLoading}
              className={`flex h-9 cursor-pointer items-center justify-center rounded-full px-3 py-2 text-xs tracking-tight transition-all sm:h-9 sm:px-3.5 sm:py-2.5 sm:text-sm md:h-10 md:px-4 md:text-sm ${
                selectedStatus === status
                  ? 'font-medium text-gray-900 ring-1 ring-gray-900'
                  : 'border border-gray-200 text-gray-600 hover:border-gray-300'
              } ${isLoading ? 'cursor-not-allowed opacity-50' : ''} `}
            >
              {statusDisplayMap[status]}
            </button>
          ))}
        </div>

        {/* 캠페인 카드 그리드 섹션 */}
        <div>
          {isLoading ? (
            // 스켈레톤 로딩
            <div className="grid animate-pulse grid-cols-2 gap-4 sm:grid-cols-2 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {[...Array(30)].map((_, i) => (
                <div key={i} className="w-full">
                  {/* 이미지 스켈레톤 */}
                  <div className="aspect-square w-full rounded-2xl bg-gray-200 sm:rounded-2xl md:rounded-3xl"></div>
                  {/* 텍스트 스켈레톤 */}
                  <div className="mt-3 space-y-2 px-1 sm:mt-4 sm:px-1.5 md:mt-5 md:px-2">
                    <div className="h-4 w-3/4 rounded bg-gray-200"></div>
                    <div className="h-3 w-1/2 rounded bg-gray-200"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {campaigns.map((campaign) => (
                  <div
                    key={campaign.id}
                    onClick={() => handleCampaignClick(campaign.id)}
                    className="group cursor-pointer"
                  >
                    {/* 카드 컨테이너 */}
                    <div className="w-full">
                      {/* 이미지 영역 */}
                      <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-gray-100 sm:rounded-2xl md:rounded-3xl">
                        <img
                          src={campaign.imageUrl || '/image/campaign-thumbnail.png'}
                          alt={campaign.name}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        {/* 상태 뱃지 */}
                        <div className="absolute top-3 left-3 sm:top-4 sm:left-4 md:top-5 md:left-5">
                          <span className="rounded-full border border-gray-200 bg-white px-2.5 py-1.5 text-xs tracking-tight text-gray-900 sm:px-3 sm:py-2 sm:text-xs md:text-sm">
                            {statusDisplayMap[campaign.status]}
                          </span>
                        </div>
                      </div>
                      {/* 텍스트 영역 */}
                      <div className="mt-3 px-1 sm:mt-4 sm:px-1.5 md:mt-5 md:px-2">
                        <div className="flex items-center gap-2">
                          <h3 className="truncate text-sm leading-snug font-semibold tracking-tight text-gray-900 sm:text-base md:text-base">
                            {campaign.name}
                          </h3>
                          {campaign.type === 'ai' && (
                            <span className="shrink-0 rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-medium text-purple-700 sm:text-xs">
                              AI 생성
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs leading-snug tracking-tight text-gray-600 sm:mt-1 sm:text-sm md:text-sm">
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
                  <p className="text-center text-base text-gray-600 sm:text-lg">
                    {statusDisplayMap[selectedStatus]} 상태의 캠페인이 없습니다.
                  </p>
                </div>
              )}

              {/* 페이지네이션 */}
              {!isLoading && data && data.count > 0 && Math.ceil(data.count / pageSize) > 1 && (
                <div className="flex items-center justify-center gap-2 pb-20">
                  <button
                    className="cursor-pointer rounded-lg p-2 transition-colors hover:bg-gray-100 disabled:opacity-50"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                  >
                    <ChevronLeft className="h-5 w-5 text-gray-900" />
                  </button>

                  {/* Page Numbers */}
                  {Array.from({ length: Math.min(5, Math.ceil(data.count / pageSize)) }, (_, i) => {
                    const totalPages = Math.ceil(data.count / pageSize)
                    let pageNum
                    if (totalPages <= 5) {
                      pageNum = i + 1
                    } else if (currentPage <= 3) {
                      pageNum = i + 1
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i
                    } else {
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

                  {currentPage < Math.ceil(data.count / pageSize) - 2 &&
                    Math.ceil(data.count / pageSize) > 5 && (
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

                  <button
                    className="cursor-pointer rounded-lg p-2 transition-colors hover:bg-gray-100 disabled:opacity-50"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === Math.ceil(data.count / pageSize)}
                  >
                    <ChevronLeft className="h-5 w-5 rotate-180 text-gray-900" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* 캠페인 생성 모달 */}
      <CreateCampaignModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onConfirm={handleCreateCampaign}
      />
    </div>
  )
}
