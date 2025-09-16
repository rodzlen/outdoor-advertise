'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'

type CampaignStatus = 'planning' | 'inquiring' | 'active' | 'completed'

interface Campaign {
  id: string
  name: string
  budgetDisplay: string
  status: CampaignStatus
  imageUrl?: string
}

interface CampaignListContentProps {
  initialCampaigns: Campaign[]
  initialStatus: CampaignStatus
}

// 상태를 한글로 표시하기 위한 매핑
const statusDisplayMap: Record<CampaignStatus, string> = {
  'planning': '계획 중',
  'inquiring': '문의 중',
  'active': '진행 중',
  'completed': '종료'
}

const statusTabs: CampaignStatus[] = ['planning', 'inquiring', 'active', 'completed']

export function CampaignListContent({ initialCampaigns, initialStatus }: CampaignListContentProps) {
  const [campaigns, setCampaigns] = useState<Campaign[]>(initialCampaigns)
  const [selectedStatus, setSelectedStatus] = useState<CampaignStatus>(initialStatus)
  const [loading, setLoading] = useState(false)
  const [isFirstLoad, setIsFirstLoad] = useState(true)
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  // 상태 변경 시 API 호출
  useEffect(() => {
    // 첫 로드가 아닌 경우에만 API 호출
    if (!isFirstLoad) {
      fetchCampaigns(selectedStatus)
    } else {
      // 첫 로드 이후로 설정
      setIsFirstLoad(false)
    }
  }, [selectedStatus])

  const fetchCampaigns = async (status: CampaignStatus) => {
    setLoading(true)
    try {
      const response = await fetch(`/api/campaigns?status=${status}`)
      const data = await response.json()
      setCampaigns(data.data || [])

      // URL 업데이트
      const params = new URLSearchParams(searchParams.toString())
      params.set('status', status)
      router.push(`${pathname}?${params.toString()}`)
    } catch (error) {
      console.error('Failed to fetch campaigns:', error)
      setCampaigns([])
    } finally {
      setLoading(false)
    }
  }

  const handleCampaignClick = (campaignId: string) => {
    router.push(`/campaigns/${campaignId}`)
  }

  const handleStatusChange = (status: CampaignStatus) => {
    setSelectedStatus(status)
  }

  return (
    <div className="min-h-screen bg-white md:px-8 sm:px-8">
      <div className="max-w-screen-2xl mx-auto">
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
              disabled={loading}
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
                ${loading ? 'opacity-50 cursor-not-allowed' : ''}
              `}
            >
              {statusDisplayMap[status]}
            </button>
          ))}
        </div>

        {/* 캠페인 카드 그리드 섹션 */}
        <div>
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <p className="text-base sm:text-lg text-gray-600">로딩 중...</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5">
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
            </>
          )}
        </div>
      </div>
    </div>
  )
}