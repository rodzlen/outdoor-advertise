'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAICampaignReportStore } from '@/stores/ai-campaign-report-store'
import type { MediaCategory } from '@/types/entities'
import { ConfirmModal, AlertModal } from '@/components/ui/modal-v2'
import { useModal } from '@/components/ui/modal-v2/hooks/use-modal'
const categories: { value: MediaCategory; label: string }[] = [
  { value: 'all', label: '전체' },
  { value: 'billboard', label: '전광판 광고' },
  { value: 'busStop', label: '버스정류장 광고' },
  { value: 'apartment', label: '아파트 엘리베이터 광고' },
]

export function MediaFilterTabs() {
  const router = useRouter()
  const {
    selectedCategory,
    setSelectedCategory,
    isEditMode,
    setEditMode,
    saveChanges,
    cancelChanges,
    campaignName: globalCampaignName,
    setCampaignName: setGlobalCampaignName,
    report,
  } = useAICampaignReportStore()
  const [tempCampaignName, setTempCampaignName] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)
  const [isRenaming, setIsRenaming] = useState(false)

  // Modal hooks
  const cancelModal = useModal()
  const moreMenuModal = useModal()
  const shareModal = useModal()
  const renameModal = useModal()
  const deleteModal = useModal()
  const deleteCompleteModal = useModal()
  const renameCompleteModal = useModal()
  const errorModal = useModal()

  const handleEditToggle = () => {
    if (isEditMode) {
      // 수정 모드 종료 시 변경사항 저장
      saveChanges()
      setEditMode(false)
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

  // ESC 키 처리
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isEditMode) {
        handleCancel()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isEditMode])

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
    <div className="relative mt-8">
      <div className="flex items-center gap-4">
        {categories.map((category) => (
          <button
            key={category.value}
            onClick={() => setSelectedCategory(category.value)}
            className={`flex h-10 items-center rounded-[100px] border px-4 py-[9.5px] text-[14px] tracking-[-0.35px] transition-all duration-200 ${
              selectedCategory === category.value
                ? 'border-[1.5px] border-neutral-800 bg-white font-normal text-neutral-800'
                : 'border-neutral-200 bg-white text-neutral-600 hover:border-gray-400'
            }`}
          >
            {category.label}
          </button>
        ))}

        {/* 수정하기 버튼 - Figma 디자인에 따라 추가 */}
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={handleEditToggle}
            aria-pressed={isEditMode}
            aria-label={isEditMode ? '수정 완료하기' : '수정 모드 시작하기'}
            className={`flex h-10 items-center gap-2 rounded-[100px] px-4 py-2 text-[14px] tracking-[-0.35px] transition-all duration-200 ${
              isEditMode ? 'bg-neutral-800 text-white' : 'bg-neutral-50 text-neutral-800'
            }`}
          >
            {isEditMode ? '수정 완료' : '수정하기'}
          </button>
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
      </div>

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

      {/* TODO: Menu, Share, Rename modals - implement when needed */}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        open={deleteModal.isOpen}
        onClose={deleteModal.close}
        title="이 캠페인을 삭제하시겠어요?"
        message="캠페인이 영구적으로 삭제됩니다."
        confirmText={isDeleting ? '삭제 중...' : '삭제'}
        cancelText="취소"
        onConfirm={async () => {
          setIsDeleting(true)
          try {
            // API call to delete campaign
            const campaignId = report?.campaignId || report?.id

            if (!campaignId) {
              throw new Error('캠페인 ID를 찾을 수 없습니다.')
            }

            const response = await fetch(`/api/campaigns/${campaignId}`, {
              method: 'DELETE',
            })

            if (!response.ok) {
              const errorData = await response.json()
              throw new Error(errorData.error || '캠페인 삭제에 실패했습니다.')
            }

            // Close delete modal and show success modal
            deleteModal.close()
            deleteCompleteModal.open()
          } catch (error) {
            console.error('Failed to delete campaign:', error)
            deleteModal.close()
            // Show error modal instead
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
        title="삭제에 실패했습니다"
        message="캠페인 삭제 중 오류가 발생했습니다. 다시 시도해주세요."
        onConfirm={errorModal.close}
      />

      {/* Rename Complete Modal */}
      <AlertModal
        open={renameCompleteModal.isOpen}
        onClose={renameCompleteModal.close}
        title="변경이 완료되었습니다"
        onConfirm={renameCompleteModal.close}
      />
    </div>
  )
}
