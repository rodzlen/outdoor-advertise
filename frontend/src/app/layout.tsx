import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import '@/styles/globals.css'
import ConditionalHeader from '@/components/@layout/ConditionalHeader'
import Footer from '@/components/@layout/Footer'
import { AuthModalProvider } from '@/components/ui/modal-v2/variants/auth/auth-modal-provider'
import { MSWProvider } from '@/components/providers/msw-provider'
import { QueryProvider } from '@/providers/query-provider'
import { NotificationProvider } from '@/app/(admin)/admin/_components/notification'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
})

export const metadata: Metadata = {
  title: 'Adrover - AI 기반 옥외광고 캠페인 플랫폼',
  description: 'AI 기술을 활용하여 광고주에게 최적화된 옥외광고 캠페인을 추천하고, 효과적인 광고 집행을 지원하는 플랫폼',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ko" className={inter.variable}>
      <body className={`${inter.className} font-sans`}>
        <MSWProvider>
          <QueryProvider>
            <NotificationProvider>
              <ConditionalHeader />
              <main className="min-h-screen px-5 sm:px-20 mb-28">{children}</main>
              <Footer />
              <AuthModalProvider />
            </NotificationProvider>
          </QueryProvider>
        </MSWProvider>
      </body>
    </html>
  )
}