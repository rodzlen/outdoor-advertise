/**
 * 전화번호 포매팅 유틸리티
 */

/**
 * 전화번호를 010-xxxx-xxxx 형식으로 포매팅
 * @param value 입력된 전화번호 문자열
 * @returns 포매팅된 전화번호
 */
export function formatPhoneNumber(value: string): string {
  // 숫자만 추출
  const numbers = value.replace(/[^\d]/g, '')
  
  // 길이에 따른 포매팅
  if (numbers.length <= 3) {
    return numbers
  } else if (numbers.length <= 7) {
    return `${numbers.slice(0, 3)}-${numbers.slice(3)}`
  } else if (numbers.length <= 11) {
    return `${numbers.slice(0, 3)}-${numbers.slice(3, 7)}-${numbers.slice(7, 11)}`
  }
  
  // 11자리를 초과하면 11자리까지만 포매팅
  return `${numbers.slice(0, 3)}-${numbers.slice(3, 7)}-${numbers.slice(7, 11)}`
}

/**
 * 포매팅된 전화번호에서 숫자만 추출
 * @param formattedPhone 포매팅된 전화번호
 * @returns 숫자만 포함된 전화번호
 */
export function extractPhoneNumbers(formattedPhone: string): string {
  return formattedPhone.replace(/[^\d]/g, '')
}

/**
 * 전화번호 유효성 검사
 * @param phone 전화번호 (포매팅 여부 무관)
 * @returns 유효한 전화번호인지 여부
 */
export function isValidPhoneNumber(phone: string): boolean {
  const numbers = extractPhoneNumbers(phone)
  return /^01[0-9]{8,9}$/.test(numbers)
}