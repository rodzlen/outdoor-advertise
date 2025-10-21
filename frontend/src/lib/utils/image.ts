/**
 * 이미지 관련 유틸리티 함수
 * 이미지 URL 검증 및 처리
 */

/**
 * 이미지 URL 유효성 검증
 * @param url - 검증할 이미지 URL
 * @returns 유효한 URL인지 여부
 * @example
 * validateImageUrl('/images/example.png') // true (상대 경로)
 * validateImageUrl('https://example.com/image.jpg') // true (절대 URL)
 * validateImageUrl('') // false (빈 문자열)
 * validateImageUrl(undefined) // false
 */
export function validateImageUrl(url: string | undefined): boolean {
  // 빈 문자열이나 undefined는 유효하지 않음
  if (!url || url.trim() === '') return false

  // 상대 경로는 허용
  if (url.startsWith('/')) return true

  // 절대 URL 검증
  try {
    new URL(url)
    return true
  } catch {
    return false
  }
}

/**
 * 이미지 URL 배열 필터링
 * @param urls - 필터링할 이미지 URL 배열
 * @returns 유효한 URL만 포함된 배열
 * @example
 * filterValidImageUrls(['/img1.png', '', 'https://example.com/img2.jpg', undefined])
 * // ['/img1.png', 'https://example.com/img2.jpg']
 */
export function filterValidImageUrls(
  urls: (string | undefined)[]
): string[] {
  return urls.filter((url): url is string => validateImageUrl(url))
}

/**
 * 단일 또는 배열 이미지 URL 정규화
 * @param images - 단일 URL 또는 URL 배열
 * @returns 유효한 URL 배열
 * @example
 * normalizeImageUrls('/image.png') // ['/image.png']
 * normalizeImageUrls(['/img1.png', '/img2.png']) // ['/img1.png', '/img2.png']
 * normalizeImageUrls(undefined) // []
 */
export function normalizeImageUrls(
  images: string | string[] | undefined
): string[] {
  if (!images) return []

  const imageArray = Array.isArray(images) ? images : [images]
  return filterValidImageUrls(imageArray)
}
