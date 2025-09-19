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

  // 한글 단위 포맷
  const jo = Math.floor(price / 1000000000000)
  const eok = Math.floor((price % 1000000000000) / 100000000)
  const cheonman = Math.floor((price % 100000000) / 10000000)
  const baekman = Math.floor((price % 10000000) / 1000000)
  const man = Math.floor((price % 1000000) / 10000)
  const cheon = Math.floor((price % 10000) / 1000)

  const parts: string[] = []
  if (jo > 0) parts.push(`${jo}조`)
  if (eok > 0) parts.push(`${eok}억`)
  if (cheonman > 0) parts.push(`${cheonman}천만`)
  if (baekman > 0) parts.push(`${baekman}백만`)
  if (man > 0) parts.push(`${man}만`)

  // 최소 단위에 따라 표시
  if (minUnit === '원' || minUnit === '천') {
    if (cheon > 0) parts.push(`${cheon}천`)
    if (minUnit === '원') {
      const won = price % 1000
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