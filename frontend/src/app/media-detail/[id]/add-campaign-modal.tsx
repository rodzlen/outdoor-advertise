'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { X } from 'lucide-react'
import Image from 'next/image'
import { CreateCampaignModal } from './create-campaign-modal'
import { CampaignSuccessModal } from './campaign-success-modal'

interface Campaign {
  id: string
  name: string
  thumbnail?: string
  status: 'planning' | 'inquiring' | 'active' | 'completed'
  createdAt: string
}

interface MediaData {
  mediaId: string
  mediaName: string
  optionIds: string[]
  options: Array<{ id: string; name: string; price?: number }>
  duration: number
  totalPrice: number
}

interface AddCampaignModalProps {
  open: boolean
  onClose: () => void
  mediaData: MediaData
}

export function AddCampaignModal({ open, onClose, mediaData }: AddCampaignModalProps) {
  const router = useRouter()
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [addingToCampaign, setAddingToCampaign] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showSuccessModal, setShowSuccessModal] = useState(false)
  const [newCampaignId, setNewCampaignId] = useState<string | null>(null)
  const [isNewCampaign, setIsNewCampaign] = useState(false)  // 새 캠페인 여부 추적

  useEffect(() => {
    if (open) {
      fetchCampaigns()
    }
  }, [open])

  const fetchCampaigns = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch('/api/campaigns?status=planning')
      if (!response.ok) {
        throw new Error('캠페인 목록을 불러올 수 없습니다.')
      }
      const data = await response.json()
      setCampaigns(data.data || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : '오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }

  const handleAddToCampaign = async (campaignId: string) => {
    setAddingToCampaign(campaignId)
    try {
      const response = await fetch(`/api/campaigns/${campaignId}/media`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          mediaId: mediaData.mediaId,
          options: mediaData.optionIds.map((optionId, index) => ({
            optionId,
            duration: mediaData.duration,
            price: mediaData.options[index]?.price || 0
          }))
        }),
      })

      if (!response.ok) {
        throw new Error('캠페인에 추가할 수 없습니다.')
      }

      // 캠페인 ID 저장
      setNewCampaignId(campaignId)

      // 기존 캠페인에 추가
      setIsNewCampaign(false)
      setShowSuccessModal(true)
    } catch (err) {
      alert(err instanceof Error ? err.message : '오류가 발생했습니다.')
    } finally {
      setAddingToCampaign(null)
    }
  }

  const handleCreateNewCampaign = () => {
    setShowCreateModal(true)
  }

  const handleConfirmNewCampaign = async (campaignName: string) => {
    try {
      // 새 캠페인 생성 API 호출
      const response = await fetch('/api/campaigns', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: campaignName,
          status: 'planning',
          advertiserType: 'enterprise',
          budget: mediaData.totalPrice,
          selectedMedia: [{
            mediaId: mediaData.mediaId,
            mediaName: mediaData.mediaName,
            options: mediaData.optionIds.map((optionId, index) => ({
              optionId,
              duration: mediaData.duration,
              price: mediaData.options[index]?.price || 0
            })),
            addedAt: new Date().toISOString()
          }]
        }),
      })

      if (!response.ok) {
        throw new Error('캠페인 생성에 실패했습니다.')
      }

      const data = await response.json()

      // 캠페인 ID 저장
      setNewCampaignId(data.data.id)

      // 새 캠페인 생성
      setIsNewCampaign(true)
      setShowCreateModal(false)
      setShowSuccessModal(true)
    } catch (err) {
      alert(err instanceof Error ? err.message : '오류가 발생했습니다.')
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 bg-[#111111]/60 z-101 flex items-center justify-center p-4">
      <div className="bg-white rounded-[24px] w-full max-w-[420px] overflow-hidden">
        {/* 헤더 */}
        <div className="h-16 bg-white flex items-center justify-center relative border-b border-gray-200">
          <h2 className="text-xl text-[#111111]">캠페인 추가</h2>
          <button
            onClick={onClose}
            className="absolute right-6 top-5 hover:bg-[#F7F7FB] rounded-full p-1 transition-colors"
          >
            <X className="w-6 h-6 text-[#111111]" />
          </button>
        </div>

        {/* 컨텐츠 */}
        <div className="p-6 max-h-[60vh] overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-[#767676]">캠페인 목록을 불러오는 중...</div>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-12">
              <p className="text-[#767676] mb-4">{error}</p>
              <button
                onClick={fetchCampaigns}
                className="px-4 py-2 bg-[#111111] text-white rounded-full text-sm hover:bg-[#222222] transition-colors"
              >
                다시 시도
              </button>
            </div>
          ) : campaigns.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <p className="text-[#767676] mb-6">아직 생성된 캠페인이 없습니다</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-10">
              {campaigns.map((campaign) => (
                <button
                  key={campaign.id}
                  onClick={() => handleAddToCampaign(campaign.id)}
                  disabled={addingToCampaign === campaign.id}
                  className="group cursor-pointer"
                >
                  <div className="w-[172px] h-[220px]">
                    {/* 썸네일 이미지 */}
                    <div className="w-[172px] h-[172px] rounded-[24px] overflow-hidden bg-gray-100 relative group-hover:bg-[#F7F7FB] transition-colors">
                      {campaign.thumbnail ? (
                        <Image
                          src={campaign.thumbnail}
                          alt={campaign.name}
                          fill
                          sizes="172px"
                          className="object-cover"
                          onError={(e) => {
                            // 이미지 로드 실패 시 대체 처리
                            const target = e.target as HTMLImageElement
                            target.style.display = 'none'
                          }}
                        />
                      ) : null}
                      {!campaign.thumbnail && (
                        <div className="w-full h-full flex items-center justify-center text-[#999999]">
                          <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
                            <path d="M19 3H5C3.9 3 3 3.9 3 5V19C3 20.1 3.9 21 5 21H19C20.1 21 21 20.1 21 19V5C21 3.9 20.1 3 19 3ZM19 19H5V5H19V19Z" fill="currentColor"/>
                            <path d="M11 7H13V17H11V7Z" fill="currentColor"/>
                            <path d="M7 11H17V13H7V11Z" fill="currentColor"/>
                          </svg>
                        </div>
                      )}
                      {addingToCampaign === campaign.id && (
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                          <div className="text-white text-sm">추가 중...</div>
                        </div>
                      )}
                    </div>
                    {/* 캠페인 이름 */}
                    <p className="mt-4 text-center text-[16px] text-[#222222] line-clamp-2">
                      {campaign.name}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* 구분선 */}
          {campaigns.length > 0 && (
            <div className="absolute right-2 top-1/2 -translate-y-1/2 w-px h-[120px] bg-[#999999] rounded-full" />
          )}
        </div>

        {/* 푸터 */}
        <div className="h-20 bg-white px-[30px] flex items-center justify-center border-t border-gray-100">
          <button
            onClick={handleCreateNewCampaign}
            className="w-full h-12 bg-[#111111] text-white text-[15px] font-semibold rounded-full hover:bg-[#222222] transition-colors"
          >
            캠페인 만들기
          </button>
        </div>
      </div>

      {/* 새 캠페인 만들기 모달 */}
      <CreateCampaignModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onConfirm={handleConfirmNewCampaign}
      />

      {/* 캠페인 생성/추가 성공 모달 */}
      <CampaignSuccessModal
        open={showSuccessModal}
        isNewCampaign={isNewCampaign}
        onClose={() => {
          setShowSuccessModal(false)
          onClose()
        }}
        onConfirm={() => {
          setShowSuccessModal(false)
          onClose()
          if (newCampaignId) {
            router.push(`/campaigns/${newCampaignId}`)
          }
        }}
      />
    </div>
  )
}