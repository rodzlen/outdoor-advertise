import { useState, useCallback, useEffect } from 'react'
import type { UseMapExpandOptions, UseMapExpandReturn } from '../types'

/**
 * 지도 확대/축소 상태 관리 훅
 *
 * @param options - 확대/축소 옵션
 * @returns 확대/축소 상태 및 제어 함수
 */
export function useMapExpand(options: UseMapExpandOptions = {}): UseMapExpandReturn {
  const { defaultExpanded = false, onExpand } = options
  const [isExpanded, setIsExpanded] = useState(defaultExpanded)

  const toggleExpand = useCallback(() => {
    setIsExpanded(prev => {
      const newState = !prev
      onExpand?.(newState)
      return newState
    })
  }, [onExpand])

  const setExpanded = useCallback((expanded: boolean) => {
    setIsExpanded(expanded)
    onExpand?.(expanded)
  }, [onExpand])

  // ESC 키로 전체화면 종료
  useEffect(() => {
    if (!isExpanded) return

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setExpanded(false)
      }
    }

    document.addEventListener('keydown', handleEsc)
    return () => document.removeEventListener('keydown', handleEsc)
  }, [isExpanded, setExpanded])

  // 전체화면 시 body 스크롤 방지
  useEffect(() => {
    if (isExpanded) {
      const originalOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      return () => {
        document.body.style.overflow = originalOverflow
      }
    }
  }, [isExpanded])

  return {
    isExpanded,
    toggleExpand,
    setExpanded,
  }
}