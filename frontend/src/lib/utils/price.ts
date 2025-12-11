/**
 * 가격 관련 유틸리티 함수
 * 한국식 가격 표기 변환 및 포맷팅
 */

/**
 * 문자열 가격을 숫자로 변환
 * @param priceStr - 가격 문자열 (예: "1억 2천만원", "3천만", "150000000")
 * @returns 숫자 가격
 * @example
 * parseKoreanPrice("1억 2천만원") // 120000000
 * parseKoreanPrice("3천만") // 30000000
 * parseKoreanPrice("150,000,000") // 150000000
 */
export const parseKoreanPrice = (priceStr: string | number): number => {
  if (!priceStr && priceStr !== 0) return 0

  // 이미 숫자인 경우
  if (typeof priceStr === 'number') return priceStr

  // 한글 단위 변환 테이블
  const units: Record<string, number> = {
    '조': 1000000000000,
    '억': 100000000,
    '천만': 10000000,
    '백만': 1000000,
    '만': 10000,
    '천': 1000,
    '백': 100
  }

  let total = 0
  // 콤마, 공백, '원', 그리고 '/월', '/년' 등의 단위 접미사 제거
  let str = priceStr.replace(/[,\s원]|\/[월년일주]/g, '')

  // "3억 2천만" 같은 한글 단위 형식 파싱
  for (const [unit, value] of Object.entries(units)) {
    const regex = new RegExp(`(\\d+(\\.\\d+)?)\\s*${unit}`)
    const match = str.match(regex)
    if (match) {
      total += parseFloat(match[1]) * value
      str = str.replace(match[0], '')
    }
  }

  // 남은 숫자 처리 (단위 없는 경우)
  const remaining = str.replace(/[^\d.]/g, '')
  if (remaining) {
    const num = parseFloat(remaining)
    if (!isNaN(num)) {
      // 만약 이미 단위가 처리되었고 남은 숫자가 1000 미만이면 그대로 더함
      // 그렇지 않으면 원 단위로 간주
      if (total > 0 && num < 1000) {
        total += num
      } else {
        total += num
      }
    }
  }

  return Math.floor(total)
}

/**
 * 숫자를 한국식 가격 문자열로 변환
 * @param price - 숫자 가격
 * @param options - 포맷 옵션
 * @returns 포맷된 가격 문자열
 * @example
 * formatPrice(120000000) // "1억 2천만"
 * formatPrice(30000000) // "3천만"
 * formatPrice(5000) // "5천"
 */
export const formatPrice = (
  price: number,
  options?: {
    includeWon?: boolean // '원' 단위 포함 여부
    useComma?: boolean // 콤마 사용 여부
    minUnit?: '원' | '천' | '만' | '천만' | '억' // 최소 표시 단위
  }
): string => {
  const { includeWon = false, useComma = false, minUnit = '원' } = options || {}

  if (!price || price === 0) return includeWon ? '0원' : '0'

  // 최소 단위 설정
  const minUnitValue = {
    '원': 1,
    '천': 1000,
    '만': 10000,
    '천만': 10000000,
    '억': 100000000
  }[minUnit]

  // 최소 단위보다 작은 경우 0 처리
  if (price < minUnitValue) {
    return includeWon ? '0원' : '0'
  }

  // 콤마 포맷 사용
  if (useComma) {
    const formatted = price.toLocaleString('ko-KR')
    return includeWon ? `${formatted}원` : formatted
  }

  // 한글 단위 포맷 (만 단위를 한 묶음으로 처리)
  const parts: string[] = []
  const jo = Math.floor(price / 1_000_000_000_000) // 조
  const eok = Math.floor((price % 1_000_000_000_000) / 100_000_000) // 억
  const manUnits = Math.floor((price % 100_000_000) / 10_000) // 만(개수, 0~9999)

  if (jo > 0) parts.push(`${jo}조`)
  if (eok > 0) parts.push(`${eok}억`)

  if (manUnits > 0) {
    const thousands = Math.floor(manUnits / 1000) // 천만 단위의 천 자리(예: 4500 -> 4)
    const hundreds = Math.floor((manUnits % 1000) / 100) // 백만 단위의 백 자리(예: 4500 -> 5)
    const rest = manUnits % 100 // 십만/만 자리(예: 1250 -> 50)

    const manSegments: string[] = []
    if (thousands > 0) manSegments.push(`${thousands}천`)
    if (hundreds > 0) manSegments.push(`${hundreds}백`)
    if (rest > 0) manSegments.push(`${rest}`) // 십/일 자리수는 숫자로 표기: 50만, 12만 등

    const manPart = `${manSegments.join('') || ''}만`
    parts.push(manPart)
  }

  // 만 단위 미만(천/원) 처리
  const belowMan = price % 10_000
  if (minUnit === '원' || minUnit === '천') {
    const cheon = Math.floor(belowMan / 1000) // 천원 단위
    if (cheon > 0) parts.push(`${cheon}천`)
    if (minUnit === '원') {
      const won = belowMan % 1000
      if (won > 0 && parts.length === 0) parts.push(won.toString())
    }
  }

  const result = parts.join(' ') || '0'
  return includeWon ? `${result}원` : result
}

/**
 * 가격 유효성 검증
 * @param price - 검증할 가격
 * @returns 유효 여부
 */
export const validatePrice = (price: number): boolean => {
  return (
    typeof price === 'number' &&
    !isNaN(price) &&
    price >= 0 &&
    price <= Number.MAX_SAFE_INTEGER
  )
}

/**
 * 가격 범위 포맷
 * @param minPrice - 최소 가격
 * @param maxPrice - 최대 가격
 * @returns 포맷된 가격 범위 문자열
 * @example
 * formatPriceRange(10000000, 50000000) // "1천만 ~ 5천만"
 */
export const formatPriceRange = (
  minPrice: number,
  maxPrice: number,
  options?: Parameters<typeof formatPrice>[1]
): string => {
  if (minPrice === maxPrice) {
    return formatPrice(minPrice, options)
  }

  return `${formatPrice(minPrice, options)} ~ ${formatPrice(maxPrice, options)}`
}

/**
 * 월 가격을 다른 단위로 변환
 * @param monthlyPrice - 월 가격
 * @param unit - 변환할 단위
 * @returns 변환된 가격
 */
export const convertPriceUnit = (
  monthlyPrice: number,
  unit: 'day' | 'week' | 'month' | 'year'
): number => {
  switch (unit) {
    case 'day':
      return Math.floor(monthlyPrice / 30)
    case 'week':
      return Math.floor(monthlyPrice / 4)
    case 'month':
      return monthlyPrice
    case 'year':
      return monthlyPrice * 12
    default:
      return monthlyPrice
  }
}

/**
 * 가격 단위 텍스트 반환
 * @param unit - 가격 단위
 * @returns 한글 단위 텍스트
 */
export const getPriceUnitText = (unit: 'day' | 'week' | 'month' | 'year'): string => {
  const unitMap = {
    'day': '일',
    'week': '주',
    'month': '월',
    'year': '년'
  }
  return unitMap[unit] || '월'
}

/**
 * 내부 헬퍼: 숫자 → 값 문자열 (한글 단위 or 콤마)
 */
export type PriceFormatStyle = 'korean' | 'comma'

const formatValueByStyle = (
  price: number,
  style: PriceFormatStyle,
  opts?: { minUnit?: '원' | '천' | '만' | '천만' | '억' }
): string => {
  if (style === 'comma') {
    return price.toLocaleString('ko-KR')
  }
  // korean style
  return formatPrice(price, { includeWon: false, useComma: false, minUnit: opts?.minUnit })
}

/**
 * 한글 단위 기반 값만 반환(접미사/단위 제외)
 * 예) 120000000 => "1억 2천만"
 */
export const formatKoreanValue = (
  price: number,
  opts?: { minUnit?: '원' | '천' | '만' | '천만' | '억' }
): string => {
  return formatValueByStyle(price, 'korean', { minUnit: opts?.minUnit })
}

/**
 * 값/접미사를 분리해서 반환
 * - value: 값 문자열("1천만" 또는 "10,000")
 * - suffix: 
 *   - includeWon=true: "원/월" 또는 "원 / 월"(tightSlash 여부)
 *   - includeWon=false: "/월" 또는 "/ 월"
 */
export const formatPriceParts = (
  price: number,
  unit: string,
  opts?: {
    style?: PriceFormatStyle
    includeWon?: boolean
    tightSlash?: boolean
    minUnit?: '원' | '천' | '만' | '천만' | '억'
  }
): { value: string; suffix: string } => {
  const style = opts?.style ?? 'korean'
  const includeWon = opts?.includeWon ?? true
  const tightSlash = opts?.tightSlash ?? true

  const value = formatValueByStyle(price, style, { minUnit: opts?.minUnit })
  
  // 새로운 형태 (예: "4주", "1개월")를 직접 사용, 기존 형태는 변환 함수 사용
  const unitText = ['day', 'week', 'month', 'year'].includes(unit) 
    ? getPriceUnitText(unit as 'day' | 'week' | 'month' | 'year')
    : unit

  const slash = tightSlash ? '/' : ' / '
  const won = includeWon ? '원' : ''

  const suffix = includeWon ? `${won}${slash}${unitText}` : `${slash}${unitText}`
  return { value, suffix }
}

/**
 * 합계 값 포맷
 * - 예: 120000000, 2 → "2억 4천만 원"(style='korean', includeWon=true)
 */
export const formatSubtotal = (
  price: number,
  quantity: number,
  opts?: { style?: PriceFormatStyle; includeWon?: boolean; minUnit?: '원' | '천' | '만' | '천만' | '억' }
): string => {
  const style = opts?.style ?? 'korean'
  const includeWon = opts?.includeWon ?? true
  const total = Math.max(0, Math.floor((price || 0) * (quantity || 0)))
  const value = formatValueByStyle(total, style, { minUnit: opts?.minUnit })
  return includeWon ? `${value}원` : value
}

/**
 * 단위 가격 계산 (price를 period_value로 나눈 값)
 * @param totalPrice - 총 가격 (API에서 받은 price 값)
 * @param periodValue - 기간 값 (API에서 받은 period_value)
 * @returns 단위 가격
 * @example
 * calculateUnitPrice(168000, 4) // 42000 (168,000원을 4주로 나눈 주당 가격)
 */
export const calculateUnitPrice = (totalPrice: number, periodValue: number): number => {
  if (!periodValue || periodValue <= 0) return totalPrice
  return Math.floor(totalPrice / periodValue)
}

/**
 * 매체 가격 계산 (반올림 오차 방지)
 * 최소 계약기간일 때는 원래 가격 그대로, 추가 기간만 단위가격으로 계산
 * @param originalPrice - 원래 가격 (API에서 받은 price 값)
 * @param originalPeriod - 원래 계약 기간 (최소 계약 기간)
 * @param currentPeriod - 현재 선택한 기간
 * @returns 정확한 매체 가격
 * @example
 * calculateMediaPrice(100000000, 1, 1) // 100000000 (1개월일 때 원가 그대로)
 * calculateMediaPrice(100000000, 1, 2) // 199999996 (1개월 원가 + 1개월 추가분)
 */
export const calculateMediaPrice = (
  originalPrice: number,
  originalPeriod: number,
  currentPeriod: number
): number => {
  // 최소 계약기간일 때는 원래 가격 그대로
  if (currentPeriod <= originalPeriod) {
    return originalPrice
  }
  
  // 추가 기간이 있을 때만 계산
  const unitPrice = Math.floor(originalPrice / originalPeriod)
  const additionalPeriod = currentPeriod - originalPeriod
  
  return originalPrice + (unitPrice * additionalPeriod)
}
