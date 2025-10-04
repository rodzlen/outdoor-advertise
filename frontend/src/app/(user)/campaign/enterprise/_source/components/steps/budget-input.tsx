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
  error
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
      const currentValue = unit === 'billions' ? formatter.units.billions : formatter.units.tenMillions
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
    'w-16 h-12 sm:w-[70px] sm:h-14 md:w-[75px] md:h-[60px] rounded-full border transition-all',
    'flex items-center justify-center gap-1 sm:gap-2 md:gap-2.5',
    'bg-white hover:shadow-md'
  )

  const decreaseButtonStyle = cn(
    buttonBaseStyle,
    'border-neutral-200 hover:border-gray-400',
    'disabled:opacity-50 disabled:cursor-not-allowed'
  )

  const increaseButtonStyle = cn(
    buttonBaseStyle,
    'border-neutral-200 hover:border-gray-400'
  )

  return (
    <div className={cn('flex flex-col items-center', className)}>
      <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
      {/* 감소 버튼 그룹 */}
      <div className="flex gap-2 sm:gap-3">
        <button
          onClick={() => onChange(formatter.decrementByBillion())}
          disabled={!formatter.canDecrease(100000000)}
          className={decreaseButtonStyle}
          aria-label="1억 감소"
        >
          <Minus className="w-4 sm:w-5 md:w-6 h-4 sm:h-5 md:h-6 text-neutral-800" />
          <span className="text-sm sm:text-[15px] md:text-base text-neutral-800 font-normal">1억</span>
        </button>
        <button
          onClick={() => onChange(formatter.decrementByTenMillion())}
          disabled={!formatter.canDecrease(10000000)}
          className={decreaseButtonStyle}
          aria-label="1천만 감소"
        >
          <Minus className="w-4 sm:w-5 md:w-6 h-4 sm:h-5 md:h-6 text-neutral-800" />
          <span className="text-sm sm:text-[15px] md:text-base text-neutral-800 font-normal">1천</span>
        </button>
      </div>

      {/* 중앙 예산 표시 박스 */}
      <div
        className={cn(
          'relative px-6 sm:px-8 md:px-10 py-4 sm:py-5 border-[1.5px] border-neutral-800 rounded-xl',
          'bg-white cursor-pointer transition-all',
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
                'text-center outline-none bg-transparent',
                editingUnit === 'direct' ? 'text-xl sm:text-2xl md:text-[28px] font-semibold' :
                editingUnit === 'billions' ? 'text-2xl sm:text-3xl md:text-[32px] font-semibold' : 'text-xl sm:text-2xl md:text-[28px] font-light',
                editingUnit === 'direct' ? 'w-24 sm:w-28 md:w-32' : 'w-12 sm:w-14 md:w-16'
              )}
              autoFocus
            />
            <span className="text-xl sm:text-2xl md:text-[28px] font-light text-gray-600">
              {editingUnit === 'direct' ? '천만 원' : editingUnit === 'billions' ? '억 원' : '천만 원'}
            </span>
            {editingUnit === 'direct' && inputValue && (
              <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 text-xs text-gray-500 whitespace-nowrap">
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
                    className="text-2xl sm:text-3xl md:text-[32px] font-semibold cursor-pointer hover:text-blue-600 transition-colors"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleStartEdit('billions')
                    }}
                  >
                    {formatter.units.billions}
                  </span>
                  <span className="text-xl sm:text-2xl md:text-[28px] font-light text-gray-600">억</span>
                </>
              )}

              {/* 천만 단위 */}
              {formatter.units.tenMillions > 0 && (
                <>
                  {formatter.units.billions > 0 && <span className="text-xl sm:text-2xl md:text-[28px] font-light mx-1"></span>}
                  <span
                    className="text-2xl sm:text-3xl md:text-[32px] font-semibold cursor-pointer hover:text-blue-600 transition-colors"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleStartEdit('tenMillions')
                    }}
                  >
                    {formatter.units.tenMillions}
                  </span>
                  <span className="text-xl sm:text-2xl md:text-[28px] font-light text-gray-600">천만</span>
                </>
              )}

              {/* 원 단위 */}
              <span className="text-xl sm:text-2xl md:text-[28px] font-light text-gray-600 ml-1">원</span>
            </div>

            {/* 클릭 가이드 (선택적) */}
            {!isEditing && (
              <div className="text-xs text-gray-400 mt-1">
                클릭하여 직접 입력
              </div>
            )}
          </div>
        )}

        {/* 편집 중 세로 커서 표시 */}
        {isEditing && (
          <div className="absolute inset-y-0 right-2 flex items-center">
            <div className="w-0.5 h-6 bg-blue-500 animate-pulse" />
          </div>
        )}
      </div>

      {/* 증가 버튼 그룹 */}
      <div className="flex gap-2 sm:gap-3">
        <button
          onClick={() => onChange(formatter.incrementByTenMillion())}
          disabled={value >= maxValue || value + 10000000 > maxValue}
          className={cn(
            increaseButtonStyle,
            (value >= maxValue || value + 10000000 > maxValue) && 'disabled:opacity-50 disabled:cursor-not-allowed'
          )}
          aria-label="1천만 증가"
        >
          <Plus className="w-4 sm:w-5 md:w-6 h-4 sm:h-5 md:h-6 text-neutral-800" />
          <span className="text-sm sm:text-[15px] md:text-base text-neutral-800 font-normal">1천</span>
        </button>
        <button
          onClick={() => onChange(formatter.incrementByBillion())}
          disabled={value >= maxValue || value + 100000000 > maxValue}
          className={cn(
            increaseButtonStyle,
            (value >= maxValue || value + 100000000 > maxValue) && 'disabled:opacity-50 disabled:cursor-not-allowed'
          )}
          aria-label="1억 증가"
        >
          <Plus className="w-4 sm:w-5 md:w-6 h-4 sm:h-5 md:h-6 text-neutral-800" />
          <span className="text-sm sm:text-[15px] md:text-base text-neutral-800 font-normal">1억</span>
        </button>
      </div>
    </div>

      {/* Error Message */}
      {(showMinError || error) && (
        <div className="mt-4 px-4 py-2 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm text-red-600">{error || '예산은 1천만원 ~ 99억원 사이여야 합니다'}</p>
        </div>
      )}
    </div>
  )
}