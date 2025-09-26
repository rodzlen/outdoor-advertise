'use client'

import Link from 'next/link'
import { useState } from 'react'
import { usePathname } from 'next/navigation'
import { Menu, X, User, LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import LoginModal from '@/components/shared/auth/login-modal'
import SignupModal from '@/components/shared/auth/signup-modal'

interface HeaderProps {
  isAuthenticated?: boolean
  userName?: string
}

export default function Header({ isAuthenticated = false, userName }: HeaderProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false)
  const [isSignupModalOpen, setIsSignupModalOpen] = useState(false)
  const pathname = usePathname()

  // 매체 찾기 관련 페이지인지 확인
  const isMediaPage = pathname?.startsWith('/media-search') ||
                      pathname?.startsWith('/media-list') ||
                      pathname?.startsWith('/media-detail')

  // 캠페인 관련 페이지인지 확인
  const isCampaignPage = pathname?.startsWith('/campaigns')

  // 관심 매체 페이지인지 확인
  const isBookmarkPage = pathname?.startsWith('/media-bookmark')

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen)
  }

  const handleOpenLoginModal = () => {
    setIsLoginModalOpen(true)
    setIsSignupModalOpen(false)
  }

  const handleOpenSignupModal = () => {
    setIsSignupModalOpen(true)
    setIsLoginModalOpen(false)
  }

  const handleCloseModals = () => {
    setIsLoginModalOpen(false)
    setIsSignupModalOpen(false)
  }

  return (
    <header className="sticky top-0 z-50 max-w-full bg-white">
      <div className="mx-auto w-full max-w-full">
        <div className="flex h-20 items-center justify-between px-2 sm:px-20 md:px-20 lg:px-20 relative">
          {/* 로고 */}
          <Link
            href="/"
            className="flex items-center"
          >
            <span className="text-2xl font-bold text-[#111111]">adrover</span>
          </Link>

          {/* 중앙 네비게이션 - 데스크톱 */}
          <nav className="hidden md:flex items-center gap-6 absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <Link
              href="/"
              className="text-base font-normal text-[#767676] hover:text-[#111111] transition-colors"
            >
              캠페인 생성
            </Link>
            <div className="w-px h-[10px] bg-[#e5e5ec]" />
            <Link
              href="/media-search"
              className={`text-base transition-colors ${
                isMediaPage
                  ? 'font-bold text-[#111111]'
                  : 'font-normal text-[#767676] hover:text-[#111111]'
              }`}
            >
              매체 찾기
            </Link>
            {isAuthenticated && (
              <>
                <div className="w-px h-[10px] bg-[#e5e5ec]" />
                <Link
                  href="/campaigns"
                  className={`text-base transition-colors ${
                    isCampaignPage
                      ? 'font-bold text-[#111111]'
                      : 'font-normal text-[#767676] hover:text-[#111111]'
                  }`}
                >
                  캠페인
                </Link>
                <div className="w-px h-[10px] bg-[#e5e5ec]" />
                <Link
                  href="/media-bookmark"
                  className={`text-base transition-colors ${
                    isBookmarkPage
                      ? 'font-bold text-[#111111]'
                      : 'font-normal text-[#767676] hover:text-[#111111]'
                  }`}
                >
                  관심 매체
                </Link>
              </>
            )}
          </nav>

          {/* 우측 사용자 메뉴 - 데스크톱 */}
          <div className="hidden md:flex items-center">
            {isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-[42px] w-[42px] rounded-full p-0 hover:bg-[#f7f7fb] border border-[#f1f1f5]">
                    <Avatar className="h-full w-full">
                      <AvatarImage src="/image/placeholder.jpg" alt={userName} />
                      <AvatarFallback className="bg-[#f7f7fb] text-[#767676]">
                        <User className="h-5 w-5" />
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-[160px] rounded-xl bg-white shadow-lg border-0 p-2">
                  <DropdownMenuItem asChild className="cursor-pointer rounded-lg px-3 py-2 text-sm font-normal text-[#111111] hover:bg-gray-100">
                    <Link href="/profile" className="flex items-center gap-2">
                      <User className="h-4 w-4" />
                      프로필
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="cursor-pointer rounded-lg px-3 py-2 text-sm font-normal text-[#dc0000] hover:bg-gray-100"
                    onClick={async () => {
                      try {
                        const response = await fetch('/api/auth/logout', {
                          method: 'POST',
                        })
                        if (response.ok) {
                          window.location.href = '/'
                        }
                      } catch (error) {
                        console.error('Logout error:', error)
                      }
                    }}
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    로그아웃
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button
                variant="ghost"
                className="text-base font-semibold text-[#767676] hover:text-[#111111]"
                onClick={handleOpenLoginModal}
              >
                로그인/회원가입
              </Button>
            )}
          </div>

          {/* 모바일 메뉴 버튼 */}
          <button
            onClick={toggleMobileMenu}
            className="md:hidden p-2 text-[#767676] hover:text-[#111111] transition-colors"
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
          <div className="md:hidden border-t border-[#e5e5ec] px-6 py-4">
            <nav className="flex flex-col space-y-4">
              <Link
                href="/"
                className="text-base font-normal text-[#767676] hover:text-[#111111] transition-colors px-2 py-1"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                캠페인 생성
              </Link>
              <Link
                href="/media-search"
                className={`text-base transition-colors px-2 py-1 ${
                  isMediaPage
                    ? 'font-bold text-[#111111]'
                    : 'font-normal text-[#767676] hover:text-[#111111]'
                }`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                매체 찾기
              </Link>
              {isAuthenticated && (
                <>
                  <Link
                    href="/campaigns"
                    className={`text-base transition-colors px-2 py-1 ${
                      isCampaignPage
                        ? 'font-bold text-[#111111]'
                        : 'font-normal text-[#767676] hover:text-[#111111]'
                    }`}
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    캠페인
                  </Link>
                  <Link
                    href="/media-bookmark"
                    className={`text-base transition-colors px-2 py-1 ${
                      isBookmarkPage
                        ? 'font-bold text-[#111111]'
                        : 'font-normal text-[#767676] hover:text-[#111111]'
                    }`}
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    관심 매체
                  </Link>
                </>
              )}

              <div className="border-t border-[#e5e5ec] pt-4 space-y-3">
                {isAuthenticated ? (
                  <>
                    <div className="flex items-center gap-3 px-2">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src="/image/placeholder.jpg" alt={userName} />
                        <AvatarFallback className="bg-[#f7f7fb] text-[#767676]">
                          <User className="h-4 w-4" />
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-sm text-[#111111]">{userName || '사용자'}님</span>
                    </div>
                    <Button variant="ghost" className="w-full justify-start text-[#111111]" asChild>
                      <Link href="/profile" onClick={() => setIsMobileMenuOpen(false)}>
                        <User className="mr-2 h-4 w-4" />
                        프로필
                      </Link>
                    </Button>
                    <Button
                      variant="ghost"
                      className="w-full justify-start text-[#dc0000] hover:text-[#dc0000] hover:bg-red-50"
                      onClick={async () => {
                        try {
                          const response = await fetch('/api/auth/logout', {
                            method: 'POST',
                          })
                          if (response.ok) {
                            window.location.href = '/'
                          }
                        } catch (error) {
                          console.error('Logout error:', error)
                        }
                      }}
                    >
                      <LogOut className="mr-2 h-4 w-4" />
                      로그아웃
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="ghost"
                    className="w-full text-base font-semibold text-[#767676] hover:text-[#111111]"
                    onClick={() => {
                      setIsMobileMenuOpen(false)
                      handleOpenLoginModal()
                    }}
                  >
                    로그인/회원가입
                  </Button>
                )}
              </div>
            </nav>
          </div>
        )}
      </div>

      {/* 모달 */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={handleCloseModals}
        onSwitchToSignup={handleOpenSignupModal}
      />
      <SignupModal
        isOpen={isSignupModalOpen}
        onClose={handleCloseModals}
        onSwitchToLogin={handleOpenLoginModal}
      />
    </header>
  )
}