/**
 * 약관 API 응답 데이터를 UI 타입으로 변환하는 매핑 함수들
 */

import type { TermsVersion, Terms } from '@/types/entities/terms'

/**
 * 버전 문자열을 비교합니다 (semantic versioning)
 */
function compareVersions(version1: string, version2: string): number {
  const v1Parts = version1.split('.').map(Number)
  const v2Parts = version2.split('.').map(Number)
  
  for (let i = 0; i < Math.max(v1Parts.length, v2Parts.length); i++) {
    const v1Part = v1Parts[i] || 0
    const v2Part = v2Parts[i] || 0
    
    if (v1Part > v2Part) return 1
    if (v1Part < v2Part) return -1
  }
  return 0
}

/**
 * API 응답 타입 정의 (Swagger 기반)
 */
interface ApiTermsResponse {
  type?: string
  terms?: {
    version?: string
    content?: string
    created_at?: string
    adjust_at?: string
  }[]
}

interface ApiTerm {
  version?: string
  content?: string
  created_at?: string
  adjust_at?: string
}

/**
 * 약관 타입명을 한글로 변환
 */
export function getTermsTypeName(termType: string): string {
  const typeMap: Record<string, string> = {
    'tos': '이용약관',
    'privacy': '개인정보처리방침',
    'marketing': '마케팅 약관'
  }
  
  return typeMap[termType] || '약관'
}

/**
 * API 응답의 약관 목록을 TermsVersion 배열로 변환
 */
export function mapApiTermsToVersions(
  apiResponse: ApiTermsResponse, 
  termType: string = 'service'
): TermsVersion[] {
  if (!apiResponse.terms || !Array.isArray(apiResponse.terms)) {
    return []
  }

  const title = getTermsTypeName(termType)
  
  const sortedTerms = apiResponse.terms
    .filter((term): term is Required<ApiTerm> => 
      Boolean(term.version && term.created_at)
    )
    .sort((a, b) => {
      // 먼저 버전으로 비교 (높은 버전이 앞으로)
      const versionCompare = compareVersions(b.version!, a.version!)
      if (versionCompare !== 0) return versionCompare
      
      // 버전이 같으면 날짜로 비교 (최신 날짜가 앞으로)
      return new Date(b.created_at!).getTime() - new Date(a.created_at!).getTime()
    })
    .map((term, index) => ({
      id: `${termType}_${term.version}_${index}`, // 고유 ID 생성 (인덱스 포함)
      version: `v${term.version}`, // 화면 표시용으로 v 접두사 추가
      title,
      isActive: index === 0, // 정렬 후 첫 번째 항목(최신)을 활성으로 설정
      createdAt: term.created_at,
      createdBy: '관리자' // API에서 제공하지 않으므로 기본값
    }))

  return sortedTerms
}

/**
 * API 응답의 개별 약관을 Terms 객체로 변환
 */
export function mapApiTermToTerms(
  term: ApiTerm,
  termType: string = 'service',
  id?: string
): Terms {
  const title = getTermsTypeName(termType)
  
  return {
    id: id || `${termType}_${term.version || 'unknown'}`,
    version: `v${term.version || '1.0'}`, // 화면 표시용으로 v 접두사 추가
    title,
    content: term.content || '',
    isActive: true, // 개별 조회 시 활성으로 가정
    createdAt: term.created_at || new Date().toISOString(),
    updatedAt: term.adjust_at || term.created_at || new Date().toISOString(),
    createdBy: '관리자'
  }
}

/**
 * 약관 생성 요청 데이터 변환
 */
export function mapTermsFormDataToApiRequest(formData: {
  title: string
  content: string
  version?: string
  adjustAt?: string
}, termType: string = 'tos'): Record<string, any> {
  // date 형식을 ISO 문자열로 변환 (자정 시간으로 설정)
  let adjustAtISO = new Date().toISOString()
  if (formData.adjustAt) {
    // 날짜에 자정 시간(00:00:00)을 추가하여 ISO 문자열로 변환
    adjustAtISO = new Date(formData.adjustAt + 'T00:00:00').toISOString()
  }
  
  return {
    type: termType,  // 약관 타입 (tos, privacy, marketing)
    content: formData.content,
    version: formData.version || '1.0',  // 사용자 입력 그대로 전송
    adjust_at: adjustAtISO,
  }
}

/**
 * 약관 타입 상수
 */
export const TERMS_TYPES = {
  TOS: 'tos',        // 이용약관 (Terms of Service)
  PRIVACY: 'privacy', // 개인정보처리방침
  MARKETING: 'marketing' // 마케팅 약관
} as const

export type TermsType = typeof TERMS_TYPES[keyof typeof TERMS_TYPES]