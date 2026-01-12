import type { Metadata } from 'next'
import Script from 'next/script'
import '@/styles/globals.css'
import ConditionalHeader from '@/components/@layout/ConditionalHeader'
import Footer from '@/components/@layout/Footer'
import { AuthModalProvider } from '@/components/ui/modal-v2/variants/auth/auth-modal-provider'
import { MSWProvider } from '@/components/providers/msw-provider'
import { QueryProvider } from '@/providers/query-provider'
import { NotificationProvider } from '@/app/(admin)/admin/_components/notification'
import { DevToolsBlocker } from '@/components/DevToolsBlocker'

export const metadata: Metadata = {
  title: 'AI 기반 옥외광고 캠페인 플랫폼 | 애드로버AI',
  description:
    '애드로버AI는 전국 전광판 광고·버스정류장 광고·지하철 광고·엘리베이터 광고 등 옥외광고 매체의 위치와 가격을 편리하게 확인하고 비교하세요. AI 기술로 최적의 광고 매체를 추천받고, 효과적인 캠페인을 시작하세요.',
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
      <head>
        <Script
          id="gtm-script"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-547WXRQJ');`,
          }}
        />
      </head>
      <body className="flex min-h-screen flex-col font-sans">
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-547WXRQJ"
            height="0"
            width="0"
            style={{ display: 'none', visibility: 'hidden' }}
          />
        </noscript>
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
