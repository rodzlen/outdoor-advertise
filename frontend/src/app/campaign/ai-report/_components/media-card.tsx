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
    if (price === 0) return '0'

    const eok = Math.floor(price / 100000000)
    const man = Math.floor((price % 100000000) / 10000)
    const rest = price % 10000

    const parts: string[] = []

    // 억 단위
    if (eok > 0) {
      parts.push(`${eok}억`)
    }

    // 만 단위 (천만, 백만 표현)
    if (man > 0) {
      if (man >= 1000) {
        const cheon = Math.floor(man / 1000)
        const baek = Math.floor((man % 1000) / 100)
        if (baek > 0) {
          parts.push(`${cheon}천${baek}백만`)
        } else {
          parts.push(`${cheon}천만`)
        }
      } else if (man >= 100) {
        const baek = Math.floor(man / 100)
        const sip = man % 100
        if (sip > 0) {
          parts.push(`${baek}백${sip}만`)
        } else {
          parts.push(`${baek}백만`)
        }
      } else {
        parts.push(`${man}만`)
      }
    }

    // 만 단위 미만
    if (rest > 0 && parts.length === 0) {
      parts.push(rest.toLocaleString())
    }

    return parts.join(' ')
  }

  const calculateSubtotal = () => {
    return media.price * quantity
  }

  const subtotal = calculateSubtotal()

  return (
    <div
      data-media-card
      data-deleting={isDeleting}
      className={`flex flex-col gap-2 sm:gap-3 lg:gap-4 w-full transition-all duration-300 ${
        isDeleting ? 'opacity-0 scale-95' : 'opacity-100 scale-100'
      }`}
    >
      <div className="relative aspect-square w-full rounded-lg sm:rounded-xl lg:rounded-2xl xl:rounded-3xl overflow-hidden bg-gray-100 cursor-pointer">
        {/* X 버튼 - 수정 모드에서만 표시 */}
        {isEditMode && (
          <button
            ref={deleteButtonRef}
            onClick={handleDelete}
            className="absolute top-2 right-2 sm:top-3 sm:right-3 lg:top-4 lg:right-4 xl:top-5 xl:right-5 z-10 w-6 h-6 sm:w-7 sm:h-7 lg:w-8 lg:h-8 bg-black/60 hover:bg-black/80 rounded-full flex items-center justify-center transition-colors duration-200"
            aria-label={`${media.name} 매체 삭제`}
          >
            <svg className="w-3 h-3 sm:w-3.5 sm:h-3.5 lg:w-4 lg:h-4" viewBox="0 0 16 16" fill="none">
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
                window.location.href = `/media-detail/${media.id}`
              }
            }}
          />
        ) : (
          <div className="flex items-center justify-center h-full text-gray-400">
            이미지 없음
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1 sm:gap-1.5 lg:gap-2 px-1 sm:px-2 lg:px-3">
        <div className="flex flex-col gap-0.5">
          <h3 className="text-xs sm:text-sm lg:text-base font-semibold text-gray-900 leading-tight tracking-tight line-clamp-1">
            {media.name}
          </h3>
          <p className="text-[10px] sm:text-xs lg:text-sm text-gray-500 leading-tight tracking-tight line-clamp-1">
            {media.exposureInfo}
          </p>
          <p className="text-[10px] sm:text-xs lg:text-sm text-gray-500 leading-tight tracking-tight">
            {formatPrice(media.price)} 원/월
          </p>
        </div>

        <div className="flex flex-col gap-1 sm:gap-1.5 lg:gap-2">
          <div className="text-sm sm:text-base lg:text-lg font-bold text-gray-900 leading-tight tracking-tight">
            {formatPrice(subtotal)}원
          </div>
          <div className="flex items-center gap-1 sm:gap-1.5 lg:gap-2 mt-1 sm:mt-1.5 lg:mt-2">
            <button
              onClick={() => onQuantityChange(media.id, quantity - 1)}
              disabled={quantity <= 1 || reportStatus !== 'planning'}
              aria-label={`${media.name} 개월 수 감소`}
              aria-disabled={quantity <= 1 || reportStatus !== 'planning'}
              className={`w-6 h-6 sm:w-7 sm:h-7 lg:w-8 lg:h-8 rounded-full bg-white border sm:border-2 flex items-center justify-center transition-all hover:scale-105 ${
                quantity <= 1 || reportStatus !== 'planning'
                  ? 'border-gray-300 text-gray-400 cursor-not-allowed'
                  : 'border-gray-300 text-gray-900 hover:bg-gray-50 hover:border-gray-400'
              }`}
            >
              <div className="w-2 sm:w-2.5 lg:w-3 h-0.5 bg-gray-900 rounded-full" />
            </button>
            <span
              aria-live="polite"
              aria-atomic="true"
              className="text-xs sm:text-sm font-medium text-gray-900 min-w-[45px] sm:min-w-[50px] lg:min-w-[60px] text-center tracking-tight"
            >
              {quantity}개월
            </span>
            <button
              onClick={() => onQuantityChange(media.id, quantity + 1)}
              disabled={quantity >= 12 || reportStatus !== 'planning'}
              aria-label={`${media.name} 개월 수 증가`}
              aria-disabled={quantity >= 12 || reportStatus !== 'planning'}
              className={`w-6 h-6 sm:w-7 sm:h-7 lg:w-8 lg:h-8 rounded-full bg-white border sm:border-2 flex items-center justify-center transition-all hover:scale-105 ${
                quantity >= 12 || reportStatus !== 'planning'
                  ? 'border-gray-300 text-gray-400 cursor-not-allowed'
                  : 'border-gray-300 text-gray-900 hover:bg-gray-50 hover:border-gray-400'
              }`}
            >
              <div className="relative w-2 h-2 sm:w-2.5 sm:h-2.5 lg:w-3 lg:h-3">
                <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-0.5 bg-gray-900 rounded-full" />
                <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-0.5 bg-gray-900 rounded-full" />
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}