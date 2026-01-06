'use client'

import { useEffect } from 'react'

export function DevToolsBlocker() {
  useEffect(() => {
    // 프로덕션 환경에서만 동작
    if (process.env.NODE_ENV !== 'production') return

    // 우클릭 차단
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault()
      return false
    }

    // 개발자도구 단축키 차단
    const handleKeyDown = (e: KeyboardEvent) => {
      // F12
      if (e.key === 'F12') {
        e.preventDefault()
        return false
      }

      // Ctrl+Shift+I (개발자도구)
      if (e.ctrlKey && e.shiftKey && e.key === 'I') {
        e.preventDefault()
        return false
      }

      // Ctrl+Shift+J (콘솔)
      if (e.ctrlKey && e.shiftKey && e.key === 'J') {
        e.preventDefault()
        return false
      }

      // Ctrl+Shift+C (요소 선택)
      if (e.ctrlKey && e.shiftKey && e.key === 'C') {
        e.preventDefault()
        return false
      }

      // Ctrl+U (소스 보기)
      if (e.ctrlKey && e.key === 'u') {
        e.preventDefault()
        return false
      }

      // Cmd+Option+I (Mac 개발자도구)
      if (e.metaKey && e.altKey && e.key === 'i') {
        e.preventDefault()
        return false
      }

      // Cmd+Option+J (Mac 콘솔)
      if (e.metaKey && e.altKey && e.key === 'j') {
        e.preventDefault()
        return false
      }

      // Cmd+Option+U (Mac 소스 보기)
      if (e.metaKey && e.altKey && e.key === 'u') {
        e.preventDefault()
        return false
      }
    }

    document.addEventListener('contextmenu', handleContextMenu)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  return null
}
