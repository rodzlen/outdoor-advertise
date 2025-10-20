interface DeliveryOption {
  id: string
  name: string
  description: string
  price: number
  priceUnit: 'day' | 'week' | 'month'
}

interface SubwayMediaOption {
  id: string
  name: string // "B1", "B2", "B3" 등
  location: string // "대합실", "승강장", "환승통로" 등
  price: number
  priceUnit: 'day' | 'week' | 'month'
}

interface DeliveryOptionsProps {
  isSubway: boolean
  deliveryOptions: DeliveryOption[]
  subwayOptions: SubwayMediaOption[]
  selectedOption: DeliveryOption | null
  selectedSubwayOptions: SubwayMediaOption[]
  onSelectOption: (option: DeliveryOption) => void
  onToggleSubwayOption: (option: SubwayMediaOption) => void
  formatPrice: (price: number) => string
}

export function DeliveryOptions({
  isSubway,
  deliveryOptions,
  subwayOptions,
  selectedOption,
  selectedSubwayOptions,
  onSelectOption,
  onToggleSubwayOption,
  formatPrice,
}: DeliveryOptionsProps) {
  const getPriceUnitLabel = (priceUnit: 'day' | 'week' | 'month') => {
    switch (priceUnit) {
      case 'month':
        return '월'
      case 'week':
        return '주'
      case 'day':
        return '일'
    }
  }

  return (
    <div className="mb-8 sm:mb-10 border-t-1 pt-7 border-neutral-200">
      <h3 className="text-sm sm:text-base text-neutral-800 mb-3 sm:mb-4">
        {isSubway ? '매체 선택 (다중 선택 가능)' : '송출 방식'}
      </h3>
      <div className="space-y-3">
        {isSubway ? (
          // 지하철 다중 선택
          subwayOptions.map((option: SubwayMediaOption) => {
            const isSelected = selectedSubwayOptions.some((o) => o.id === option.id)
            return (
              <button
                key={option.id}
                onClick={() => onToggleSubwayOption(option)}
                className={`w-full min-h-[56px] h-auto rounded-full px-6 py-3 transition-all ${
                  isSelected
                    ? 'bg-white border border-neutral-800'
                    : 'bg-white border border-neutral-200 hover:bg-neutral-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <span className="text-xs sm:text-sm text-neutral-800 text-left flex-1">
                    {option.name} - {option.location}
                  </span>
                  <span className="text-xs sm:text-sm text-neutral-800 text-right whitespace-nowrap flex-shrink-0">
                    {formatPrice(option.price)}원/{getPriceUnitLabel(option.priceUnit)}
                  </span>
                </div>
              </button>
            )
          })
        ) : (
          // 기존 단일 선택 (다른 매체)
          deliveryOptions.map((option: DeliveryOption) => (
            <button
              key={option.id}
              onClick={() => onSelectOption(option)}
              className={`w-full min-h-[56px] h-auto rounded-full px-6 py-3 transition-all ${
                selectedOption?.id === option.id
                  ? 'bg-white border border-neutral-800'
                  : 'bg-white border border-neutral-200 hover:bg-neutral-50'
              }`}
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="text-xs sm:text-sm text-neutral-800 text-left flex-1">
                  {option.name} ({option.description})
                </span>
                <span className="text-xs sm:text-sm text-neutral-800 text-right whitespace-nowrap flex-shrink-0">
                  {formatPrice(option.price)}원/{getPriceUnitLabel(option.priceUnit)}
                </span>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  )
}
