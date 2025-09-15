'use client'

import { useState, useRef, useEffect } from 'react'
import Image from 'next/image'
import { useAICampaignReportStore } from '@/stores/ai-campaign-report-store'
import type { Media } from '@/lib/server/mockDb'

interface MediaCardProps {
  media: Media
  quantity: number
  onQuantityChange: (mediaId: string, quantity: number) => void
  reportStatus: string
}

export function MediaCard({ media, quantity, onQuantityChange, reportStatus }: MediaCardProps) {
  const { isEditMode, deleteMedia, canDeleteMedia } = useAICampaignReportStore()
  const [isDeleting, setIsDeleting] = useState(false)
  const deleteButtonRef = useRef<HTMLButtonElement>(null)

  const handleDelete = () => {
    if (!canDeleteMedia()) {
      console.warn('Cannot delete: at least one media must remain')
      return
    }

    setIsDeleting(true)
    // 애니메이션 후 삭제
    setTimeout(() => {
      deleteMedia(media.id)
      // 포커스를 다음 카드로 이동
      const nextCard = document.querySelector('[data-media-card]:not([data-deleting="true"])') as HTMLElement
      if (nextCard) {
        const nextButton = nextCard.querySelector('[aria-label*="삭제"]') as HTMLButtonElement
        nextButton?.focus()
      }
    }, 300)
  }

  // 수정 모드 진입 시 첫 번째 X 버튼에 포커스
  useEffect(() => {
    if (isEditMode && deleteButtonRef.current) {
      const allDeleteButtons = document.querySelectorAll('[aria-label*="삭제"]')
      if (allDeleteButtons[0] === deleteButtonRef.current) {
        deleteButtonRef.current.focus()
      }
    }
  }, [isEditMode])

  const formatPrice = (price: number) => {
    if (price >= 10000000) {
      const amount = Math.floor(price / 10000000)
      const remainder = Math.floor((price % 10000000) / 1000000)
      if (remainder > 0) {
        return `${amount}천 ${remainder}백만`
      }
      return `${amount}천만`
    } else if (price >= 1000000) {
      return `${Math.floor(price / 1000000)}백만`
    } else if (price >= 10000) {
      return `${Math.floor(price / 10000)}만`
    } else {
      return `${price.toLocaleString()}`
    }
  }

  const calculateSubtotal = () => {
    return media.price * quantity
  }

  const subtotal = calculateSubtotal()

  return (
    <div
      data-media-card
      data-deleting={isDeleting}
      className={`flex flex-col gap-3 sm:gap-4 lg:gap-5 w-full max-w-[240px] sm:max-w-[260px] md:max-w-[265px] lg:max-w-[270px] xl:max-w-[273px] mx-auto transition-all duration-300 ${
        isDeleting ? 'opacity-0 scale-95' : 'opacity-100 scale-100'
      }`}
    >
      <div className="relative aspect-square w-full rounded-[24px] overflow-hidden bg-gray-100 cursor-pointer">
        {/* X 버튼 - 수정 모드에서만 표시 */}
        {isEditMode && (
          <button
            ref={deleteButtonRef}
            onClick={handleDelete}
            className="absolute top-5 right-5 z-10 w-8 h-8 bg-black/60 hover:bg-black/80 rounded-full flex items-center justify-center transition-colors duration-200"
            aria-label={`${media.name} 매체 삭제`}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path
                d="M12 4L4 12M4 4L12 12"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}

        {media.imageUrl ? (
          <Image
            src={media.imageUrl}
            alt={media.name}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 273px"
            className="object-cover"
            onClick={() => {
              if (!isEditMode) {
                window.location.href = `/media/${media.id}`
              }
            }}
          />
        ) : (
          <div className="flex items-center justify-center h-full text-gray-400">
            이미지 없음
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2 sm:gap-2.5 pl-1.5 sm:pl-2 pr-3 sm:pr-4">
        <div className="flex flex-col gap-0.5">
          <h3 className="text-[14px] sm:text-[15px] lg:text-[16px] font-semibold text-[#111111] leading-[1.4] sm:leading-[1.5] tracking-[-0.35px] sm:tracking-[-0.4px]">
            {media.name}
          </h3>
          <p className="text-[12px] sm:text-[13px] lg:text-[14px] text-[#767676] leading-[1.4] sm:leading-[1.5] tracking-[-0.3px] sm:tracking-[-0.35px]">
            {media.exposureInfo}
          </p>
          <p className="text-[12px] sm:text-[13px] lg:text-[14px] text-[#767676] leading-[1.4] sm:leading-[1.5] tracking-[-0.3px] sm:tracking-[-0.35px]">
            {formatPrice(media.price)} 원/월
          </p>
        </div>

        <div className="flex items-center justify-between">
          <div className="text-[14px] sm:text-[15px] md:text-[16px] lg:text-[17px] xl:text-[18px] font-semibold text-[#111111] leading-[1.3] sm:leading-[1.4] tracking-[-0.4px] sm:tracking-[-0.45px] whitespace-nowrap">
            {formatPrice(subtotal)}원
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 lg:gap-2.5">
            <button
              onClick={() => onQuantityChange(media.id, quantity - 1)}
              disabled={quantity <= 1 || reportStatus !== 'planning'}
              aria-label={`${media.name} 개월 수 감소`}
              aria-disabled={quantity <= 1 || reportStatus !== 'planning'}
              className={`w-8 h-8 sm:w-9 sm:h-9 lg:w-10 lg:h-10 rounded-[500px] bg-white border flex items-center justify-center ${
                quantity <= 1 || reportStatus !== 'planning'
                  ? 'border-[#E5E5EC] text-gray-400 cursor-not-allowed'
                  : 'border-[#E5E5EC] text-[#111111] hover:bg-gray-50'
              }`}
            >
              <div className="w-[6px] sm:w-[7px] lg:w-[8.889px] h-[1px] sm:h-[1px] lg:h-[1.111px] bg-[#111111] rounded-[500px]" />
            </button>
            <span
              aria-live="polite"
              aria-atomic="true"
              className="text-[12px] sm:text-[13px] lg:text-[14px] text-[#111111] min-w-[45px] sm:min-w-[50px] lg:min-w-[60px] text-center tracking-[-0.3px] sm:tracking-[-0.35px]"
            >
              {quantity}개월
            </span>
            <button
              onClick={() => onQuantityChange(media.id, quantity + 1)}
              disabled={reportStatus !== 'planning'}
              aria-label={`${media.name} 개월 수 증가`}
              aria-disabled={reportStatus !== 'planning'}
              className={`w-8 h-8 sm:w-9 sm:h-9 lg:w-10 lg:h-10 rounded-[500px] bg-white border flex items-center justify-center ${
                reportStatus !== 'planning'
                  ? 'border-[#E5E5EC] text-gray-400 cursor-not-allowed'
                  : 'border-[#E5E5EC] text-[#111111] hover:bg-gray-50'
              }`}
            >
              <div className="relative w-[6px] h-[6px] sm:w-[7px] sm:h-[7px] lg:w-[8.889px] lg:h-[8.889px]">
                <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[1px] sm:h-[1px] lg:h-[1.111px] bg-[#111111] rounded-[500px]" />
                <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[1px] sm:w-[1px] lg:w-[1.111px] bg-[#111111] rounded-[500px]" />
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}