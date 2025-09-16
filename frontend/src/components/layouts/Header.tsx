'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Menu, X } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface HeaderProps {
  isAuthenticated?: boolean
  userName?: string
}

export default function Header({ isAuthenticated = false, userName }: HeaderProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen)
  }

  return (
    <header className="sticky top-0 z-50 w-full bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          {/* 로고 */}
          <Link
            href="/"
            className="flex items-center space-x-2"
          >
            <span className="text-2xl font-bold text-gray-900">adrover</span>
          </Link>

          {/* 중앙 네비게이션 - 데스크톱 */}
          <nav className="hidden md:flex items-center space-x-8">
            <Link
              href="/"
              className="text-sm font-medium text-gray-700 hover:text-primary transition-colors"
            >
              캠페인 생성
            </Link>
            <Link
              href="/media-search"
              className="text-sm font-medium text-gray-700 hover:text-primary transition-colors"
            >
              매체 찾기
            </Link>
          </nav>

          {/* 우측 사용자 메뉴 - 데스크톱 */}
          <div className="hidden md:flex items-center space-x-4">
            {isAuthenticated ? (
              <>
                <span className="text-sm text-gray-700">
                  안녕하세요, {userName}님
                </span>
                <Button variant="outline" size="sm">
                  내 정보
                </Button>
                <Button variant="ghost" size="sm">
                  로그아웃
                </Button>
              </>
            ) : (
              <>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/auth/login">로그인</Link>
                </Button>
                <Button size="sm" asChild>
                  <Link href="/auth/register">회원가입</Link>
                </Button>
              </>
            )}
          </div>

          {/* 모바일 메뉴 버튼 */}
          <button
            onClick={toggleMobileMenu}
            className="md:hidden p-2 text-gray-700 hover:text-primary transition-colors"
            aria-label="메뉴 열기"
          >
            {isMobileMenuOpen ? (
              <X className="h-6 w-6" />
            ) : (
              <Menu className="h-6 w-6" />
            )}
          </button>
        </div>

        {/* 모바일 메뉴 */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t py-4">
            <nav className="flex flex-col space-y-4">
              <Link
                href="/"
                className="text-sm font-medium text-gray-700 hover:text-primary transition-colors px-2 py-1"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                캠페인 생성
              </Link>
              <Link
                href="/media-search"
                className="text-sm font-medium text-gray-700 hover:text-primary transition-colors px-2 py-1"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                매체 찾기
              </Link>

              <div className="border-t pt-4 space-y-2">
                {isAuthenticated ? (
                  <>
                    <div className="px-2 py-1 text-sm text-gray-700">
                      안녕하세요, {userName}님
                    </div>
                    <Button variant="outline" size="sm" className="w-full" asChild>
                      <Link href="/profile" onClick={() => setIsMobileMenuOpen(false)}>
                        내 정보
                      </Link>
                    </Button>
                    <Button variant="ghost" size="sm" className="w-full">
                      로그아웃
                    </Button>
                  </>
                ) : (
                  <>
                    <Button variant="ghost" size="sm" className="w-full" asChild>
                      <Link href="/auth/login" onClick={() => setIsMobileMenuOpen(false)}>
                        로그인
                      </Link>
                    </Button>
                    <Button size="sm" className="w-full" asChild>
                      <Link href="/auth/register" onClick={() => setIsMobileMenuOpen(false)}>
                        회원가입
                      </Link>
                    </Button>
                  </>
                )}
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  )
}