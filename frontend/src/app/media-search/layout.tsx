import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: '옥외광고 매체 검색 – 전광판 광고·버스정류장 광고·지하철 광고·엘리베이터 광고 목록 | 애드로버AI',
  description:
    '전국 전광판 광고·버스정류장 광고·지하철 광고·엘리베이터 광고 등 다양한 옥외광고 매체의 위치와 가격을 편리하게 확인하고 비교하세요.',
  alternates: {
    canonical: 'https://adrover.ai/media-search',
  },
  openGraph: {
    type: 'website',
    title: '옥외광고 매체 검색 – 전광판 광고·버스정류장 광고·지하철 광고·엘리베이터 광고 목록 | 애드로버AI',
    description:
      '전국 전광판 광고·버스정류장 광고·지하철 광고·엘리베이터 광고 등 다양한 옥외광고 매체의 위치와 가격을 편리하게 확인하고 비교하세요.',
    url: 'https://adrover.ai/media-search',
  },
}

export default function MediaSearchLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}