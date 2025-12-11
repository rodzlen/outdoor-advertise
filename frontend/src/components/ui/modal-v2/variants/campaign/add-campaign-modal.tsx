'use client'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { Modal } from '../../core/modal'
import { Button } from '@/components/ui/button'
import { CreateCampaignModal } from './create-campaign-modal'
import { CampaignSuccessModal } from './campaign-success-modal'
import { useV1CampaignsListQuery } from '@/generated/swagger/CampaignsList/CampaignsList.query'
import { useV1CampaignsMediaCreateMutation } from '@/generated/swagger/CampaignsCreateCampaignMedia/CampaignsCreateCampaignMedia.query'
import { useV1CampaignsCreateCreateMutation } from '@/generated/swagger/CampaignsCreate/CampaignsCreate.query'
import Image from 'next/image'
import { useNotification } from '@/app/(admin)/admin/_components/notification'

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
  periodType?: '개월' | '주'
}

interface AddCampaignModalProps {
  open: boolean
  onClose: () => void
  mediaData: MediaData
}

export function AddCampaignModal({ open, onClose, mediaData }: AddCampaignModalProps) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { addNotification } = useNotification()
  const [addingToCampaign, setAddingToCampaign] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showSuccessModal, setShowSuccessModal] = useState(false)
  const [newCampaignId, setNewCampaignId] = useState<string | null>(null)
  const [isNewCampaign, setIsNewCampaign] = useState(false)

  // 캠페인 목록 조회 (계획중 상태만)
  const {
    data: campaignsData,
    isLoading: loading,
    error: queryError,
    refetch: refetchCampaigns,
  } = useV1CampaignsListQuery({
    variables: {
      query: {
        size: 100, // 캠페인 목록을 충분히 많이 가져오기
        status: '계획중', // 계획중 상태의 캠페인만 조회
      },
    },
    options: {
      enabled: open,
    },
  })

  // 캠페인에 매체 추가
  const addMediaMutation = useV1CampaignsMediaCreateMutation({
    options: {
      onSuccess: (data, variables) => {
        setNewCampaignId(variables.campaignId.toString())
        // isNewCampaign은 이미 createCampaignMutation에서 설정되므로 여기서는 변경하지 않음
        setShowSuccessModal(true)
        onClose()
      },
      onError: (error) => {
        console.error('Failed to add media to campaign:', error)
        addNotification({
          type: 'error',
          title: '매체 추가 실패',
          message: '매체 추가에 실패했습니다. 다시 시도해주세요.',
        })
      },
      onSettled: () => {
        setAddingToCampaign(null)
      },
    },
  })

  // 새 캠페인 생성
  const createCampaignMutation = useV1CampaignsCreateCreateMutation({
    options: {
      onSuccess: (data) => {
        const newCampaignId = data.campaign_id.toString()
        setNewCampaignId(newCampaignId)
        setIsNewCampaign(true)
        setShowCreateModal(false)

        // 새 캠페인에 매체 자동 추가
        handleAddToCampaign(newCampaignId, true)

        onClose()
        // 캠페인 목록 새로고침
        refetchCampaigns()

        // 모든 탭의 캠페인 리스트 캐시 무효화 (크로스탭 동기화)
        queryClient.invalidateQueries({
          queryKey: ['V_1_CAMPAIGNS_LIST'],
        })
      },
      onError: (error) => {
        console.error('Failed to create campaign:', error)
        addNotification({
          type: 'error',
          title: '캠페인 생성 실패',
          message: '캠페인 생성에 실패했습니다. 다시 시도해주세요.',
        })
      },
    },
  })

  // 캠페인 데이터 변환
  const campaigns =
    campaignsData?.results?.map((campaign) => ({
      id: campaign.campaign_id.toString(),
      name: campaign.title || '제목 없음',
      thumbnail: campaign.image,
      status: campaign.status || 'planning',
      createdAt: new Date().toISOString(),
    })) || []

  const error = queryError?.message || null

  const handleAddToCampaign = async (campaignId: string, isFromNewCampaign = false) => {
    setAddingToCampaign(campaignId)

    // 기존 캠페인에 추가하는 경우에만 isNewCampaign을 false로 설정
    if (!isFromNewCampaign) {
      setIsNewCampaign(false)
    }

    // API 요청 데이터 구성
    const requestData = {
      media_id: parseInt(mediaData.mediaId),
      options: mediaData.optionIds.map((id) => parseInt(id)),
      campaign_id: parseInt(campaignId),
      period_value: mediaData.duration,
      period_type: mediaData.periodType || '개월',
      price: mediaData.totalPrice,
    }

    addMediaMutation.mutate({
      campaignId: parseInt(campaignId),
      data: requestData,
    })
  }

  const handleCreateNewCampaign = () => {
    setShowCreateModal(true)
  }

  const handleConfirmCreate = async (campaignName: string) => {
    createCampaignMutation.mutate({
      data: {
        title: campaignName,
      },
    })
  }

  const handleSuccessConfirm = () => {
    if (newCampaignId) {
      router.push(`/campaigns/${newCampaignId}`)
    }
    setShowSuccessModal(false)
  }

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        size="md"
        position="center"
        overlayClassName="z-[101]"
        contentClassName="z-[101]"
      >
        <Modal.Header>캠페인 추가</Modal.Header>

        <Modal.Body className="max-h-[60vh] overflow-y-auto px-6 py-6">
          {loading ? (
            <div className="flex h-96 items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-gray-900"></div>
            </div>
          ) : error ? (
            <div className="py-8 text-center">
              <p className="mb-4 text-red-500">{error}</p>
              <Button onClick={() => refetchCampaigns()} variant="outline">
                다시 시도
              </Button>
            </div>
          ) : (
            <>
              <div>
                {campaigns.length === 0 ? (
                  <div className="py-8 text-center text-gray-500">
                    <p>아직 생성된 캠페인이 없습니다.</p>
                    <p className="mt-2 text-sm">새 캠페인을 만들어보세요!</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 justify-items-center gap-4">
                    {campaigns.map((campaign) => (
                      <button
                        key={campaign.id}
                        onClick={() => handleAddToCampaign(campaign.id)}
                        disabled={addingToCampaign === campaign.id}
                        className="group flex flex-col items-center gap-4 transition-all disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <div className="relative h-[160px] w-[160px] overflow-hidden rounded-3xl bg-gray-100">
                          {campaign.thumbnail ? (
                            <Image
                              src={campaign.thumbnail}
                              alt={campaign.name}
                              fill
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-gray-200 to-gray-300">
                              <span className="text-2xl font-medium text-gray-500">
                                {campaign.name.charAt(0).toUpperCase()}
                              </span>
                            </div>
                          )}
                          {addingToCampaign === campaign.id && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                              <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-white"></div>
                            </div>
                          )}
                        </div>
                        <div className="w-[160px] text-center">
                          <p className="line-clamp-2 text-sm leading-normal font-normal tracking-tight text-gray-900">
                            {campaign.name}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </Modal.Body>

        <Modal.Footer className="px-6 pt-4 pb-8">
          <button
            onClick={handleCreateNewCampaign}
            className="w-full rounded-full bg-gray-900 px-5 py-3 transition-colors hover:bg-black"
          >
            <span className="text-sm font-semibold tracking-tight whitespace-nowrap text-white">
              캠페인 만들기
            </span>
          </button>
        </Modal.Footer>
      </Modal>

      <CreateCampaignModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onConfirm={handleConfirmCreate}
      />

      <CampaignSuccessModal
        open={showSuccessModal}
        isNewCampaign={isNewCampaign}
        onClose={() => {
          setShowSuccessModal(false)
          setNewCampaignId(null)
        }}
        onConfirm={handleSuccessConfirm}
      />
    </>
  )
}
