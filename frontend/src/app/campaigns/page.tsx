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

  // API에서 데이터 가져오기
  const status = params.status || 'planning'
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_URL || 'http://localhost:3000'}/api/campaigns?status=${status}`,
    { cache: 'no-store' }
  )
  const data = await response.json()

  return (
    <div className="min-h-screen bg-white">
      <CampaignListContent initialCampaigns={data.data} initialStatus={status} />
    </div>
  )
}