'use client'

import React, { useState, useMemo } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Image,
  Megaphone,
  MessageSquare,
  Users,
  Menu,
  X,
  ChevronRight,
  LogOut,
  Home,
  FileText
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { NotificationProvider } from './_components/notification'
import { AuthService } from '@/services/auth.service'
import { useV1AdminsCampaignsNotificationsRetrieveQuery } from '@/generated/swagger/AdminsCampaign/AdminsCampaign.query'

interface AdminLayoutProps {
  children: React.ReactNode
}

function useMenuItems() {
  // 신규 문의 개수 조회
  const { data: notificationData, error } = useV1AdminsCampaignsNotificationsRetrieveQuery({
    options: {
      refetchInterval: 5 * 60 * 1000, // 5분마다 새로고침
      refetchIntervalInBackground: true,
      retry: 3, // 3번 재시도
      retryDelay: 1000, // 1초 딜레이
    },
  })

  // 에러가 있거나 데이터가 없으면 배지 숨김
  const notificationCount = !error && notificationData?.count ? notificationData.count : 0

  return useMemo(() => [
    {
      title: '매체 관리',
      icon: Image,
      href: '/admin/media',
      subItems: [
        { title: '매체 목록', href: '/admin/media' },
      ],
    },
    {
      title: '캠페인 관리',
      icon: Megaphone,
      href: '/admin/campaigns',
      subItems: [
        { title: '캠페인 목록', href: '/admin/campaigns/list' },
      ],
    },
    {
      title: '유저 관리',
      icon: Users,
      href: '/admin/users',
      badge: undefined as string | undefined,
    },
    {
      title: '약관 관리',
      icon: FileText,
      href: '/admin/terms',
      subItems: [
        { title: '약관 목록', href: '/admin/terms' },
        { title: '새 약관 작성', href: '/admin/terms/create' },
      ],
    },
    {
      title: '문의 관리',
      icon: MessageSquare,
      href: '/admin/inquiries',
      badge: notificationCount > 0 ? (notificationCount > 99 ? '99+' : notificationCount.toString()) : undefined,
    },
  ].map(item => ({...item, badge: item.badge})), [notificationCount])
}

// 브레드크럼 경로 생성 컴포넌트
function BreadcrumbPath({ pathname }: { pathname: string }) {
  const segments = pathname.split('/').filter(Boolean)

  // admin 세그먼트 제거
  const pathSegments = segments.slice(1)

  if (pathSegments.length === 0) {
    return <span className="text-gray-700 font-medium">매체 관리</span>
  }

  // 세그먼트를 한글로 변환
  const getSegmentName = (segment: string): string => {
    const segmentMap: Record<string, string> = {
      media: '매체 관리',
      campaigns: '캠페인 관리',
      inquiries: '문의 관리',
      terms: '약관 관리',
      list: '목록',
      create: '등록',
      edit: '수정',
      view: '상세',
      pending: '승인 대기',
    }
    return segmentMap[segment] || segment
  }

  return (
    <>
      {pathSegments.map((segment, index) => (
        <React.Fragment key={segment}>
          {index > 0 && <ChevronRight className="w-4 h-4 text-gray-400" />}
          <span className={cn(
            index === pathSegments.length - 1 ? "text-gray-700 font-medium" : "text-gray-500"
          )}>
            {getSegmentName(segment)}
          </span>
        </React.Fragment>
      ))}
    </>
  )
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [expandedItems, setExpandedItems] = useState<string[]>([])
  const pathname = usePathname()
  const menuItems = useMenuItems()

  const toggleExpanded = (href: string) => {
    setExpandedItems(prev =>
      prev.includes(href)
        ? prev.filter(item => item !== href)
        : [...prev, href]
    )
  }

  const isActive = (href: string) => {
    return pathname === href || pathname.startsWith(href + '/')
  }

  return (
    <NotificationProvider>
      <div className="min-h-screen">
        {/* Header */}
        <header className="fixed top-0 left-0 right-0 z-50 bg-white border-b border-gray-200">
        <div className="flex items-center justify-between h-16 px-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <Link href="/admin/media" className="flex items-center gap-2">
              <span className="text-xl font-bold text-purple-600">Adrover</span>
              <span className="text-sm text-gray-500">Admin</span>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            {/* User Menu */}
            <div className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 cursor-pointer">
              <div className="text-right">
                <p className="text-sm font-medium">관리자</p>
                <p className="text-xs text-gray-500">admin@adrover.com</p>
              </div>
              <div className="w-8 h-8 bg-purple-600 rounded-full flex items-center justify-center">
                <span className="text-white text-sm font-medium">A</span>
              </div>
            </div>

            {/* Logout */}
            <button
              onClick={() => {
                if (confirm('로그아웃 하시겠습니까?')) {
                  AuthService.logout()
                  window.location.href = '/'
                }
              }}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors group"
              title="로그아웃"
            >
              <LogOut className="w-5 h-5 text-gray-600 group-hover:text-gray-800" />
            </button>
          </div>
        </div>
      </header>

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed left-0 top-16 bottom-0 z-40 w-64 bg-white border-r border-gray-200 transition-transform duration-300",
          !sidebarOpen && "-translate-x-full"
        )}
      >
        <nav className="p-4 space-y-1">
          {menuItems.map((item) => (
            <div key={item.href}>
              <div
                className={cn(
                  "flex items-center justify-between p-3 rounded-lg transition-colors cursor-pointer",
                  isActive(item.href)
                    ? "bg-purple-50 text-purple-600"
                    : "hover:bg-gray-50 text-gray-700"
                )}
                onClick={() => {
                  if (item.subItems) {
                    toggleExpanded(item.href)
                  }
                }}
              >
                <Link
                  href={item.subItems ? '#' : item.href}
                  className="flex items-center gap-3 flex-1"
                  onClick={(e) => {
                    if (item.subItems) {
                      e.preventDefault()
                    }
                  }}
                >
                  <item.icon className="w-5 h-5" />
                  <span className="font-medium">{item.title}</span>
                  {item.badge && (
                    <span className="ml-auto bg-purple-500 text-white text-xs px-2 py-1 rounded-full min-w-[20px] text-center">
                      {item.badge}
                    </span>
                  )}
                </Link>
                {item.subItems && (
                  <ChevronRight
                    className={cn(
                      "w-4 h-4 transition-transform",
                      expandedItems.includes(item.href) && "rotate-90"
                    )}
                  />
                )}
              </div>

              {/* Sub Items */}
              {item.subItems && expandedItems.includes(item.href) && (
                <div className="ml-10 mt-1 space-y-1">
                  {item.subItems.map((subItem) => (
                    <Link
                      key={subItem.href}
                      href={subItem.href}
                      className={cn(
                        "block p-2 rounded-lg transition-colors text-sm",
                        isActive(subItem.href)
                          ? "bg-purple-50 text-purple-600"
                          : "hover:bg-gray-50 text-gray-600"
                      )}
                    >
                      {subItem.title}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <main
        className={cn(
          "transition-all duration-300",
          sidebarOpen ? "ml-50" : "ml-0"
        )}
      >
        {/* Breadcrumb */}
        <div className="bg-white border-b border-gray-200 px-6 py-3">
          <nav className="flex items-center gap-2 text-sm">
            <Link href="/admin/media" className="text-gray-500 hover:text-gray-700">
              <Home className="w-4 h-4" />
            </Link>
            <ChevronRight className="w-4 h-4 text-gray-400" />
            <BreadcrumbPath pathname={pathname} />
          </nav>
        </div>

        <div className="p-6">
          {children}
        </div>
      </main>
    </div>
    </NotificationProvider>
  )
}