'use client'

import { useState, useEffect, useCallback } from 'react'
import type { DeliveryOption } from '@/types/entities'

interface UseOptionSelectionResult {
  selectedOption: DeliveryOption | null
  setSelectedOption: (option: DeliveryOption | null) => void
}

/**
 * 송출 옵션 선택 상태를 관리하는 훅
 * - 일반 매체: 단일 선택 (deliveryOptions)
 *
 * @param deliveryOptions - 일반 매체용 송출 옵션 배열
 * @returns 선택된 옵션 상태 및 선택 핸들러
 */
export function useOptionSelection(
  deliveryOptions?: DeliveryOption[]
): UseOptionSelectionResult {
  const [selectedOption, setSelectedOption] = useState<DeliveryOption | null>(null)

  // 초기 옵션 설정 - useEffect로 무한 루프 방지
  useEffect(() => {
    if (!selectedOption && deliveryOptions && deliveryOptions.length > 0) {
      setSelectedOption(deliveryOptions[0])
    }
  }, [selectedOption, deliveryOptions])

  return {
    selectedOption,
    setSelectedOption,
  }
}
