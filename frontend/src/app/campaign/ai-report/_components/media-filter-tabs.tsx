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
    cancelChanges
  } = useAICampaignReportStore()
  const [showCancelModal, setShowCancelModal] = useState(false)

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
            <button className="flex items-center justify-center w-10 h-10 bg-[#F7F7FB] rounded-[100px]">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="5" r="1.5" fill="#111111"/>
                <circle cx="12" cy="12" r="1.5" fill="#111111"/>
                <circle cx="12" cy="19" r="1.5" fill="#111111"/>
              </svg>
            </button>
          )}
        </div>
      </div>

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
    </div>
  )
}