import { formatPrice } from '@/lib/utils/price'
import { getPriceUnitLabel as getPeriodUnitLabel, type PeriodType } from '@/utils/period'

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

interface BusStopOption {
  option_id: number
  transmission_second: number
  transmission_per_day: number
  price: number
  description: string
}

interface BusStopGroup {
  bus_stop_code: number
  bus_stop_name: string
  lat: number
  lon: number
  options: BusStopOption[]
}

interface DeliveryOptionsProps {
  optionType: 'delivery' | 'subway' | 'busStop'
  deliveryOptions: DeliveryOption[]
  subwayOptions: SubwayMediaOption[]
  busStopGroups?: BusStopGroup[]
  selectedOption: DeliveryOption | null
  selectedSubwayOptions: SubwayMediaOption[]
  selectedBusStopOptions?: Record<number, number>
  onSelectOption: (option: DeliveryOption) => void
  onToggleSubwayOption: (option: SubwayMediaOption) => void
  onSelectBusStopOption?: (
    optionId: number,
    option: BusStopOption,
    groupInfo: { code: number; name: string }
  ) => void
  periodType?: '개월' | '주'  // 가격 단위 표시를 위한 기간 타입 추가
}

export function DeliveryOptions({
  optionType,
  deliveryOptions,
  subwayOptions,
  busStopGroups = [],
  selectedOption,
  selectedSubwayOptions,
  selectedBusStopOptions = {},
  onSelectOption,
  onToggleSubwayOption,
  onSelectBusStopOption,
  periodType = '개월',
}: DeliveryOptionsProps) {
  // 가격 단위 레이블
  const priceUnitLabel = getPeriodUnitLabel(periodType as PeriodType)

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

  const getTitle = () => {
    switch (optionType) {
      case 'subway':
        return '매체 선택 (다중 선택 가능)'
      case 'busStop':
        return '정류장별 송출 옵션'
      default:
        return '송출 방식'
    }
  }

  return (
    <div className="mb-8 border-t-1 border-neutral-200 pt-7 sm:mb-10">
      <h3 className="mb-3 text-sm text-neutral-800 sm:mb-4 sm:text-base">{getTitle()}</h3>
      <div className="space-y-3">
        {optionType === 'subway' ? (
          // 지하철 다중 선택
          subwayOptions.map((option: SubwayMediaOption) => {
            const isSelected = selectedSubwayOptions.some((o) => o.id === option.id)
            return (
              <button
                key={option.id}
                onClick={() => onToggleSubwayOption(option)}
                className={`h-auto min-h-[56px] w-full rounded-full px-6 py-3 transition-all ${
                  isSelected
                    ? 'border border-neutral-800 bg-white'
                    : 'border border-neutral-200 bg-white hover:bg-neutral-50'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="flex-1 text-left text-xs text-neutral-800 sm:text-sm">
                    {option.name} - {option.location}
                  </span>
                  <span className="flex-shrink-0 text-right text-xs whitespace-nowrap text-neutral-800 sm:text-sm">
                    {formatPrice(option.price)}원/{getPriceUnitLabel(option.priceUnit)}
                  </span>
                </div>
              </button>
            )
          })
        ) : optionType === 'busStop' ? (
          // 버스정류장 옵션 (정류장별 그룹)
          <div className="space-y-6">
            {busStopGroups.map((group) => (
              <div key={group.bus_stop_code} className="space-y-2">
                {/* 정류장 정보 */}
                <h4 className="text-sm font-medium text-neutral-700">
                  {group.bus_stop_name} ({group.bus_stop_code})
                </h4>

                {/* 해당 정류장의 옵션들 */}
                <div className="ml-4 space-y-2">
                  {group.options.map((option) => (
                    <button
                      key={option.option_id}
                      onClick={() =>
                        onSelectBusStopOption?.(option.option_id, option, {
                          code: group.bus_stop_code,
                          name: group.bus_stop_name,
                        })
                      }
                      className={`h-auto min-h-[56px] w-full rounded-full px-6 py-3 transition-all ${
                        selectedBusStopOptions[group.bus_stop_code] === option.option_id
                          ? 'border border-neutral-800 bg-white hover:bg-neutral-50'
                          : 'border border-neutral-200 bg-white hover:bg-neutral-50'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="flex-1 text-left text-xs text-neutral-800 sm:text-sm">
                          {option.transmission_second}초, 1일{' '}
                          {option.transmission_per_day.toLocaleString()}회
                          {option.description ? `, ${option.description}` : ''}
                        </span>
                        <span className="flex-shrink-0 text-right text-xs whitespace-nowrap text-neutral-800 sm:text-sm">
                          {formatPrice(option.price)}원/{priceUnitLabel}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          // 기존 단일 선택 (다른 매체)
          deliveryOptions.map((option: DeliveryOption) => (
            <button
              key={option.id}
              onClick={() => onSelectOption(option)}
              className={`h-auto min-h-[56px] w-full rounded-full px-6 py-3 transition-all ${
                selectedOption?.id === option.id
                  ? 'border border-neutral-800 bg-white'
                  : 'border border-neutral-200 bg-white hover:bg-neutral-50'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="flex-1 text-left text-xs text-neutral-800 sm:text-sm">
                  {option.name}, {option.description}
                </span>
                <span className="flex-shrink-0 text-right text-xs whitespace-nowrap text-neutral-800 sm:text-sm">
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
