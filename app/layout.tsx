import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "안녕옥외광고 - AI 기반 맞춤 옥외광고 캠페인",
  description: "간단한 정보 입력으로 내 비즈니스에 맞는 옥외광고 플랜을 받아보세요",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ko">
      <body className={inter.className}>{children}</body>
    </html>
  )
}
