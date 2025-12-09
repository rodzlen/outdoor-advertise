'use client'

import { useState, useRef } from 'react'
import { cn } from '@/lib/utils'
import { useBudgetFormatter } from '@/hooks/campaign/use-budget-formatter'
import { Minus, Plus } from 'lucide-react'

interface BudgetInputProps {
  value: number
  onChange: (value: number) => void
  minValue?: number
  maxValue?: number
  className?: string
  error?: string
}

export function BudgetInput({
  value,
  onChange,
  minValue = 10000000, // 1천만원
  maxValue = 9900000000, // 99억원
  className,
  error,
}: BudgetInputProps) {
  const formatter = useBudgetFormatter(value, minValue, maxValue)
  const [isEditing, setIsEditing] = useState(false)
  const [editingUnit, setEditingUnit] = useState<'billions' | 'tenMillions' | 'direct' | null>(null)
  const [inputValue, setInputValue] = useState('')
  const [showMinError, setShowMinError] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  // useEffect 제거 - 무한 루프 원인

  // 직접 입력 모드 시작
  const handleStartEdit = (unit: 'billions' | 'tenMillions' | 'direct') => {
    setIsEditing(true)
    setEditingUnit(unit)

    if (unit === 'direct') {
      // 천만원 단위로 입력 (예: 1천만원 = 1, 1억 = 10)
      const tenMillionUnits = Math.round(value / 10000000)
      setInputValue(tenMillionUnits.toString())
    } else {
      const currentValue =
        unit === 'billions' ? formatter.units.billions : formatter.units.tenMillions
      setInputValue(currentValue.toString())
    }
    setTimeout(() => inputRef.current?.focus(), 0)
  }

  // 직접 입력 완료
  const handleEndEdit = () => {
    if (editingUnit && inputValue !== '') {
      const numValue = parseInt(inputValue, 10) || 0

      let newValue = value
      if (editingUnit === 'billions') {
        // 억 단위 업데이트
        const tenMillions = formatter.units.tenMillions
        newValue = numValue * 100000000 + tenMillions * 10000000
      } else if (editingUnit === 'tenMillions') {
        // 천만 단위 업데이트
        const billions = formatter.units.billions
        newValue = billions * 100000000 + numValue * 10000000
      } else if (editingUnit === 'direct') {
        // 직접 입력 (천만원 단위로 입력받음)
        // 예: 1 = 1천만원, 10 = 1억, 15 = 1억 5천만원
        newValue = numValue * 10000000
      }

      // 최소값/최대값 검증
      if (newValue < minValue) {
        setShowMinError(true)
        onChange(minValue)
        setTimeout(() => setShowMinError(false), 3000)
      } else if (newValue > maxValue) {
        setShowMinError(true)
        onChange(maxValue)
        setTimeout(() => setShowMinError(false), 3000)
      } else {
        onChange(newValue)
      }
    }
    setIsEditing(false)
    setEditingUnit(null)
    setInputValue('')
  }

  // 입력 처리
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/[^0-9]/g, '')
    setInputValue(value)
  }

  // 키보드 이벤트 처리
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleEndEdit()
    } else if (e.key === 'Escape') {
      setIsEditing(false)
      setEditingUnit(null)
      setInputValue('')
    }
  }

  // 버튼 스타일
  const buttonBaseStyle = cn(
    'w-auto px-3 py-2.5 md:px-4 md:py-3 lg:px-4 lg:py-4 rounded-full border transition-all',
    'flex items-center justify-center gap-1 sm:gap-2 md:gap-2.5',
    'bg-white hover:shadow-md'
  )

  const decreaseButtonStyle = cn(
    buttonBaseStyle,
    'border-neutral-200 hover:border-gray-400',
    'disabled:opacity-50 disabled:cursor-not-allowed'
  )

  const increaseButtonStyle = cn(buttonBaseStyle, 'border-neutral-200 hover:border-gray-400')

  return (
    <div className={cn('flex flex-col items-center', className)}>
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
        {/* 감소 버튼 그룹 */}
        <div className="flex gap-3 sm:gap-3">
          <button
            onClick={() => onChange(formatter.decrementByBillion())}
            disabled={!formatter.canDecrease(100000000)}
            className={decreaseButtonStyle}
            aria-label="1억 감소"
          >
            <Minus className="h-4 w-4 text-neutral-800 sm:h-5 sm:w-5 md:h-6 md:w-6" />
            <span className="text-sm font-normal text-neutral-800 sm:text-[15px] md:text-base">
              1억
            </span>
          </button>
          <button
            onClick={() => onChange(formatter.decrementByTenMillion())}
            disabled={!formatter.canDecrease(10000000)}
            className={decreaseButtonStyle}
            aria-label="1천만 감소"
          >
            <Minus className="h-4 w-4 text-neutral-800 sm:h-5 sm:w-5 md:h-6 md:w-6" />
            <span className="text-sm font-normal text-neutral-800 sm:text-[15px] md:text-base">
              1천
            </span>
          </button>
        </div>

        {/* 중앙 예산 표시 박스 */}
        <div
          className={cn(
            'relative rounded-xl border-[2px] border-neutral-800 px-6 py-4 sm:px-8 sm:py-5 md:px-10',
            'cursor-pointer bg-white transition-all',
            'hover:shadow-md',
            'min-w-[240px] sm:min-w-[260px] md:min-w-[280px]'
          )}
          onClick={() => !isEditing && handleStartEdit('direct')}
        >
          {isEditing ? (
            <div className="flex items-baseline justify-center gap-1">
              <input
                ref={inputRef}
                type="text"
                value={inputValue}
                onChange={handleInputChange}
                onBlur={handleEndEdit}
                onKeyDown={handleKeyDown}
                className={cn(
                  'bg-transparent text-center outline-none',
                  editingUnit === 'direct'
                    ? 'text-xl font-semibold sm:text-2xl md:text-[28px]'
                    : editingUnit === 'billions'
                      ? 'text-2xl font-semibold sm:text-3xl md:text-[32px]'
                      : 'text-xl font-light sm:text-2xl md:text-[28px]',
                  editingUnit === 'direct' ? 'w-24 sm:w-28 md:w-32' : 'w-12 sm:w-14 md:w-16'
                )}
                autoFocus
              />
              <span className="text-xl font-light text-gray-600 sm:text-2xl md:text-[28px]">
                {editingUnit === 'direct'
                  ? '천만 원'
                  : editingUnit === 'billions'
                    ? '억 원'
                    : '천만 원'}
              </span>
              {editingUnit === 'direct' && inputValue && (
                <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 transform text-xs whitespace-nowrap text-gray-500">
                  {parseInt(inputValue) >= 10
                    ? `= ${Math.floor(parseInt(inputValue) / 10)}억 ${parseInt(inputValue) % 10 > 0 ? `${parseInt(inputValue) % 10}천만` : ''}원`
                    : ''}
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <div className="flex items-baseline justify-center gap-1">
                {/* 억 단위 */}
                {formatter.units.billions > 0 && (
                  <>
                    <span
                      className="cursor-pointer text-2xl font-semibold transition-colors hover:text-blue-600 sm:text-3xl md:text-[32px]"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleStartEdit('billions')
                      }}
                    >
                      {formatter.units.billions}
                    </span>
                    <span className="text-xl font-light text-gray-600 sm:text-2xl md:text-[28px]">
                      억
                    </span>
                  </>
                )}

                {/* 천만 단위 */}
                {formatter.units.tenMillions > 0 && (
                  <>
                    {formatter.units.billions > 0 && (
                      <span className="mx-1 text-xl font-light sm:text-2xl md:text-[28px]"></span>
                    )}
                    <span
                      className="cursor-pointer text-2xl font-semibold transition-colors hover:text-blue-600 sm:text-3xl md:text-[32px]"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleStartEdit('tenMillions')
                      }}
                    >
                      {formatter.units.tenMillions}
                    </span>
                    <span className="text-xl font-light text-gray-600 sm:text-2xl md:text-[28px]">
                      천만
                    </span>
                  </>
                )}

                {/* 원 단위 */}
                <span className="ml-1 text-xl font-light text-gray-600 sm:text-2xl md:text-[28px]">
                  원
                </span>
              </div>

              {/* 클릭 가이드 (선택적) */}
              {!isEditing && <div className="mt-1 text-xs text-gray-400">클릭하여 직접 입력</div>}
            </div>
          )}

          {/* 편집 중 세로 커서 표시 */}
          {isEditing && (
            <div className="absolute inset-y-0 right-2 flex items-center">
              <div className="h-6 w-0.5 animate-pulse bg-blue-500" />
            </div>
          )}
        </div>

        {/* 증가 버튼 그룹 */}
        <div className="flex gap-3 sm:gap-3">
          <button
            onClick={() => onChange(formatter.incrementByTenMillion())}
            disabled={value >= maxValue || value + 10000000 > maxValue}
            className={cn(
              increaseButtonStyle,
              (value >= maxValue || value + 10000000 > maxValue) &&
                'disabled:cursor-not-allowed disabled:opacity-50'
            )}
            aria-label="1천만 증가"
          >
            <Plus className="h-4 w-4 text-neutral-800 sm:h-5 sm:w-5 md:h-6 md:w-6" />
            <span className="text-sm font-normal text-neutral-800 sm:text-[15px] md:text-base">
              1천
            </span>
          </button>
          <button
            onClick={() => onChange(formatter.incrementByBillion())}
            disabled={value >= maxValue || value + 100000000 > maxValue}
            className={cn(
              increaseButtonStyle,
              (value >= maxValue || value + 100000000 > maxValue) &&
                'disabled:cursor-not-allowed disabled:opacity-50'
            )}
            aria-label="1억 증가"
          >
            <Plus className="h-4 w-4 text-neutral-800 sm:h-5 sm:w-5 md:h-6 md:w-6" />
            <span className="text-sm font-normal text-neutral-800 sm:text-[15px] md:text-base">
              1억
            </span>
          </button>
        </div>
      </div>

      {/* Error Message */}
      {(showMinError || error) && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2">
          <p className="text-sm text-red-600">
            {error || '예산은 1천만원 ~ 99억원 사이여야 합니다'}
          </p>
        </div>
      )}
    </div>
  )
}
