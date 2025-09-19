import { CampaignDetailContent } from './_components/campaign-detail-content'

interface PageProps {
  params: Promise<{
    id: string
  }>
}

export default async function CampaignDetailPage({ params }: PageProps) {
  const { id } = await params

  // Mock 데이터 가져오기 - Vercel 배포 환경 대응
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000')

  const response = await fetch(
    `${baseUrl}/api/campaigns/${id}`,
    { cache: 'no-store' }
  )

  if (!response.ok) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <p className="text-gray-600">캠페인을 찾을 수 없습니다.</p>
      </div>
    )
  }

  const data = await response.json()

  return (
    <div className="min-h-screen bg-white">
      <CampaignDetailContent campaign={data.data} />
    </div>
  )
}