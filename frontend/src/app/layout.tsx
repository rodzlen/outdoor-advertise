import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import '@/styles/globals.css'
import ConditionalHeader from '@/components/layouts/ConditionalHeader'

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
        <ConditionalHeader />
        <main className="min-h-screen max-[425px]:px-4  px-20">{children}</main>
      </body>
    </html>
  )
}