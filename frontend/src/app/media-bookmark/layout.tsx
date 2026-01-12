import type { Metadata } from 'next'

const DEFAULT_DESCRIPTION =
  '애드로버AI는 전국 전광판 광고·버스정류장 광고·지하철 광고·엘리베이터 광고 등 옥외광고 매체의 위치와 가격을 편리하게 확인하고 비교하세요. AI 기술로 최적의 광고 매체를 추천받고, 효과적인 캠페인을 시작하세요.'

export const metadata: Metadata = {
  title: '관심 매체 | 애드로버AI',
  description: DEFAULT_DESCRIPTION,
  robots: {
    index: false,
    follow: false,
  },
  openGraph: {
    title: '관심 매체 | 애드로버AI',
    description: DEFAULT_DESCRIPTION,
    type: 'website',
  },
}

export default function MediaBookmarkLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
