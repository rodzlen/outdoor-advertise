'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import {
  formatKoreanValue,
  formatPriceParts,
  formatSubtotal,
  getPriceUnitText,
  calculateUnitPrice,
  calculateMediaPrice,
} from '@/lib/utils/price'
import {
  getPeriodLabel,
  getPeriodStep,
  getAdjustedMaxPeriodValue,
  getMinPeriodValue,
  type PeriodType,
} from '@/utils/period'

export type PriceUnit = 'month' | 'week' | 'day' | string

export interface MediaLikeLocationObject {
  address?: string
  city?: string
  district?: string
  lat?: number
  lng?: number
}

export interface MediaLike {
  id: string
  uri?: string
  name: string
  imageUrl?: string
  price: number
  priceUnit?: PriceUnit
  location?: string | MediaLikeLocationObject
  exposureInfo?: string
  category?: string
  quantity?: number
  periodType?: '개월' | '주'
  periodValue?: number
  originPeriodValue?: number // 매체 원래 최소 계약기간
  isPackage?: boolean // 패키지 상품 여부
}

export type MediaCardVariant =
  | 'ai-report'
  | 'grid-item'
  | 'search-tile'
  | 'bookmark-grid'
  | 'campaign-detail'
  | 'media-list'

export interface MediaCardAriaLabels {
  delete?: string
  decrease?: string
  increase?: string
  select?: string
}

export interface MediaCardProps {
  media: MediaLike
  variant?: MediaCardVariant
  className?: string
  showPrice?: boolean
  showName?: boolean
  priceUnitOverride?: PriceUnit
  showQuantity?: boolean
  showActions?: boolean
  isEditMode?: boolean
  canDelete?: boolean
  quantityDisabled?: boolean
  minQuantity?: number
  maxQuantity?: number
  onQuantityChange?: (mediaId: string, quantity: number) => void
  onDelete?: (mediaId: string) => void
  onSelect?: (mediaId: string) => void
  onClick?: (mediaId: string) => void
  onImageClick?: (mediaId: string) => void
  onOptionChange?: (mediaId: string) => void
  ariaLabels?: MediaCardAriaLabels
  overlay?: React.ReactNode
  currencySuffix?: string
}

function getVariantClasses(variant: MediaCardVariant) {
  // 컨테이너/이미지 래퍼/텍스트 패딩 등 핵심 클래스 맵핑
  switch (variant) {
    case 'ai-report':
    case 'campaign-detail':
      return {
        container: 'flex flex-col gap-2 sm:gap-3 lg:gap-4 w-full transition-all duration-300',
        imageWrap:
          'relative aspect-square w-full rounded-lg sm:rounded-xl lg:rounded-2xl xl:rounded-3xl overflow-hidden bg-gray-100 cursor-pointer',
        contentWrap: 'flex flex-col gap-1 sm:gap-1.5 lg:gap-2 px-1 sm:px-2 lg:px-3',
        titleClass:
          'text-xs sm:text-sm lg:text-base font-semibold text-gray-900 leading-tight tracking-tight line-clamp-1',
        metaClass: 'text-[10px] sm:text-xs lg:text-sm text-gray-500 leading-tight tracking-tight',
        priceValueClass:
          'text-sm sm:text-base lg:text-lg font-bold text-gray-900 leading-tight tracking-tight',
        priceUnitClass:
          'text-[10px] sm:text-xs lg:text-sm text-gray-500 leading-tight tracking-tight',
      }
    case 'search-tile':
      return {
        container: 'relative group cursor-pointer block transition-all duration-300',
        imageWrap:
          'relative aspect-square rounded-3xl overflow-hidden bg-gray-100 shadow-sm group-hover:shadow-lg transition-shadow duration-300',
        contentWrap: 'mt-6',
        titleClass: 'text-2xl font-normal text-neutral-800 leading-tight',
        metaClass: 'text-sm text-neutral-500',
        priceValueClass: 'text-lg font-bold text-neutral-800',
        priceUnitClass: 'text-sm text-neutral-500',
      }
    case 'bookmark-grid':
      return {
        container:
          'group relative hover:scale-[1.02] transition-transform duration-200 cursor-pointer',
        imageWrap:
          'relative aspect-square rounded-lg overflow-hidden bg-gray-100 mb-4 group-hover:shadow-lg transition-shadow',
        contentWrap: 'px-2',
        titleClass: 'font-semibold text-gray-900 text-sm mb-1 line-clamp-1',
        metaClass: 'text-gray-600 text-sm mb-2.5',
        priceValueClass: 'font-bold text-gray-900 text-lg',
        priceUnitClass: 'font-bold text-lg ml-0.5',
      }
    case 'media-list':
      return {
        container:
          'group relative hover:scale-[1.02] transition-transform duration-200 cursor-pointer',
        imageWrap:
          'relative aspect-square rounded-2xl overflow-hidden bg-gray-100 mb-4 group-hover:shadow-lg transition-shadow',
        contentWrap: 'px-2',
        titleClass: 'font-semibold text-gray-900 text-sm mb-1 line-clamp-1',
        metaClass: 'text-gray-600 text-sm mb-2.5',
        priceValueClass: 'font-bold text-gray-900 text-lg',
        priceUnitClass: 'font-bold text-lg ml-0.5',
      }
    case 'grid-item':
    default:
      return {
        container: 'relative overflow-hidden rounded-2xl bg-white transition-all duration-300',
        imageWrap: 'relative aspect-square rounded-2xl overflow-hidden bg-gray-100 mb-4',
        contentWrap: 'p-4',
        titleClass: 'text-[16px] font-semibold text-neutral-800 line-clamp-1',
        metaClass: 'text-[14px] text-neutral-500 line-clamp-1',
        priceValueClass: 'text-[20px] font-bold text-neutral-800',
        priceUnitClass: 'text-[12px] text-neutral-500',
      }
  }
}

export function MediaCard({
  media,
  variant = 'grid-item',
  className = '',
  showPrice = true,
  showName = true,
  priceUnitOverride,
  showQuantity = true,
  showActions = true,
  isEditMode = false,
  canDelete = true,
  quantityDisabled,
  minQuantity = 1,
  maxQuantity,
  onQuantityChange,
  onDelete,
  onSelect,
  onClick,
  onImageClick,
  onOptionChange,
  ariaLabels = {},
  overlay,
  currencySuffix,
}: MediaCardProps) {
  const [isDeleting, setIsDeleting] = useState(false)
  const [localQuantity, setLocalQuantity] = useState(media.quantity ?? media.periodValue ?? 1)
  const deleteButtonRef = useRef<HTMLButtonElement>(null)

  // media.quantity 변경 시 localQuantity 동기화 (취소 기능 지원)
  useEffect(() => {
    setLocalQuantity(media.quantity ?? media.periodValue ?? 1)
  }, [media.quantity, media.periodValue])

  const unit = priceUnitOverride ?? media.priceUnit ?? '1월'
  // 새로운 형태 (예: "4주", "1개월")를 직접 사용
  const normalizedUnit = unit

  // 기간 레이블 처리
  const periodLabel = media.periodType ? getPeriodLabel(media.periodType as PeriodType) : '개월'

  // 기간 단위 설정 (1단위 증감)
  const periodStep = media.periodType ? getPeriodStep(media.periodType as PeriodType) : 1

  // 캠페인 편집 모드에서는 originPeriodValue를, 매체 상세에서는 periodValue를 최소값으로 사용
  const minPeriodForCalculation =
    media.originPeriodValue !== undefined
      ? media.originPeriodValue // 캠페인 편집: 매체 원래 최소 계약기간
      : media.periodValue // 매체 상세: 사용자 설정 계약기간

  const adjustedMinQuantity = minPeriodForCalculation
    ? getMinPeriodValue(minPeriodForCalculation)
    : minQuantity
  const adjustedMaxQuantity = media.periodType
    ? getAdjustedMaxPeriodValue(media.periodType as PeriodType)
    : maxQuantity || 12

  // 수량 변경 (1단위로)
  const changeQuantity = (delta: number) => {
    const stepDelta = delta * periodStep
    const next = Math.max(
      adjustedMinQuantity,
      Math.min(adjustedMaxQuantity, localQuantity + stepDelta)
    )
    setLocalQuantity(next)
    onQuantityChange?.(media.id, next)
  }

  // 삭제
  const handleDelete = () => {
    if (!canDelete) return
    // 모달에서 확인 후 삭제되도록 핸들러 호출 (카드는 그대로 유지)
    onDelete?.(media.id)
  }

  // 삭제 애니메이션을 위한 함수 (실제 삭제 시 호출)
  const startDeletingAnimation = () => {
    setIsDeleting(true)
    // 포커스 다음 카드로 이동
    setTimeout(() => {
      const nextCard = document.querySelector(
        '[data-media-card]:not([data-deleting="true"])'
      ) as HTMLElement | null
      if (nextCard) {
        const nextButton = nextCard.querySelector(
          '[aria-label*="삭제"]'
        ) as HTMLButtonElement | null
        nextButton?.focus()
      }
    }, 150)
  }

  // 편집 모드 진입 시 첫 번째 X 버튼 포커스
  useEffect(() => {
    if (isEditMode && deleteButtonRef.current) {
      const allDeleteButtons = document.querySelectorAll('[aria-label*="삭제"]')
      if (allDeleteButtons[0] === deleteButtonRef.current) {
        deleteButtonRef.current.focus()
      }
    }
  }, [isEditMode])

  const classes = getVariantClasses(variant)

  // 공통 값 포맷 - 반올림 오차 방지
  // localQuantity는 기간을 의미하므로 calculateMediaPrice 사용
  const mediaPrice = calculateMediaPrice(
    media.price,
    minPeriodForCalculation ?? 1,
    localQuantity || 1
  )
  const unitPrice = calculateUnitPrice(media.price, minPeriodForCalculation ?? 1) // 기존 호환성
  const priceValueKorean = formatKoreanValue(unitPrice)
  const totalValueKorean = formatKoreanValue(mediaPrice) // 정확한 총 가격

  // 위치 문자열 조합
  const locationText =
    typeof media.location === 'string'
      ? media.location
      : media.location?.address || media.location?.district || media.location?.city || ''

  return (
    <div
      data-media-card
      data-media-id={media.id}
      data-deleting={isDeleting}
      className={`${classes.container} ${isDeleting ? 'scale-95 opacity-0' : ''} transition-all duration-200 ${className}`}
      onClick={() => onClick?.(media.id)}
      role={onClick ? 'button' : undefined}
    >
      {/* 이미지 영역 */}
      <div
        className={classes.imageWrap}
        onClick={(e) => {
          e.stopPropagation()
          onImageClick?.(media.id)
        }}
      >
        {/* 삭제 버튼: 편집 모드 + 액션 표시 시 - 이미지 영역 내부로 이동 */}
        {isEditMode && showActions && (
          <button
            ref={deleteButtonRef}
            onClick={(e) => {
              e.stopPropagation()
              handleDelete()
            }}
            className={
              variant === 'ai-report' || variant === 'campaign-detail'
                ? 'duration-fast absolute top-2 right-2 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 transition-colors hover:bg-black/80 sm:top-3 sm:right-3 sm:h-7 sm:w-7 lg:top-4 lg:right-4 lg:h-8 lg:w-8 xl:top-5 xl:right-5'
                : 'absolute -top-2 -right-2 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-neutral-800 text-white transition-colors hover:bg-gray-800'
            }
            aria-label={ariaLabels.delete || `${media.name} 삭제`}
            disabled={!canDelete}
          >
            {variant === 'ai-report' || variant === 'campaign-detail' ? (
              <svg
                className="h-3 w-3 sm:h-3.5 sm:w-3.5 lg:h-4 lg:w-4"
                viewBox="0 0 16 16"
                fill="none"
              >
                <path
                  d="M12 4L4 12M4 4L12 12"
                  stroke="white"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path
                  d="M3.5 3.5L10.5 10.5M10.5 3.5L3.5 10.5"
                  stroke="white"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            )}
          </button>
        )}
        {/* 패키지 뱃지 */}
        {media.isPackage && (
          <span
            className={
              variant === 'ai-report' || variant === 'campaign-detail'
                ? 'bg-brand-primary absolute top-4 left-4 z-10 rounded-full px-4 py-1 text-[10px] font-medium text-white sm:top-3 sm:left-3 sm:px-2.5 sm:py-1 sm:text-xs lg:top-4 lg:left-4'
                : 'bg-brand-primary absolute top-4 left-4 z-10 rounded-full px-4 py-1 text-xs font-medium text-white'
            }
          >
            패키지
          </span>
        )}
        {media.imageUrl ? (
          <Image
            src={media.imageUrl}
            alt={media.name}
            fill
            unoptimized
            className="object-cover"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            onError={(e) => {
              // 이미지 로드 실패 시 placeholder 이미지로 대체
              const target = e.target as HTMLImageElement
              target.src = '/api/placeholder/400/300'
            }}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gray-100 text-gray-400">
            <div className="text-center">
              <svg
                className="mx-auto h-12 w-12 text-gray-300"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              <p className="mt-2 text-sm">이미지 없음</p>
            </div>
          </div>
        )}
        {variant === 'search-tile' && (
          <div className="absolute inset-0 bg-black/0 transition-colors duration-300 group-hover:bg-black/20" />
        )}
        {overlay}
      </div>

      {/* 정보 영역 */}
      <div className={classes.contentWrap}>
        {/* 제목/부제 */}
        {showName && <h3 className={classes.titleClass}>{media.name}</h3>}
        {media.exposureInfo || locationText ? (
          <p className={classes.metaClass}>{media.exposureInfo || locationText}</p>
        ) : null}

        {/* 가격/수량 표현: variant별 분기 */}
        {variant === 'ai-report' || variant === 'campaign-detail' ? (
          <>
            {showPrice &&
              (() => {
                const parts = formatPriceParts(unitPrice, normalizedUnit, {
                  style: 'comma',
                  includeWon: true,
                  tightSlash: true,
                })
                return (
                  <p className={classes.priceUnitClass}>
                    {parts.value} {parts.suffix}
                  </p>
                )
              })()}
            <div className="flex items-center justify-between gap-2">
              <div className={classes.priceValueClass}>{mediaPrice.toLocaleString()}원</div>
              {isEditMode && onOptionChange && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    onOptionChange(media.id)
                  }}
                  className="rounded-full bg-neutral-100 px-2 py-1 text-xs whitespace-nowrap text-neutral-700 transition-colors hover:bg-neutral-200 sm:px-3 sm:py-1.5 sm:text-sm"
                >
                  옵션 변경
                </button>
              )}
            </div>
            {showQuantity && (
              <div className="mt-1 flex items-center gap-1 sm:mt-1.5 sm:gap-1.5 lg:mt-2 lg:gap-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    changeQuantity(-1)
                  }}
                  disabled={!!quantityDisabled || localQuantity <= adjustedMinQuantity}
                  aria-label={ariaLabels.decrease || `${media.name} ${periodLabel} 수 감소`}
                  aria-disabled={!!quantityDisabled || localQuantity <= adjustedMinQuantity}
                  className={`flex h-6 w-6 items-center justify-center rounded-full border bg-white transition-all hover:scale-105 sm:h-7 sm:w-7 sm:border-2 lg:h-8 lg:w-8 ${
                    !!quantityDisabled || localQuantity <= adjustedMinQuantity
                      ? 'cursor-not-allowed border-gray-300 text-gray-400'
                      : 'border-gray-300 text-gray-900 hover:border-gray-400 hover:bg-gray-50'
                  }`}
                >
                  <div className="h-0.5 w-2 rounded-full bg-gray-900 sm:w-2.5 lg:w-3" />
                </button>
                <span
                  aria-live="polite"
                  aria-atomic="true"
                  className="min-w-[45px] text-center text-xs font-medium tracking-tight text-gray-900 sm:min-w-[50px] sm:text-sm lg:min-w-[60px]"
                >
                  {localQuantity}
                  {periodLabel}
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    changeQuantity(1)
                  }}
                  disabled={!!quantityDisabled || localQuantity >= adjustedMaxQuantity}
                  aria-label={ariaLabels.increase || `${media.name} ${periodLabel} 수 증가`}
                  aria-disabled={!!quantityDisabled || localQuantity >= adjustedMaxQuantity}
                  className={`flex h-6 w-6 items-center justify-center rounded-full border bg-white transition-all hover:scale-105 sm:h-7 sm:w-7 sm:border-2 lg:h-8 lg:w-8 ${
                    !!quantityDisabled || localQuantity >= adjustedMaxQuantity
                      ? 'cursor-not-allowed border-gray-300 text-gray-400'
                      : 'border-gray-300 text-gray-900 hover:border-gray-400 hover:bg-gray-50'
                  }`}
                >
                  <div className="relative h-2 w-2 sm:h-2.5 sm:w-2.5 lg:h-3 lg:w-3">
                    <div className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-gray-900" />
                    <div className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 rounded-full bg-gray-900" />
                  </div>
                </button>
              </div>
            )}
          </>
        ) : (
          <>
            {showPrice && (
              <div className="mb-2 flex items-baseline gap-1">
                <span className={classes.priceValueClass}>
                  {priceValueKorean}
                  {variant === 'media-list' || variant === 'bookmark-grid'
                    ? (currencySuffix ?? '원')
                    : ''}
                </span>
                <span className={classes.priceUnitClass}>
                  {(() => {
                    // 새로운 형태 (예: "4주")를 직접 사용, 기존 형태는 변환 함수 사용
                    const unitText = ['day', 'week', 'month', 'year'].includes(normalizedUnit)
                      ? getPriceUnitText(normalizedUnit as 'day' | 'week' | 'month' | 'year')
                      : normalizedUnit

                    if (variant === 'media-list' || variant === 'bookmark-grid')
                      return `/${unitText}`
                    return ` / ${unitText}`
                  })()}
                </span>
              </div>
            )}
            {showQuantity && (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-[14px] text-neutral-600">수량</span>
                  <div className="flex items-center gap-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        changeQuantity(-1)
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-l-lg border border-r-0 border-neutral-200 text-neutral-400 transition-colors hover:bg-gray-100"
                      aria-label={ariaLabels.decrease || '수량 감소'}
                      disabled={!!quantityDisabled || localQuantity <= minQuantity || isEditMode}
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
                    <div className="flex h-8 w-12 items-center justify-center border-t border-b border-neutral-200 text-[14px] font-medium text-neutral-800">
                      {localQuantity}
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        changeQuantity(1)
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-r-lg border border-l-0 border-neutral-200 text-neutral-400 transition-colors hover:bg-gray-100"
                      aria-label={ariaLabels.increase || '수량 증가'}
                      disabled={
                        !!quantityDisabled || isEditMode || localQuantity >= adjustedMaxQuantity
                      }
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
                <span className="text-[14px] font-semibold text-neutral-800">
                  {totalValueKorean}
                </span>
              </div>
            )}
          </>
        )}

        {/* 선택 버튼 */}
        {onSelect && !isEditMode && (
          <button
            onClick={(e) => {
              e.stopPropagation()
              onSelect?.(media.id)
            }}
            className="mt-3 w-full rounded-lg bg-neutral-50 py-2 text-[14px] font-medium text-neutral-800 transition-colors hover:bg-neutral-200"
            aria-label={ariaLabels.select || '선택하기'}
          >
            선택하기
          </button>
        )}
      </div>
    </div>
  )
}

export default MediaCard
