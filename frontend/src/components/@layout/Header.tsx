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
import { useAuthModal } from '@/components/ui/modal-v2/hooks/use-auth-modal'
import { AuthService } from '@/services/auth.service'
import { useNotification } from '@/app/(admin)/admin/_components/notification'

interface HeaderProps {
  isAuthenticated?: boolean
  userName?: string
}

export default function Header({ isAuthenticated = false, userName }: HeaderProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const { openLoginModal, openSignupModal } = useAuthModal()
  const { addNotification } = useNotification()
  const pathname = usePathname()
  
  // Admin 여부 체크
  const isAdmin = typeof window !== 'undefined' && localStorage.getItem('isAdmin') === 'true'

  // 로그아웃 처리
  const handleLogout = async () => {
    try {
      await AuthService.logout()
      
      // 로그아웃 성공 알림
      addNotification({
        type: 'success',
        title: '로그아웃 완료',
        message: '로그아웃이 완료되었습니다.'
      })
      
      // 약간의 딜레이 후 리다이렉트 (알림 표시 시간)
      setTimeout(() => {
        window.location.href = '/'
      }, 1000)
    } catch (error) {
      console.error('Logout error:', error)
      addNotification({
        type: 'error',
        title: '로그아웃 실패',
        message: '로그아웃 중 오류가 발생했습니다.'
      })
    }
  }

  // 매체 찾기 관련 페이지인지 확인
  const isMediaPage =
    pathname?.startsWith('/media-search') ||
    pathname?.startsWith('/media-list') ||
    pathname?.startsWith('/media-detail')

  // 캠페인 관련 페이지인지 확인
  const isCampaignPage = pathname?.startsWith('/campaigns')

  // 관심 매체 페이지인지 확인
  const isBookmarkPage = pathname?.startsWith('/media-bookmark')

  // 루트 페이지 (캠페인 생성)인지 확인
  const isRootPage = pathname === '/'

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen)
  }

  return (
    <header className="sticky top-0 z-50 max-w-full bg-white">
      <div className="mx-auto w-full max-w-full">
        <div className="relative flex h-20 items-center justify-between px-2 sm:px-10 md:px-10 lg:px-20">
          {/* 로고 */}
          <Link href={isAdmin ? "/admin" : "/"} className="flex items-center">
            <span className="text-2xl font-bold text-neutral-800">adrover</span>
          </Link>

          {/* 중앙 네비게이션 - 데스크톱 */}
          <nav className="absolute top-1/2 left-1/2 hidden -translate-x-1/2 -translate-y-1/2 items-center gap-6 md:flex">
            <Link
              href="/"
              className={`text-base transition-colors ${
                isRootPage
                  ? 'font-bold text-neutral-800'
                  : 'font-normal text-neutral-500 hover:text-neutral-800'
              }`}
            >
              캠페인 생성
            </Link>
            <div className="h-[10px] w-px bg-neutral-200" />
            <Link
              href="/media-search"
              className={`text-base transition-colors ${
                isMediaPage
                  ? 'font-bold text-neutral-800'
                  : 'font-normal text-neutral-500 hover:text-neutral-800'
              }`}
            >
              매체 찾기
            </Link>
            {isAuthenticated && (
              <>
                <div className="h-[10px] w-px bg-neutral-200" />
                <Link
                  href="/campaigns"
                  className={`text-base transition-colors ${
                    isCampaignPage
                      ? 'font-bold text-neutral-800'
                      : 'font-normal text-neutral-500 hover:text-neutral-800'
                  }`}
                >
                  캠페인
                </Link>
                <div className="h-[10px] w-px bg-neutral-200" />
                <Link
                  href="/media-bookmark"
                  className={`text-base transition-colors ${
                    isBookmarkPage
                      ? 'font-bold text-neutral-800'
                      : 'font-normal text-neutral-500 hover:text-neutral-800'
                  }`}
                >
                  관심 매체
                </Link>
              </>
            )}
          </nav>

          {/* 우측 사용자 메뉴 - 데스크톱 */}
          <div className="hidden items-center md:flex">
            {isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className="relative h-[42px] w-[42px] rounded-full border border-neutral-100 p-0 hover:bg-neutral-50"
                  >
                    <Avatar className="h-full w-full">
                      <AvatarImage src="/image/placeholder.jpg" alt={userName} />
                      <AvatarFallback className="bg-neutral-50 text-neutral-500">
                        <User className="h-5 w-5" />
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-[160px] rounded-xl border-0 bg-white p-2 shadow-lg"
                >
                  <DropdownMenuItem
                    asChild
                    className="cursor-pointer rounded-lg px-3 py-2 text-sm font-normal text-neutral-800 hover:bg-gray-100"
                  >
                    <Link href="/profile" className="flex items-center gap-2">
                      <User className="h-4 w-4" />
                      프로필
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="text-error cursor-pointer rounded-lg px-3 py-2 text-sm font-normal hover:bg-gray-100"
                    onClick={handleLogout}
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    로그아웃
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button
                variant="ghost"
                className="text-base font-semibold text-neutral-500 hover:text-neutral-800"
                onClick={openLoginModal}
              >
                로그인/회원가입
              </Button>
            )}
          </div>

          {/* 모바일 메뉴 버튼 */}
          <button
            onClick={toggleMobileMenu}
            className="p-2 text-neutral-500 transition-colors hover:text-neutral-800 md:hidden"
            aria-label="메뉴 열기"
          >
            {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {/* 모바일 메뉴 */}
        {isMobileMenuOpen && (
          <div className="border-t border-neutral-200 px-6 py-4 md:hidden">
            <nav className="flex flex-col space-y-4">
              <Link
                href="/"
                className={`px-2 py-1 text-base transition-colors ${
                  isRootPage
                    ? 'font-bold text-neutral-800'
                    : 'font-normal text-neutral-500 hover:text-neutral-800'
                }`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                캠페인 생성
              </Link>
              <Link
                href="/media-search"
                className={`px-2 py-1 text-base transition-colors ${
                  isMediaPage
                    ? 'font-bold text-neutral-800'
                    : 'font-normal text-neutral-500 hover:text-neutral-800'
                }`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                매체 찾기
              </Link>
              {isAuthenticated && (
                <>
                  <Link
                    href="/campaigns"
                    className={`px-2 py-1 text-base transition-colors ${
                      isCampaignPage
                        ? 'font-bold text-neutral-800'
                        : 'font-normal text-neutral-500 hover:text-neutral-800'
                    }`}
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    캠페인
                  </Link>
                  <Link
                    href="/media-bookmark"
                    className={`px-2 py-1 text-base transition-colors ${
                      isBookmarkPage
                        ? 'font-bold text-neutral-800'
                        : 'font-normal text-neutral-500 hover:text-neutral-800'
                    }`}
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    관심 매체
                  </Link>
                </>
              )}

              <div className="space-y-3 border-t border-neutral-200 pt-4">
                {isAuthenticated ? (
                  <>
                    <div className="flex items-center gap-3 px-2">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src="/image/placeholder.jpg" alt={userName} />
                        <AvatarFallback className="bg-neutral-50 text-neutral-500">
                          <User className="h-4 w-4" />
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-sm text-neutral-800">{userName || '사용자'}님</span>
                    </div>
                    <Button
                      variant="ghost"
                      className="w-full justify-start text-neutral-800"
                      asChild
                    >
                      <Link href="/profile" onClick={() => setIsMobileMenuOpen(false)}>
                        <User className="mr-2 h-4 w-4" />
                        프로필
                      </Link>
                    </Button>
                    <Button
                      variant="ghost"
                      className="text-error hover:text-error w-full justify-start hover:bg-red-50"
                      onClick={() => {
                        setIsMobileMenuOpen(false)
                        handleLogout()
                      }}
                    >
                      <LogOut className="mr-2 h-4 w-4" />
                      로그아웃
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="ghost"
                    className="w-full text-base font-semibold text-neutral-500 hover:text-neutral-800"
                    onClick={() => {
                      setIsMobileMenuOpen(false)
                      openLoginModal()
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
    </header>
  )
}
