import type { Metadata } from 'next'
import { CampaignDetailPageClient } from './_components/campaign-detail-page-client'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
const DEFAULT_DESCRIPTION =
  '애드로버AI는 전국 전광판 광고·버스정류장 광고·지하철 광고·엘리베이터 광고 등 옥외광고 매체의 위치와 가격을 편리하게 확인하고 비교하세요. AI 기술로 최적의 광고 매체를 추천받고, 효과적인 캠페인을 시작하세요.'

interface PageProps {
  params: Promise<{
    id: string
  }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params

  try {
    const res = await fetch(`${API_URL}/api/v1/campaigns/${id}/`, {
      next: { revalidate: 60 },
    })

    if (res.ok) {
      const data = await res.json()
      const title = `${data.title} · 캠페인 목록 | 애드로버AI`

      return {
        title,
        description: DEFAULT_DESCRIPTION,
        robots: {
          index: false,
          follow: false,
        },
        openGraph: {
          title,
          description: DEFAULT_DESCRIPTION,
          type: 'website',
        },
      }
    }
  } catch {
    // 에러 시 기본값 반환
  }

  return {
    title: '캠페인 상세 | 애드로버AI',
    description: DEFAULT_DESCRIPTION,
    robots: {
      index: false,
      follow: false,
    },
  }
}

export default function CampaignDetailPage({ params }: PageProps) {
  return <CampaignDetailPageClient params={params} />
}
