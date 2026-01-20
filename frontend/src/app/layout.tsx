import type { Metadata } from 'next'
import { GoogleTagManager } from '@next/third-parties/google'
import '@/styles/globals.css'
import ConditionalHeader from '@/components/@layout/ConditionalHeader'
import Footer from '@/components/@layout/Footer'
import { AuthModalProvider } from '@/components/ui/modal-v2/variants/auth/auth-modal-provider'
import { MSWProvider } from '@/components/providers/msw-provider'
import { QueryProvider } from '@/providers/query-provider'
import { NotificationProvider } from '@/app/(admin)/admin/_components/notification'
import { DevToolsBlocker } from '@/components/DevToolsBlocker'

export const metadata: Metadata = {
  metadataBase: new URL('https://adrover.ai'),
  title: 'AI 기반 옥외광고 캠페인 플랫폼 | 애드로버AI',
  description:
    '애드로버AI는 전국 전광판 광고·버스정류장 광고·지하철 광고·엘리베이터 광고 등 옥외광고 매체의 위치와 가격을 편리하게 확인하고 비교하세요. AI 기술로 최적의 광고 매체를 추천받고, 효과적인 캠페인을 시작하세요.',
  icons: {
    icon: '/favicon.ico',
  },
  alternates: {
    canonical: 'https://adrover.ai/',
  },
  openGraph: {
    images: ['image/og-image.png'],
    siteName: 'Adrover',
    locale: 'ko_KR',
    type: 'website',
  },
  other: {
    'naver-site-verification': '7c99f656e99d4b23351874790176a4cabb3fd6f8',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <GoogleTagManager gtmId="GTM-547WXRQJ" />
      <body className="flex min-h-screen flex-col font-sans">
        <DevToolsBlocker />
        <MSWProvider>
          <QueryProvider>
            <NotificationProvider>
              <ConditionalHeader />
              <main className="flex-1 px-5 sm:px-20">{children}</main>
              <Footer />
              <AuthModalProvider />
            </NotificationProvider>
          </QueryProvider>
        </MSWProvider>
      </body>
    </html>
  )
}
