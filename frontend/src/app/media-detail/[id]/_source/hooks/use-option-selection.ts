'use client'

import { useState, useEffect, useCallback } from 'react'
import type { DeliveryOption, SubwayMediaOption } from '@/types/entities'

interface UseOptionSelectionResult {
  selectedOption: DeliveryOption | null
  selectedSubwayOptions: SubwayMediaOption[]
  setSelectedOption: (option: DeliveryOption | null) => void
  toggleSubwayOption: (option: SubwayMediaOption) => void
}

/**
 * 송출 옵션 선택 상태를 관리하는 훅
 * - 일반 매체: 단일 선택 (deliveryOptions)
 * - 지하철 매체: 다중 선택 (subwayOptions)
 *
 * @param deliveryOptions - 일반 매체용 송출 옵션 배열
 * @returns 선택된 옵션 상태 및 선택/토글 핸들러
 */
export function useOptionSelection(
  deliveryOptions?: DeliveryOption[]
): UseOptionSelectionResult {
  const [selectedOption, setSelectedOption] = useState<DeliveryOption | null>(null)
  const [selectedSubwayOptions, setSelectedSubwayOptions] = useState<SubwayMediaOption[]>([])

  // 초기 옵션 설정 - useEffect로 무한 루프 방지
  useEffect(() => {
    if (!selectedOption && deliveryOptions && deliveryOptions.length > 0) {
      setSelectedOption(deliveryOptions[0])
    }
  }, [selectedOption, deliveryOptions])

  // 지하철 옵션 토글 함수
  const toggleSubwayOption = useCallback((option: SubwayMediaOption) => {
    setSelectedSubwayOptions(prev => {
      const exists = prev.find(o => o.id === option.id)
      if (exists) {
        return prev.filter(o => o.id !== option.id)
      } else {
        return [...prev, option]
      }
    })
  }, [])

  return {
    selectedOption,
    selectedSubwayOptions,
    setSelectedOption,
    toggleSubwayOption,
  }
}
