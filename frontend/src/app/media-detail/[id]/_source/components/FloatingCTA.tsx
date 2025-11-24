import { formatPrice } from '@/lib/utils/price'

interface FloatingCTAProps {
  totalPrice: number
  onAddToCampaign: () => void
}

export function FloatingCTA({ totalPrice, onAddToCampaign }: FloatingCTAProps) {
  return (
    <div className="fixed bottom-0 sm:bottom-6 md:bottom-10 lg:bottom-16 xl:bottom-20 right-0 sm:right-6 md:right-10 lg:right-16 xl:right-20 z-101 left-0 sm:left-auto">
      <div
        className="bg-white rounded-none sm:rounded-full px-3 sm:px-4 lg:px-5 pr-2 py-2 flex flex-col sm:flex-row items-center justify-between min-w-[280px] sm:min-w-[320px] md:min-w-[380px] lg:min-w-[440px] w-full sm:w-auto h-auto sm:h-14 md:h-16"
        style={{
          boxShadow:
            '0px 0px 1px 0px rgba(0,0,0,0.02), 0px 6px 8px 0px rgba(0,0,0,0.1), 0px 16px 56px 0px rgba(0,0,0,0.2)',
        }}
      >
        <div className="flex flex-col h-10 sm:h-11 md:h-12 justify-center mb-1.5 sm:mb-0">
          <div className="text-sm sm:text-base md:text-lg font-semibold text-neutral-700 leading-tight tracking-tight sm:tracking-[-0.3px] md:tracking-[-0.45px]">
            {formatPrice(totalPrice, { useComma: true, includeWon: true })}
          </div>
          <div className="text-[10px] sm:text-[11px] md:text-xs font-light text-neutral-500 leading-tight tracking-[-0.2px] sm:tracking-[-0.3px]">
            부가세 별도
          </div>
        </div>

        <button
          onClick={onAddToCampaign}
          className="px-3 sm:px-4 py-1.5 sm:py-2 md:py-2.5 lg:py-3 h-8 sm:h-10 md:h-11 lg:h-12 rounded-full font-semibold text-xs sm:text-sm md:text-[15px] lg:text-base tracking-tight sm:tracking-[-0.2px] md:tracking-[-0.3px] lg:tracking-[-0.4px] leading-snug w-full sm:w-[180px] md:w-[200px] lg:w-[212px] bg-brand-primary text-white hover:bg-brand-primary-light transition-colors"
        >
          캠페인 추가
        </button>
      </div>
    </div>
  )
}
