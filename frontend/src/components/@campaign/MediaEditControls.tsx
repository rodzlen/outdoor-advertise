'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { useAICampaignReportStore } from '@/stores/ai-campaign-report-store'
import { ConfirmModal, AlertModal } from '@/components/ui/modal-v2'
import { useModal } from '@/components/ui/modal-v2/hooks/use-modal'
import { useV1CampaignsPartialUpdateMutation, useV1CampaignsUpdatePartialUpdateMutation } from '@/generated/swagger/CampaignsUpdate/CampaignsUpdate.query'
import { useV1CampaignsDeleteDestroy2Mutation } from '@/generated/swagger/CampaignsMediaDelete/CampaignsMediaDelete.query'
import { useV1CampaignsDeleteDestroyMutation } from '@/generated/swagger/CampaignsDelete/CampaignsDelete.query'
import { QUERY_KEY_CAMPAIGNS_LIST_API } from '@/generated/swagger/CampaignsList/CampaignsList.query'
import { QUERY_KEY_CAMPAIGNS_DETAIL_API } from '@/generated/swagger/CampaignsDetail/CampaignsDetail.query'
import type { CampaignMediaUpdateFormRequestType } from '@/generated/swagger/@types/data-contracts'
import { useNotification } from '@/app/(admin)/admin/_components/notification'

interface MediaEditControlsProps {
  campaignMedias?: Array<{
    id: string
    campaignItemId: number
  }>
}

export function MediaEditControls({ campaignMedias = [] }: MediaEditControlsProps) {
  const router = useRouter()
  const params = useParams()
  const queryClient = useQueryClient()
  const { addNotification } = useNotification()
  const campaignId = params?.id ? parseInt(params.id as string) : null
  
  const {
    isEditMode,
    setEditMode,
    saveChanges,
    cancelChanges,
    campaignName: globalCampaignName,
    setCampaignName: setGlobalCampaignName,
    report,
    changedOptions,
    mediaQuantities,
    deletedMediaIds,
  } = useAICampaignReportStore()
  
  // 편집 권한 확인: planning 상태에서만 편집 가능
  const canEdit = report?.status === 'planning'
  const [tempCampaignName, setTempCampaignName] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)

  // API Mutations
  const campaignUpdateMutation = useV1CampaignsPartialUpdateMutation({}) // 캠페인 이름 변경용
  const mediaUpdateMutation = useV1CampaignsUpdatePartialUpdateMutation({}) // 매체 옵션/수량 변경용
  const deleteMutation = useV1CampaignsDeleteDestroy2Mutation({})
  const campaignDeleteMutation = useV1CampaignsDeleteDestroyMutation({
    options: {
      onSuccess: () => {
        // 캠페인 삭제 성공 시 캠페인 리스트 쿼리 무효화
        queryClient.invalidateQueries({ 
          queryKey: QUERY_KEY_CAMPAIGNS_LIST_API.V_1_CAMPAIGNS_LIST(),
          exact: false 
        })
      }
    }
  })

  // Modal hooks
  const cancelModal = useModal()
  const moreMenuModal = useModal()
  const shareModal = useModal()
  const renameModal = useModal()
  const deleteModal = useModal()
  const deleteCompleteModal = useModal()
  const renameCompleteModal = useModal()
  const errorModal = useModal()
  const successModal = useModal()

  // Helper function to get campaign_item_id from media_id
  const getCampaignItemId = (mediaId: string): number | null => {
    const media = campaignMedias.find(m => m.id === mediaId)
    return media?.campaignItemId || null
  }

  const handleEditToggle = async () => {
    if (isEditMode) {
      if (!campaignId) {
        errorModal.open()
        return
      }

      setIsProcessing(true)
      try {
        // 1. 삭제는 이제 즉시 처리되므로 수정완료 시에는 삭제 로직 불필요
        const currentStore = useAICampaignReportStore.getState()

        // 2. 변경사항을 API 형식으로 변환 (삭제된 미디어는 제외)
        const updateItems: CampaignMediaUpdateFormRequestType[] = []
        
        // 옵션 변경된 미디어들 (존재하는 미디어만 처리)
        Object.entries(currentStore.changedOptions).forEach(([mediaId, optionData]) => {
          const campaignItemId = getCampaignItemId(mediaId)
          // 실제 존재하는 미디어인지 확인 (삭제된 미디어 제외)
          if (!campaignItemId || !campaignMedias.find(m => m.id === mediaId)) return
          
          updateItems.push({
            campaign_item_id: campaignItemId,
            option_ids: optionData.optionIds,
            period_value: currentStore.mediaQuantities[mediaId] || 1,
          })
        })
        
        // 수량만 변경된 미디어들 (옵션 변경 없고, 존재하는 미디어만)
        Object.entries(currentStore.mediaQuantities).forEach(([mediaId, quantity]) => {
          if (!currentStore.changedOptions[mediaId]) {
            const campaignItemId = getCampaignItemId(mediaId)
            // 실제 존재하는 미디어인지 확인 (삭제된 미디어 제외)
            if (!campaignItemId || !campaignMedias.find(m => m.id === mediaId)) return
            
            updateItems.push({
              campaign_item_id: campaignItemId,
              period_value: quantity,
            })
          }
        })

        // 변경사항이 있으면 API 호출
        if (updateItems.length > 0) {
          await mediaUpdateMutation.mutateAsync({
            campaignId,
            data: { campaign_items: updateItems },
          })
        }

        // 성공 처리
        setEditMode(false)
        
        // 쿼리 무효화하여 데이터 새로고침 (await로 완료 대기)
        await queryClient.invalidateQueries({ 
          queryKey: QUERY_KEY_CAMPAIGNS_DETAIL_API.V_1_CAMPAIGNS_RETRIEVE({ campaignId })
        })
        
        // 데이터 새로고침 후 상태 초기화
        saveChanges()
        successModal.open()
      } catch (error) {
        console.error('Failed to save changes:', error)
        // 에러가 발생해도 상태 초기화 (중복 요청 방지)
        saveChanges()
        errorModal.open()
      } finally {
        setIsProcessing(false)
      }
    } else {
      // 수정 모드 진입
      setEditMode(true)
    }
  }

  const handleCancel = () => {
    if (isEditMode) {
      cancelModal.open()
    }
  }

  const confirmCancel = () => {
    cancelChanges()
    cancelModal.close()
  }


  // Menu items for more menu modal
  const menuItems = [
    {
      label: '공유하기',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <path
            d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
            stroke="#111111"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ),
      onClick: () => {
        moreMenuModal.close()
        shareModal.open()
      },
      divider: true,
    },
    {
      label: '이름 변경',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <path
            d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"
            stroke="#111111"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"
            stroke="#111111"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ),
      onClick: () => {
        moreMenuModal.close()
        setTempCampaignName(globalCampaignName)
        renameModal.open()
      },
      divider: true,
    },
    {
      label: '삭제',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <path
            d="M3 6H21M8 6V4C8 3.44772 8.44772 3 9 3H15C15.5523 3 16 3.44772 16 4V6M19 6V20C19 20.5523 18.5523 21 18 21H6C5.44772 21 5 20.5523 5 20V6H19Z"
            stroke="#111111"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ),
      onClick: () => {
        moreMenuModal.close()
        deleteModal.open()
      },
      divider: true,
    },
  ]

  return (
    <>
      {canEdit && (
        <div className="flex items-center gap-2">
          <button
            onClick={handleEditToggle}
            disabled={isProcessing}
            aria-pressed={isEditMode}
            aria-label={isEditMode ? '수정 완료하기' : '수정 모드 시작하기'}
            className={`flex h-10 items-center gap-2 rounded-[100px] px-4 py-2 text-[14px] tracking-[-0.35px] transition-all duration-200 ${
              isEditMode 
                ? 'bg-neutral-800 text-white hover:bg-neutral-700' 
                : 'bg-neutral-50 text-neutral-800 hover:bg-neutral-200'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {isProcessing ? '저장 중...' : isEditMode ? '수정 완료' : '수정하기'}
          </button>
          {isEditMode && (
            <button
              onClick={handleCancel}
              disabled={isProcessing}
              className="flex h-10 items-center gap-2 rounded-[100px] px-4 py-2 text-[14px] tracking-[-0.35px] transition-all duration-200 bg-neutral-100 text-neutral-600 hover:bg-neutral-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              취소
            </button>
          )}
          {!isEditMode && (
            <button
              onClick={moreMenuModal.open}
              className="flex h-10 w-10 items-center justify-center rounded-[100px] bg-neutral-50 transition-colors hover:bg-neutral-200"
              aria-label="더보기 메뉴"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="5" r="1.5" fill="#111111" />
                <circle cx="12" cy="12" r="1.5" fill="#111111" />
                <circle cx="12" cy="19" r="1.5" fill="#111111" />
              </svg>
            </button>
          )}
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      <ConfirmModal
        open={cancelModal.isOpen}
        onClose={cancelModal.close}
        title="변경사항 취소"
        message="변경사항이 저장되지 않습니다. 계속하시겠습니까?"
        confirmText="취소하기"
        cancelText="돌아가기"
        onConfirm={confirmCancel}
      />

      {/* More Menu Modal */}
      {moreMenuModal.isOpen && (
        <>
          {/* 배경 딤 처리 */}
          <div
            className="fixed inset-0 z-[60]"
            style={{ backgroundColor: 'rgba(0, 0, 0, 0.6)' }}
            onClick={moreMenuModal.close}
          />

          {/* 모달 */}
          <div
            className="fixed top-1/2 left-1/2 z-[61] w-[360px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-3xl bg-white"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 헤더 */}
            <div className="relative flex h-[60px] items-center justify-center px-2">
              <h2 className="text-[16px] font-semibold text-[#111111]">더보기</h2>
              <button
                onClick={moreMenuModal.close}
                className="absolute right-4 rounded-full p-2 transition-colors hover:bg-gray-100"
                aria-label="닫기"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M8 8L16 16M16 8L8 16"
                    stroke="#111111"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>

            {/* 메뉴 아이템들 */}
            <div className="py-6">
              {menuItems.map((item, index) => (
                <div key={index}>
                  <button
                    className="flex w-full items-center justify-between px-6 py-3 transition-colors hover:bg-[#F7F7FB]"
                    onClick={item.onClick}
                  >
                    <div className="flex items-center gap-4">
                      {item.icon}
                      <span className="text-[16px] text-[#111111]">{item.label}</span>
                    </div>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M9 6L15 12L9 18"
                        stroke="#111111"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                  {item.divider && index < menuItems.length - 1 && (
                    <div className="mx-6 my-0 h-px bg-[#F1F1F5]"></div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Share Modal */}
      {shareModal.isOpen && (
        <>
          {/* 배경 딤 처리 */}
          <div
            className="fixed inset-0 z-[60]"
            style={{ backgroundColor: 'rgba(0, 0, 0, 0.6)' }}
            onClick={shareModal.close}
          />

          {/* 모달 */}
          <div
            className="fixed top-1/2 left-1/2 z-[61] w-[360px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-3xl bg-white"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 헤더 */}
            <div className="relative flex h-[60px] items-center justify-center px-2">
              <h2 className="text-[16px] font-semibold text-[#111111]">공유하기</h2>
              <button
                onClick={shareModal.close}
                className="absolute left-4 rounded-full p-2 transition-colors hover:bg-gray-100"
                aria-label="뒤로가기"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M15 18L9 12L15 6"
                    stroke="#111111"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>

            {/* 링크복사 버튼 */}
            <div className="flex flex-col items-center gap-3 py-10">
              <button
                onClick={() => {
                  const currentUrl = window.location.href
                  navigator.clipboard
                    .writeText(currentUrl)
                    .then(() => {
                      addNotification({
                        type: 'success',
                        title: '링크 복사 완료',
                        message: '링크가 복사되었습니다!'
                      })
                      shareModal.close()
                    })
                    .catch(() => {
                      addNotification({
                        type: 'error',
                        title: '링크 복사 실패',
                        message: '링크 복사에 실패했습니다.'
                      })
                    })
                }}
                className="flex flex-col items-center gap-3 rounded-lg p-4 transition-colors hover:bg-[#F7F7FB]"
              >
                {/* 링크 아이콘 */}
                <div className="relative flex h-12 w-12 items-center justify-center rounded-full bg-[#CCCCCC]">
                  <div className="absolute top-[18px] left-[13px] h-[18px] w-[14px] rounded-sm border border-[#CCCCCC] bg-white"></div>
                  <div className="absolute top-[12px] left-[20px] h-[18px] w-[14px] rounded-sm border border-[#CCCCCC] bg-white"></div>
                </div>
                <span className="text-[16px] text-[#111111]">링크복사</span>
              </button>
            </div>
          </div>
        </>
      )}

      {/* Rename Modal */}
      {renameModal.isOpen && (
        <>
          {/* 배경 딤 처리 */}
          <div
            className="fixed inset-0 z-[60]"
            style={{ backgroundColor: 'rgba(0, 0, 0, 0.6)' }}
            onClick={renameModal.close}
          />

          {/* 모달 */}
          <div
            className="fixed top-1/2 left-1/2 z-[61] w-[360px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-3xl bg-white"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 헤더 */}
            <div className="relative flex h-[60px] items-center justify-center px-2">
              <h2 className="text-[16px] font-semibold text-[#111111]">캠페인 이름 변경</h2>
              <button
                onClick={renameModal.close}
                className="absolute left-4 rounded-full p-2 transition-colors hover:bg-gray-100"
                aria-label="뒤로가기"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M15 18L9 12L15 6"
                    stroke="#111111"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>

            {/* 입력 필드 */}
            <div className="border-t border-b border-[#F1F1F5] px-6 pt-6 pb-8">
              <div className="rounded-full border border-[#E5E5EC] bg-white px-4 py-4">
                <input
                  type="text"
                  value={tempCampaignName}
                  onChange={(e) => setTempCampaignName(e.target.value)}
                  className="w-full text-[16px] text-[#111111] outline-none"
                  placeholder="캠페인 이름을 입력하세요"
                />
              </div>
            </div>

            {/* 하단 버튼 */}
            <div className="flex items-center justify-between px-6 py-3">
              <button
                onClick={renameModal.close}
                className="rounded-full bg-white px-5 py-3.5 text-[14px] text-[#555555] transition-colors hover:bg-gray-50"
              >
                취소
              </button>
              <button
                onClick={async () => {
                  if (!campaignId || !tempCampaignName.trim()) {
                    return
                  }
                  
                  try {
                    setIsProcessing(true)
                    
                    // 캠페인 이름(title) 업데이트
                    await campaignUpdateMutation.mutateAsync({
                      campaignId,
                      data: { title: tempCampaignName.trim() }
                    })
                    
                    // 로컬 상태도 업데이트
                    setGlobalCampaignName(tempCampaignName)
                    renameModal.close()
                    renameCompleteModal.open()
                    
                    // 쿼리 무효화하여 데이터 새로고침
                    queryClient.invalidateQueries({ 
                      queryKey: QUERY_KEY_CAMPAIGNS_DETAIL_API.V_1_CAMPAIGNS_RETRIEVE({ campaignId })
                    })
                  } catch (error) {
                    console.error('Failed to update campaign name:', error)
                    renameModal.close()
                    errorModal.open()
                  } finally {
                    setIsProcessing(false)
                  }
                }}
                disabled={!tempCampaignName.trim() || isProcessing}
                className="min-w-[120px] rounded-full bg-[#111111] px-5 py-3.5 text-[14px] font-semibold text-white transition-colors hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isProcessing ? '저장 중...' : '저장'}
              </button>
            </div>
          </div>
        </>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        open={deleteModal.isOpen}
        onClose={deleteModal.close}
        title="이 캠페인을 삭제하시겠어요?"
        message="캠페인이 영구적으로 삭제됩니다."
        confirmText={isDeleting ? '삭제 중...' : '삭제'}
        cancelText="취소"
        onConfirm={async () => {
          if (!campaignId) {
            errorModal.open()
            return
          }

          setIsDeleting(true)
          try {
            // Swagger API를 사용하여 캠페인 삭제
            await campaignDeleteMutation.mutateAsync({
              campaignId,
            })

            // 캠페인 리스트 쿼리 invalidate (모든 상태의 리스트)
            await queryClient.invalidateQueries({ 
              queryKey: QUERY_KEY_CAMPAIGNS_LIST_API.V_1_CAMPAIGNS_LIST(),
              exact: false
            })

            // 성공 시 모달 닫기 및 완료 모달 표시
            deleteModal.close()
            deleteCompleteModal.open()
          } catch (error) {
            console.error('Failed to delete campaign:', error)
            deleteModal.close()
            errorModal.open()
          } finally {
            setIsDeleting(false)
          }
        }}
      />

      {/* Delete Complete Modal */}
      <AlertModal
        open={deleteCompleteModal.isOpen}
        onClose={deleteCompleteModal.close}
        title="삭제가 완료되었습니다"
        onConfirm={() => {
          deleteCompleteModal.close()
          // Navigate to campaigns list
          router.push('/campaigns')
        }}
      />

      {/* Error Modal */}
      <AlertModal
        open={errorModal.isOpen}
        onClose={errorModal.close}
        title="오류가 발생했습니다"
        message="작업 중 오류가 발생했습니다. 다시 시도해주세요."
        onConfirm={errorModal.close}
      />

      {/* Rename Complete Modal */}
      <AlertModal
        open={renameCompleteModal.isOpen}
        onClose={renameCompleteModal.close}
        title="변경이 완료되었습니다"
        onConfirm={renameCompleteModal.close}
      />

      {/* Save Success Modal */}
      <AlertModal
        open={successModal.isOpen}
        onClose={successModal.close}
        title="변경사항이 저장되었습니다"
        onConfirm={successModal.close}
      />
    </>
  )
}
