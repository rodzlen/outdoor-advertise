import { formatPrice } from '@/lib/utils/price'

interface FloatingCTAProps {
  totalPrice: number
  onAddToCampaign: () => void
}

export function FloatingCTA({ totalPrice, onAddToCampaign }: FloatingCTAProps) {
  return (
    <div className="fixed right-0 bottom-0 left-0 z-101 sm:right-6 sm:bottom-6 sm:left-auto md:right-10 md:bottom-10 lg:right-16 lg:bottom-16 xl:right-20 xl:bottom-20">
      <div
        className="flex h-auto w-full min-w-[280px] flex-col items-center justify-between rounded-none bg-white px-3 py-2 pr-2 sm:h-14 sm:w-auto sm:min-w-[320px] sm:flex-row sm:rounded-full sm:px-4 md:h-16 md:min-w-[380px] lg:min-w-[440px] lg:px-5"
        style={{
          boxShadow:
            '0px 0px 1px 0px rgba(0,0,0,0.02), 0px 6px 8px 0px rgba(0,0,0,0.1), 0px 16px 56px 0px rgba(0,0,0,0.2)',
        }}
      >
        <div className="mb-1.5 flex h-10 flex-col justify-center sm:mb-0 sm:h-11 md:h-12">
          <div className="text-sm leading-tight font-semibold tracking-tight text-neutral-700 sm:text-base sm:tracking-[-0.3px] md:text-lg md:tracking-[-0.45px]">
            {formatPrice(totalPrice, { useComma: true, includeWon: true })}
          </div>
          <div className="text-[10px] leading-tight font-light tracking-[-0.2px] text-neutral-500 sm:text-[11px] sm:tracking-[-0.3px] md:text-xs">
            부가세 별도
          </div>
        </div>

        <button
          onClick={onAddToCampaign}
          className="bg-brand-primary hover:bg-brand-primary-light h-8 w-full cursor-pointer rounded-full px-3 py-1.5 text-xs leading-snug font-semibold tracking-tight text-white transition-colors sm:h-10 sm:w-[180px] sm:px-4 sm:py-2 sm:text-sm sm:tracking-[-0.2px] md:h-11 md:w-[200px] md:py-2.5 md:text-[15px] md:tracking-[-0.3px] lg:h-12 lg:w-[212px] lg:py-3 lg:text-base lg:tracking-[-0.4px]"
        >
          캠페인 추가
        </button>
      </div>
    </div>
  )
}
