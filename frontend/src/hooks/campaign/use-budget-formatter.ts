import { useCallback, useMemo } from 'react'

export interface BudgetUnits {
  billions: number // 억 단위
  tenMillions: number // 천만 단위
}

export interface UseBudgetFormatterReturn {
  value: number
  units: BudgetUnits
  displayText: string
  formattedDisplay: { main: string; unit: string }
  incrementByTenMillion: () => number
  decrementByTenMillion: () => number
  incrementByBillion: () => number
  decrementByBillion: () => number
  isAtMinimum: boolean
  canDecrease: (amount: number) => boolean
}

const BILLION = 100000000 // 1억
const TEN_MILLION = 10000000 // 1천만
const MIN_BUDGET = 10000000 // 최소 1천만원
const MAX_BUDGET = 9900000000 // 최대 99억원

export function useBudgetFormatter(
  externalValue: number = MIN_BUDGET,
  minValue: number = MIN_BUDGET,
  maxValue: number = MAX_BUDGET
): UseBudgetFormatterReturn {
  // 외부에서 제어되는 값을 직접 사용 (내부 상태 제거)
  const value = externalValue

  // 숫자를 억과 천만 단위로 분리
  const units = useMemo<BudgetUnits>(() => {
    const billions = Math.floor(value / BILLION)
    const remainingAfterBillions = value % BILLION
    const tenMillions = Math.floor(remainingAfterBillions / TEN_MILLION)

    return { billions, tenMillions }
  }, [value])


  // 한국어 형식으로 표시
  const displayText = useMemo(() => {
    const { billions, tenMillions } = units

    if (billions === 0 && tenMillions === 0) {
      return '0 원'
    }

    const parts: string[] = []

    if (billions > 0) {
      parts.push(`${billions} 억`)
    }

    if (tenMillions > 0) {
      parts.push(`${tenMillions} 천만`)
    }

    parts.push('원')

    return parts.join(' ')
  }, [units])

  // 포맷된 표시 (더 큰 폰트와 작은 단위)
  const formattedDisplay = useMemo(() => {
    const { billions, tenMillions } = units

    if (billions === 0 && tenMillions === 0) {
      return { main: '0', unit: '원' }
    }

    const mainParts: string[] = []
    const unitParts: string[] = []

    if (billions > 0) {
      mainParts.push(billions.toString())
      unitParts.push('억')
    }

    if (tenMillions > 0) {
      if (billions > 0) {
        mainParts.push(' ')
      }
      mainParts.push(tenMillions.toString())
      unitParts.push(billions > 0 ? ' 천만' : '천만')
    }

    unitParts.push(' 원')

    return {
      main: mainParts.join(''),
      unit: unitParts.join('')
    }
  }, [units])

  // 1천만 증가 (새 값 반환)
  const incrementByTenMillion = useCallback(() => {
    return Math.min(value + TEN_MILLION, maxValue)
  }, [value, maxValue])

  // 1천만 감소 (새 값 반환)
  const decrementByTenMillion = useCallback(() => {
    return Math.max(value - TEN_MILLION, minValue)
  }, [value, minValue])

  // 1억 증가 (새 값 반환)
  const incrementByBillion = useCallback(() => {
    return Math.min(value + BILLION, maxValue)
  }, [value, maxValue])

  // 1억 감소 (새 값 반환)
  const decrementByBillion = useCallback(() => {
    return Math.max(value - BILLION, minValue)
  }, [value, minValue])


  // 최소값 여부 확인
  const isAtMinimum = value <= minValue

  // 감소 가능 여부 확인
  const canDecrease = useCallback((amount: number): boolean => {
    return value - amount >= minValue
  }, [value, minValue])

  return {
    value,
    units,
    displayText,
    formattedDisplay,
    incrementByTenMillion,
    decrementByTenMillion,
    incrementByBillion,
    decrementByBillion,
    isAtMinimum,
    canDecrease
  }
}