import { CampaignListContent } from './_components/campaign-list-content'

interface SearchParams {
  status?: 'planning' | 'inquiring' | 'active' | 'completed'
}

export default async function CampaignsPage({
  searchParams
}: {
  searchParams: Promise<SearchParams>
}) {
  // Next.js 15에서는 searchParams가 Promise
  const params = await searchParams

  // API에서 데이터 가져오기 - Vercel 배포 환경 대응
  const status = params.status || 'planning'
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000')

  const response = await fetch(
    `${baseUrl}/api/campaigns?status=${status}`,
    { cache: 'no-store' }
  )
  const data = await response.json()

  return (
    <div className="min-h-screen bg-white">
      <CampaignListContent initialCampaigns={data.data} initialStatus={status} />
    </div>
  )
}