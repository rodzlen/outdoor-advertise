/**
 * 기간 단위 처리 유틸리티 함수들
 */

export type PeriodType = '개월' | '주'

/**
 * 기간 타입에 따른 표시용 레이블 반환
 */
export function getPeriodLabel(periodType: PeriodType): string {
  return periodType === '주' ? '주' : '개월'
}

/**
 * 기간 값과 타입을 조합한 문자열 생성
 */
export function formatPeriod(value: number, periodType: PeriodType): string {
  return `${value}${getPeriodLabel(periodType)}`
}

/**
 * 기간 타입에 따른 최대값 반환
 */
export function getMaxPeriodValue(periodType: PeriodType): number {
  return periodType === '주' ? 52 : 12 // 주: 최대 52주(1년), 개월: 최대 12개월
}

/**
 * 최소 기간값 반환 (period_value 기반)
 */
export function getMinPeriodValue(periodValue: number): number {
  return periodValue || 1
}

/**
 * 기간 증감 단위 반환 (항상 1단위)
 * period_value는 최소값으로만 사용하고, 증감은 항상 1단위로 처리
 */
export function getPeriodStep(periodType: PeriodType): number {
  return 1 // 주면 1주, 개월이면 1개월씩 증감
}

/**
 * 최대 기간값 반환 (period_type 기반, period_value와 무관)
 */
export function getAdjustedMaxPeriodValue(periodType: PeriodType): number {
  return getMaxPeriodValue(periodType)
}

/**
 * 유효한 기간 값 검증 (최소값 이상인지 확인)
 */
export function isValidPeriodValue(value: number, minPeriodValue: number): boolean {
  if (minPeriodValue <= 0) return false
  return value >= minPeriodValue && value > 0
}

/**
 * period_type을 priceUnit으로 변환
 */
export function getPriceUnit(periodType: PeriodType): 'week' | 'month' {
  return periodType === '주' ? 'week' : 'month'
}

/**
 * period_type에 따른 가격 단위 레이블 반환
 */
export function getPriceUnitLabel(periodType: PeriodType): string {
  return periodType === '주' ? '주' : '월'
}