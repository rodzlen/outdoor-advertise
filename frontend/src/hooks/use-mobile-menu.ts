'use client'

import { useState, useCallback, useEffect } from 'react'

// 전역 모바일 메뉴 상태 관리
let globalMobileMenuState = false
const subscribers = new Set<(isOpen: boolean) => void>()

export function useMobileMenu() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(globalMobileMenuState)

  // 초기 상태 동기화
  useEffect(() => {
    setIsMobileMenuOpen(globalMobileMenuState)
  }, [])

  // 구독 설정
  const subscribe = useCallback((callback: (isOpen: boolean) => void) => {
    subscribers.add(callback)
    // 즉시 현재 상태 전달
    callback(globalMobileMenuState)
    return () => {
      subscribers.delete(callback)
    }
  }, [])

  // 상태 변경 함수
  const setMobileMenuOpen = useCallback((open: boolean) => {
    globalMobileMenuState = open
    setIsMobileMenuOpen(open)
    // 모든 구독자에게 알림
    subscribers.forEach(callback => callback(open))
  }, [])

  const toggleMobileMenu = useCallback(() => {
    setMobileMenuOpen(!globalMobileMenuState)
  }, [setMobileMenuOpen])

  return {
    isMobileMenuOpen,
    setMobileMenuOpen,
    toggleMobileMenu,
    subscribe
  }
}