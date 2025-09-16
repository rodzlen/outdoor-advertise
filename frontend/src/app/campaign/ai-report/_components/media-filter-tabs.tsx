'use client'

import { useState, useEffect } from 'react'
import { useAICampaignReportStore } from '@/stores/ai-campaign-report-store'
import type { MediaCategory } from '@/lib/server/mockDb'

const categories: { value: MediaCategory; label: string }[] = [
  { value: 'all', label: '전체' },
  { value: 'billboard', label: '전광판 광고' },
  { value: 'subway', label: '지하철 광고' },
  { value: 'busStop', label: '버스정류장 광고' },
  { value: 'apartment', label: '아파트 엘리베이터 광고' },
]

export function MediaFilterTabs() {
  const {
    selectedCategory,
    setSelectedCategory,
    isEditMode,
    setEditMode,
    saveChanges,
    cancelChanges,
    campaignName: globalCampaignName,
    setCampaignName: setGlobalCampaignName
  } = useAICampaignReportStore()
  const [showCancelModal, setShowCancelModal] = useState(false)
  const [showMoreMenu, setShowMoreMenu] = useState(false)
  const [showShareModal, setShowShareModal] = useState(false)
  const [showRenameModal, setShowRenameModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [showDeleteCompleteModal, setShowDeleteCompleteModal] = useState(false)
  const [showRenameCompleteModal, setShowRenameCompleteModal] = useState(false)
  const [tempCampaignName, setTempCampaignName] = useState('')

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
      setShowCancelModal(true)
    }
  }

  const confirmCancel = () => {
    cancelChanges()
    setShowCancelModal(false)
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

  return (
    <div className="relative mt-8">
      <div className="flex items-center gap-4">
        {categories.map((category) => (
          <button
            key={category.value}
            onClick={() => setSelectedCategory(category.value)}
            className={`px-4 py-2.5 h-10 rounded-[100px] border transition-all duration-200 text-[14px] tracking-[-0.35px] ${
              selectedCategory === category.value
                ? 'border-[#111111] border-[1.5px] bg-white text-[#111111] font-normal'
                : 'border-[#E5E5EC] bg-white text-[#555555] hover:border-gray-400'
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
                ? 'bg-[#111111] text-white'
                : 'bg-[#F7F7FB] text-[#111111]'
            }`}
          >
            {isEditMode ? '수정 완료' : '수정하기'}
          </button>
          {!isEditMode && (
            <button
              onClick={() => setShowMoreMenu(true)}
              className="flex items-center justify-center w-10 h-10 bg-[#F7F7FB] rounded-[100px] hover:bg-[#E5E5EC] transition-colors"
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

      {/* More 메뉴 모달 */}
      {showMoreMenu && (
        <>
          {/* 배경 딤 처리 */}
          <div
            className="fixed inset-0 z-[60]"
            style={{ backgroundColor: 'rgba(0, 0, 0, 0.6)' }}
            onClick={() => setShowMoreMenu(false)}
          />

          {/* 모달 */}
          <div
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[61] bg-white rounded-3xl overflow-hidden w-[360px]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 헤더 */}
            <div className="flex items-center justify-center h-[60px] px-2 relative">
              <h2 className="text-[16px] font-semibold text-[#111111]">더보기</h2>
              <button
                onClick={() => setShowMoreMenu(false)}
                className="absolute right-4 p-2 rounded-full hover:bg-gray-100 transition-colors"
                aria-label="닫기"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M8 8L16 16M16 8L8 16" stroke="#111111" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </div>

            {/* 메뉴 아이템들 */}
            <div className="py-6">
              {/* 공유하기 */}
              <button
                className="w-full px-6 py-3 flex items-center justify-between hover:bg-[#F7F7FB] transition-colors"
                onClick={() => {
                  setShowMoreMenu(false)
                  setShowShareModal(true)
                }}
              >
                <div className="flex items-center gap-4">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <path d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" stroke="#111111" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  <span className="text-[16px] text-[#111111]">공유하기</span>
                </div>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M9 6L15 12L9 18" stroke="#111111" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>

              {/* 구분선 */}
              <div className="h-px bg-[#F1F1F5] mx-6 my-0"></div>

              {/* 이름 변경 */}
              <button
                className="w-full px-6 py-3 flex items-center justify-between hover:bg-[#F7F7FB] transition-colors"
                onClick={() => {
                  setShowMoreMenu(false)
                  setTempCampaignName(globalCampaignName) // 현재 이름을 임시 상태에 복사
                  setShowRenameModal(true)
                }}
              >
                <div className="flex items-center gap-4">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" stroke="#111111" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" stroke="#111111" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  <span className="text-[16px] text-[#111111]">이름 변경</span>
                </div>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M9 6L15 12L9 18" stroke="#111111" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>

              {/* 구분선 */}
              <div className="h-px bg-[#F1F1F5] mx-6 my-0"></div>

              {/* 삭제 */}
              <button
                className="w-full px-6 py-3 flex items-center justify-between hover:bg-[#F7F7FB] transition-colors"
                onClick={() => {
                  setShowMoreMenu(false)
                  setShowDeleteModal(true)
                }}
              >
                <div className="flex items-center gap-4">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <path d="M3 6H21M8 6V4C8 3.44772 8.44772 3 9 3H15C15.5523 3 16 3.44772 16 4V6M19 6V20C19 20.5523 18.5523 21 18 21H6C5.44772 21 5 20.5523 5 20V6H19Z" stroke="#111111" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  <span className="text-[16px] text-[#111111]">삭제</span>
                </div>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M9 6L15 12L9 18" stroke="#111111" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </div>
          </div>
        </>
      )}

      {/* 공유하기 모달 */}
      {showShareModal && (
        <>
          {/* 배경 딤 처리 */}
          <div
            className="fixed inset-0 z-[60]"
            style={{ backgroundColor: 'rgba(0, 0, 0, 0.6)' }}
            onClick={() => setShowShareModal(false)}
          />

          {/* 모달 */}
          <div
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[61] bg-white rounded-3xl overflow-hidden w-[360px]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 헤더 */}
            <div className="flex items-center justify-center h-[60px] px-2 relative">
              <h2 className="text-[16px] font-semibold text-[#111111]">공유하기</h2>
              <button
                onClick={() => setShowShareModal(false)}
                className="absolute left-4 p-2 rounded-full hover:bg-gray-100 transition-colors"
                aria-label="뒤로가기"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M15 18L9 12L15 6" stroke="#111111" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </div>

            {/* 링크복사 버튼 */}
            <div className="flex flex-col items-center gap-3 py-10">
              <button
                onClick={() => {
                  // 현재 URL을 클립보드에 복사
                  const currentUrl = window.location.href
                  navigator.clipboard.writeText(currentUrl).then(() => {
                    alert('링크가 복사되었습니다!')
                    setShowShareModal(false)
                  }).catch(() => {
                    alert('링크 복사에 실패했습니다.')
                  })
                }}
                className="flex flex-col items-center gap-3 p-4 hover:bg-[#F7F7FB] rounded-lg transition-colors"
              >
                {/* 링크 아이콘 */}
                <div className="w-12 h-12 bg-[#CCCCCC] rounded-full flex items-center justify-center relative">
                  <div className="absolute w-[14px] h-[18px] bg-white border border-[#CCCCCC] rounded-sm left-[13px] top-[18px]"></div>
                  <div className="absolute w-[14px] h-[18px] bg-white border border-[#CCCCCC] rounded-sm left-[20px] top-[12px]"></div>
                </div>
                <span className="text-[16px] text-[#111111]">링크복사</span>
              </button>
            </div>
          </div>
        </>
      )}

      {/* 이름 변경 모달 */}
      {showRenameModal && (
        <>
          {/* 배경 딤 처리 */}
          <div
            className="fixed inset-0 z-[60]"
            style={{ backgroundColor: 'rgba(0, 0, 0, 0.6)' }}
            onClick={() => setShowRenameModal(false)}
          />

          {/* 모달 */}
          <div
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[61] bg-white rounded-3xl overflow-hidden w-[360px]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 헤더 */}
            <div className="flex items-center justify-center h-[60px] px-2 relative">
              <h2 className="text-[16px] font-semibold text-[#111111]">캠페인 이름 변경</h2>
              <button
                onClick={() => setShowRenameModal(false)}
                className="absolute left-4 p-2 rounded-full hover:bg-gray-100 transition-colors"
                aria-label="뒤로가기"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M15 18L9 12L15 6" stroke="#111111" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </div>

            {/* 입력 필드 */}
            <div className="px-6 pt-6 pb-8 border-b border-[#F1F1F5]">
              <div className="bg-white border border-[#E5E5EC] rounded-full px-4 py-4">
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
                onClick={() => setShowRenameModal(false)}
                className="px-5 py-3.5 bg-white text-[14px] text-[#555555] rounded-full hover:bg-gray-50 transition-colors"
              >
                취소
              </button>
              <button
                onClick={() => {
                  // 전역 상태에 캠페인 이름 저장
                  setGlobalCampaignName(tempCampaignName)
                  setShowRenameModal(false)
                  setShowRenameCompleteModal(true)
                }}
                className="px-5 py-3.5 bg-[#111111] text-[14px] font-semibold text-white rounded-full hover:bg-gray-800 transition-colors min-w-[120px]"
              >
                저장
              </button>
            </div>
          </div>
        </>
      )}

      {/* 취소 확인 모달 */}
      {showCancelModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full mx-4">
            <h3 className="text-lg font-semibold mb-2">변경사항 취소</h3>
            <p className="text-gray-600 mb-4">
              변경사항이 저장되지 않습니다. 계속하시겠습니까?
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowCancelModal(false)}
                className="px-4 py-2 border border-[#E5E5EC] rounded-lg text-[#111111] hover:bg-gray-50 transition-colors"
              >
                돌아가기
              </button>
              <button
                onClick={confirmCancel}
                className="px-4 py-2 bg-[#111111] text-white rounded-lg hover:bg-gray-800 transition-colors"
              >
                취소하기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 삭제 확인 모달 */}
      {showDeleteModal && (
        <>
          {/* 배경 딤 처리 */}
          <div
            className="fixed inset-0 z-[60]"
            style={{ backgroundColor: 'rgba(0, 0, 0, 0.6)' }}
            onClick={() => setShowDeleteModal(false)}
          />

          {/* 모달 */}
          <div
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[61] bg-white rounded-3xl overflow-hidden w-[360px]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 헤더 */}
            <div className="flex items-center h-[60px] px-2 relative">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="absolute left-4 p-2 rounded-full hover:bg-gray-100 transition-colors"
                aria-label="뒤로가기"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M15 18L9 12L15 6" stroke="#111111" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </div>

            {/* 본문 */}
            <div className="flex flex-col items-center gap-2 px-2.5 py-6">
              <h3 className="text-[16px] font-semibold text-[#111111] text-center">
                이 캠페인을 삭제하시겠어요?
              </h3>
              <p className="text-[14px] text-[#767676] text-center">
                캠페인이 영구적으로 삭제됩니다.
              </p>
            </div>

            {/* 하단 버튼 */}
            <div className="flex items-center justify-between px-6 py-3">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="px-5 py-3.5 bg-white text-[14px] text-[#555555] rounded-full hover:bg-gray-50 transition-colors"
              >
                취소
              </button>
              <button
                onClick={() => {
                  // TODO: 실제 삭제 로직 구현
                  console.log('캠페인 삭제')
                  setShowDeleteModal(false)
                  setShowDeleteCompleteModal(true)
                }}
                className="px-5 py-3.5 bg-[#111111] text-[14px] font-semibold text-white rounded-full hover:bg-gray-800 transition-colors min-w-[120px]"
              >
                삭제
              </button>
            </div>
          </div>
        </>
      )}

      {/* 삭제 완료 모달 */}
      {showDeleteCompleteModal && (
        <>
          {/* 배경 딤 처리 */}
          <div
            className="fixed inset-0 z-[60]"
            style={{ backgroundColor: 'rgba(0, 0, 0, 0.6)' }}
            onClick={() => setShowDeleteCompleteModal(false)}
          />

          {/* 모달 */}
          <div
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[61] bg-white rounded-3xl overflow-hidden w-[360px]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 헤더 (빈 헤더) */}
            <div className="h-[60px]"></div>

            {/* 본문 */}
            <div className="flex flex-col items-center gap-2 px-2.5 py-6">
              <h3 className="text-[16px] font-semibold text-[#111111] text-center">
                삭제가 완료되었습니다
              </h3>
            </div>

            {/* 하단 버튼 */}
            <div className="flex items-center justify-center px-6 pb-6 pt-3">
              <button
                onClick={() => {
                  setShowDeleteCompleteModal(false)
                  // TODO: 캠페인 리스트 페이지로 이동
                  console.log('캠페인 리스트로 이동')
                }}
                className="px-5 py-3.5 bg-[#111111] text-[14px] font-semibold text-white rounded-full hover:bg-gray-800 transition-colors min-w-[120px]"
              >
                확인
              </button>
            </div>
          </div>
        </>
      )}

      {/* 이름 변경 완료 모달 */}
      {showRenameCompleteModal && (
        <>
          {/* 배경 딤 처리 */}
          <div
            className="fixed inset-0 z-[60]"
            style={{ backgroundColor: 'rgba(0, 0, 0, 0.6)' }}
            onClick={() => setShowRenameCompleteModal(false)}
          />

          {/* 모달 */}
          <div
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[61] bg-white rounded-3xl overflow-hidden w-[360px]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 헤더 (빈 헤더) */}
            <div className="h-[60px]"></div>

            {/* 본문 */}
            <div className="flex flex-col items-center gap-2 px-2.5 py-6">
              <h3 className="text-[16px] font-semibold text-[#111111] text-center">
                변경이 완료되었습니다
              </h3>
            </div>

            {/* 하단 버튼 */}
            <div className="flex items-center justify-center px-6 pb-6 pt-3">
              <button
                onClick={() => {
                  setShowRenameCompleteModal(false)
                }}
                className="px-5 py-3.5 bg-[#111111] text-[14px] font-semibold text-white rounded-full hover:bg-gray-800 transition-colors min-w-[120px]"
              >
                확인
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}