/**
 * 약관 content 관련 유틸리티 함수들
 */

/**
 * 약관 content를 파싱합니다.
 * JSON 문자열인 경우 객체로 변환하고, 이미 객체인 경우 그대로 반환합니다.
 */
export function parseTermsContent(content: string | object): object | null {
  try {
    if (typeof content === 'string') {
      // 빈 문자열인 경우 null 반환
      if (!content.trim()) {
        return null
      }
      return JSON.parse(content)
    }
    return content
  } catch (error) {
    console.error('Failed to parse terms content:', error)
    return null
  }
}

/**
 * 약관 content를 JSON 문자열로 변환합니다.
 */
export function stringifyTermsContent(content: object): string {
  try {
    if (!content) {
      return ''
    }
    return JSON.stringify(content)
  } catch (error) {
    console.error('Failed to stringify terms content:', error)
    return ''
  }
}

/**
 * TipTap 에디터용 기본 빈 문서 구조를 반환합니다.
 */
export function getEmptyTermsContent(): object {
  return {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: []
      }
    ]
  }
}