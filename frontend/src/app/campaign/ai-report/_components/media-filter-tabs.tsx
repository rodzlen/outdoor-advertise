'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAICampaignReportStore } from '@/stores/ai-campaign-report-store'
import type { MediaCategory } from '@/lib/server/mockDb'
import { ModalVariants } from '@/components/ui/modal/modal-variants'

import { useModal } from '@/components/ui/modal/use-modal'
const categories: { value: MediaCategory; label: string }[] = [
  { value: 'all', label: '전체' },
  { value: 'billboard', label: '전광판 광고' },
  { value: 'subway', label: '지하철 광고' },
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
    report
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
          <path d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" stroke="#111111" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      ),
      onClick: () => {
        moreMenuModal.close()
        shareModal.open()
      }
    },
    {
      label: '이름 변경',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" stroke="#111111" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" stroke="#111111" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      ),
      onClick: () => {
        moreMenuModal.close()
        setTempCampaignName(globalCampaignName)
        renameModal.open()
      },
      divider: true
    },
    {
      label: '삭제',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <path d="M3 6H21M8 6V4C8 3.44772 8.44772 3 9 3H15C15.5523 3 16 3.44772 16 4V6M19 6V20C19 20.5523 18.5523 21 18 21H6C5.44772 21 5 20.5523 5 20V6H19Z" stroke="#111111" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      ),
      onClick: () => {
        moreMenuModal.close()
        deleteModal.open()
      },
      divider: true
    }
  ]

  return (
    <div className="relative mt-8">
      <div className="flex items-center gap-4">
        {categories.map((category) => (
          <button
            key={category.value}
            onClick={() => setSelectedCategory(category.value)}
            className={`px-4 py-2.5 h-10 rounded-[100px] border transition-all duration-200 text-[14px] tracking-[-0.35px] ${
              selectedCategory === category.value
                ? 'border-neutral-800 border-[1.5px] bg-white text-neutral-800 font-normal'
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
            className={`flex items-center gap-2 px-4 py-2 h-10 rounded-[100px] text-[14px] tracking-[-0.35px] transition-all duration-200 ${
              isEditMode
                ? 'bg-neutral-800 text-white'
                : 'bg-neutral-50 text-neutral-800'
            }`}
          >
            {isEditMode ? '수정 완료' : '수정하기'}
          </button>
          {!isEditMode && (
            <button
              onClick={moreMenuModal.open}
              className="flex items-center justify-center w-10 h-10 bg-neutral-50 rounded-[100px] hover:bg-neutral-200 transition-colors"
              aria-label="더보기 메뉴"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="5" r="1.5" fill="#111111"/>
                <circle cx="12" cy="12" r="1.5" fill="#111111"/>
                <circle cx="12" cy="19" r="1.5" fill="#111111"/>
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Cancel Confirmation Modal */}
      <ModalVariants.Confirm
        open={cancelModal.isOpen}
        onClose={cancelModal.close}
        title="변경사항 취소"
        message="변경사항이 저장되지 않습니다. 계속하시겠습니까?"
        confirmText="취소하기"
        cancelText="돌아가기"
        onConfirm={confirmCancel}
      />

      {/* More Menu Modal */}
      <ModalVariants.Menu
        open={moreMenuModal.isOpen}
        onClose={moreMenuModal.close}
        title="더보기"
        menuItems={menuItems}
      />

      {/* Share Modal */}
      <ModalVariants.Share
        open={shareModal.isOpen}
        onClose={shareModal.close}
        onBack={() => {
          shareModal.close()
          moreMenuModal.open()
        }}
      />

      {/* Rename Modal */}
      <ModalVariants.Form
        open={renameModal.isOpen}
        onClose={renameModal.close}
        title="캠페인 이름 변경"
        showBackButton
        onBack={() => {
          renameModal.close()
          moreMenuModal.open()
        }}
        formContent={
          <div className="bg-white border border-neutral-200 rounded-full px-4 py-4">
            <input
              type="text"
              value={tempCampaignName}
              onChange={(e) => setTempCampaignName(e.target.value)}
              className="w-full text-[16px] text-neutral-800 outline-none"
              placeholder="캠페인 이름을 입력하세요"
            />
          </div>
        }
        submitText={isRenaming ? "저장 중..." : "저장"}
        cancelText="취소"
        onSubmit={async () => {
          setIsRenaming(true)
          try {
            // API call to update campaign name
            const campaignId = report?.campaignId || report?.id

            if (!campaignId) {
              throw new Error('캠페인 ID를 찾을 수 없습니다.')
            }

            if (!tempCampaignName.trim()) {
              throw new Error('캠페인 이름을 입력해주세요.')
            }

            // Update campaign name via API
            const response = await fetch(`/api/campaigns/${campaignId}`, {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                name: tempCampaignName.trim()
              }),
            })

            if (!response.ok) {
              const errorData = await response.json()
              throw new Error(errorData.error || '캠페인 이름 변경에 실패했습니다.')
            }

            // Update local state - 이제 store의 setCampaignName이 report도 함께 업데이트함
            setGlobalCampaignName(tempCampaignName)

            renameModal.close()
            renameCompleteModal.open()
          } catch (error) {
            console.error('Failed to rename campaign:', error)
            renameModal.close()
            alert(error instanceof Error ? error.message : '캠페인 이름 변경에 실패했습니다.')
          } finally {
            setIsRenaming(false)
          }
        }}
      />

      {/* Delete Confirmation Modal */}
      <ModalVariants.Confirm
        open={deleteModal.isOpen}
        onClose={deleteModal.close}
        title="이 캠페인을 삭제하시겠어요?"
        message="캠페인이 영구적으로 삭제됩니다."
        confirmText={isDeleting ? "삭제 중..." : "삭제"}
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
      <ModalVariants.Alert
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
      <ModalVariants.Alert
        open={errorModal.isOpen}
        onClose={errorModal.close}
        title="삭제에 실패했습니다"
        message="캠페인 삭제 중 오류가 발생했습니다. 다시 시도해주세요."
        onConfirm={errorModal.close}
      />

      {/* Rename Complete Modal */}
      <ModalVariants.Alert
        open={renameCompleteModal.isOpen}
        onClose={renameCompleteModal.close}
        title="변경이 완료되었습니다"
        onConfirm={renameCompleteModal.close}
      />
    </div>
  )
}