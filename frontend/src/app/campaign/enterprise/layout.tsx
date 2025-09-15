import { ReactNode } from 'react'

export default function EnterpriseCampaignLayout({
  children,
}: {
  children: ReactNode
}) {
  return (
    <div className="min-h-screen">
      <div className="mx-auto max-w-4xl">
        {children}
      </div>
    </div>
  )
}

export const metadata = {
  title: '기업 캠페인 생성 - Adrover',
  description: '기업 광고주를 위한 캠페인 생성 위자드',
}