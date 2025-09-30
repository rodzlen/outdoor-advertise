'use client'

import { useState, useRef } from 'react'
import Image from 'next/image'
import type { MediaItem, CampaignFeatures } from '../../types'

export interface MediaCardProps {
  media: MediaItem
  features?: Partial<CampaignFeatures>
  onQuantityChange?: (mediaId: string, quantity: number) => void
  onDelete?: (mediaId: string) => void
  onSelect?: (mediaId: string) => void
  className?: string
  showPrice?: boolean
  showQuantity?: boolean
  showActions?: boolean
  isEditMode?: boolean
  canDelete?: boolean
}

export function MediaCard({
  media,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  features = {},
  onQuantityChange,
  onDelete,
  onSelect,
  className = '',
  showPrice = true,
  showQuantity = true,
  showActions = true,
  isEditMode = false,
  canDelete = true,
}: MediaCardProps) {
  const [isDeleting, setIsDeleting] = useState(false)
  const [localQuantity, setLocalQuantity] = useState(media.quantity || 1)
  const deleteButtonRef = useRef<HTMLButtonElement>(null)

  // 수량 변경 핸들러
  const handleQuantityChange = (delta: number) => {
    const newQuantity = Math.max(1, localQuantity + delta)
    setLocalQuantity(newQuantity)
    onQuantityChange?.(media.id, newQuantity)
  }

  // 삭제 핸들러
  const handleDelete = () => {
    if (!canDelete) {
      console.warn('Cannot delete: deletion is disabled')
      return
    }

    setIsDeleting(true)
    // 애니메이션 후 삭제
    setTimeout(() => {
      onDelete?.(media.id)
      // 포커스를 다음 카드로 이동
      const nextCard = document.querySelector(
        '[data-media-card]:not([data-deleting="true"])'
      ) as HTMLElement
      if (nextCard) {
        const nextButton = nextCard.querySelector('[aria-label*="삭제"]') as HTMLButtonElement
        nextButton?.focus()
      }
    }, 300)
  }

  // 가격 포맷팅
  const formatPrice = (price: number) => {
    if (price >= 10000000) {
      return `${Math.floor(price / 10000000)}천만원`
    } else if (price >= 1000000) {
      return `${Math.floor(price / 1000000)}백만원`
    } else if (price >= 10000) {
      return `${Math.floor(price / 10000)}만원`
    } else {
      return `${price.toLocaleString()}원`
    }
  }

  // 총액 계산
  const totalPrice = media.price * localQuantity

  return (
    <div
      data-media-card
      data-media-id={media.id}
      data-deleting={isDeleting}
      className={`relative overflow-hidden rounded-2xl bg-white transition-all duration-300 ${
        isDeleting ? 'scale-95 opacity-0' : ''
      } ${className}`}
      style={{
        boxShadow: '0px 2px 8px 0px rgba(0,0,0,0.08)',
      }}
    >
      {/* 수정 모드 삭제 버튼 */}
      {isEditMode && showActions && (
        <button
          ref={deleteButtonRef}
          onClick={handleDelete}
          className="absolute -top-2 -right-2 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-[#111111] text-white transition-colors hover:bg-gray-800"
          aria-label={`${media.name} 삭제`}
          disabled={!canDelete}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path
              d="M3.5 3.5L10.5 10.5M10.5 3.5L3.5 10.5"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </button>
      )}

      {/* 이미지 영역 */}
      <div className="relative h-[200px] bg-gray-100">
        {media.imageUrl ? (
          <Image
            src={media.imageUrl}
            alt={media.name}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-gray-400">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
              <rect
                x="3"
                y="3"
                width="18"
                height="18"
                rx="2"
                stroke="currentColor"
                strokeWidth="2"
              />
              <circle cx="8.5" cy="8.5" r="1.5" fill="currentColor" />
              <path
                d="M21 15L16 10L4 22"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </div>
        )}
      </div>

      {/* 정보 영역 */}
      <div className="p-4">
        <h3 className="mb-1 line-clamp-1 text-[16px] font-semibold text-[#111111]">{media.name}</h3>
        <p className="mb-3 line-clamp-1 text-[14px] text-[#767676]">
          {typeof media.location === 'string' ? media.location : media.location.address}
        </p>

        {/* 가격 정보 */}
        {showPrice && (
          <div className="mb-3 flex items-baseline gap-1">
            <span className="text-[20px] font-bold text-[#111111]">{formatPrice(media.price)}</span>
            <span className="text-[12px] text-[#767676]">/ 4주</span>
          </div>
        )}

        {/* 수량 조절 */}
        {showQuantity && (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-[14px] text-[#555555]">수량</span>
              <div className="flex items-center gap-0">
                <button
                  onClick={() => handleQuantityChange(-1)}
                  className="flex h-8 w-8 items-center justify-center rounded-l-lg border border-r-0 border-[#E5E5EC] text-[#999999] transition-colors hover:bg-gray-100"
                  aria-label="수량 감소"
                  disabled={localQuantity <= 1 || isEditMode}
                >
                  <svg width="12" height="2" viewBox="0 0 12 2" fill="none">
                    <path
                      d="M1 1H11"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
                <div className="flex h-8 w-12 items-center justify-center border-t border-b border-[#E5E5EC] text-[14px] font-medium text-[#111111]">
                  {localQuantity}
                </div>
                <button
                  onClick={() => handleQuantityChange(1)}
                  className="flex h-8 w-8 items-center justify-center rounded-r-lg border border-l-0 border-[#E5E5EC] text-[#999999] transition-colors hover:bg-gray-100"
                  aria-label="수량 증가"
                  disabled={isEditMode}
                >
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path
                      d="M6 1V11M1 6H11"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              </div>
            </div>
            <span className="text-[14px] font-semibold text-[#111111]">
              {formatPrice(totalPrice)}
            </span>
          </div>
        )}

        {/* 선택 가능한 경우 */}
        {onSelect && !isEditMode && (
          <button
            onClick={() => onSelect(media.id)}
            className="mt-3 w-full rounded-lg bg-[#F7F7FB] py-2 text-[14px] font-medium text-[#111111] transition-colors hover:bg-[#E5E5EC]"
          >
            선택하기
          </button>
        )}
      </div>
    </div>
  )
}
