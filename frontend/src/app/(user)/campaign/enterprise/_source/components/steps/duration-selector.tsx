'use client'

import { useState, useEffect } from 'react'
import { useEnterpriseCampaignWizardStore } from '@/stores/campaign/enterprise-wizard-store'

export function DurationSelector() {
  const {
    currentCampaign,
    updateDuration,
    setStepCompleted
  } = useEnterpriseCampaignWizardStore()

  const [months, setMonths] = useState(currentCampaign.duration?.months || 3)
  const [inputValue, setInputValue] = useState<string>(String(currentCampaign.duration?.months || 3))
  const [isInputFocused, setIsInputFocused] = useState(false)

  // Update the store when months changes
  useEffect(() => {
    updateDuration({ months })
    // Mark step 2 as completed when a valid duration is set
    if (months >= 1 && months <= 12) {
      setStepCompleted(2, true)
    }
  }, [months, updateDuration, setStepCompleted])

  // Sync with store changes
  useEffect(() => {
    const storeMonths = currentCampaign.duration?.months || 3
    setMonths(storeMonths)
    if (!isInputFocused) {
      setInputValue(String(storeMonths))
    }
  }, [currentCampaign.duration?.months, isInputFocused])

  const handleIncrement = () => {
    if (months < 12) {
      const newMonths = months + 1
      setMonths(newMonths)
      setInputValue(String(newMonths))
    }
  }

  const handleDecrement = () => {
    if (months > 1) {
      const newMonths = months - 1
      setMonths(newMonths)
      setInputValue(String(newMonths))
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setInputValue(value)

    // Parse and validate the input
    const numValue = parseInt(value, 10)
    if (!isNaN(numValue)) {
      // Clamp between 1 and 12
      const clampedValue = Math.min(Math.max(numValue, 1), 12)
      if (numValue !== clampedValue) {
        // Auto-correct out-of-range values
        setInputValue(String(clampedValue))
      }
      setMonths(clampedValue)
    }
  }

  const handleInputBlur = () => {
    setIsInputFocused(false)

    // Ensure input value is valid on blur
    const numValue = parseInt(inputValue, 10)
    if (isNaN(numValue) || numValue < 1 || numValue > 12) {
      setInputValue(String(months))
    } else {
      setMonths(numValue)
      setInputValue(String(numValue))
    }
  }

  const handleInputFocus = () => {
    setIsInputFocused(true)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Allow arrow keys for increment/decrement
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      handleIncrement()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      handleDecrement()
    }
  }

  return (
    <div className="flex items-center justify-center gap-6">
      {/* Decrement Button */}
      <button
        type="button"
        onClick={handleDecrement}
        disabled={months <= 1}
        className={`
          w-12 h-12 rounded-full border-2 flex items-center justify-center text-xl font-bold
          transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
          ${months <= 1
            ? 'border-gray-300 text-gray-300 cursor-not-allowed'
            : 'border-neutral-200 text-gray-700 hover:border-gray-400 hover:text-gray-900 active:scale-95'
          }
        `}
        aria-label="기간 감소"
      >
        −
      </button>

      {/* Number Display/Input Box */}
      <div className="relative">
        <input
          type="number"
          min="1"
          max="12"
          value={inputValue}
          onChange={handleInputChange}
          onBlur={handleInputBlur}
          onFocus={handleInputFocus}
          onKeyDown={handleKeyDown}
          className={`
            w-20 h-16 text-center text-[32px] font-semibold border-2 border-neutral-800 rounded-lg
            focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
            transition-all duration-200 bg-white
            [-webkit-appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none
          `}
          aria-label="광고 기간 (개월)"
        />
      </div>

      {/* Increment Button */}
      <button
        type="button"
        onClick={handleIncrement}
        disabled={months >= 12}
        className={`
          w-12 h-12 rounded-full border-2 flex items-center justify-center text-xl font-bold
          transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
          ${months >= 12
            ? 'border-gray-300 text-gray-300 cursor-not-allowed'
            : 'border-neutral-200 text-gray-700 hover:border-gray-400 hover:text-gray-900 active:scale-95'
          }
        `}
        aria-label="기간 증가"
      >
        +
      </button>

      {/* Month/Months Label */}
      <div className="ml-4 flex flex-col">
        <span className="text-lg font-medium text-gray-900">
          {months === 1 ? '개월' : '개월'}
        </span>
        <span className="text-sm text-gray-500">
          (1-12 개월)
        </span>
      </div>
    </div>
  )
}