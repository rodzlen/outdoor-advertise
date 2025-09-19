import { CampaignListContent } from './_components/campaign-list-content'
import { campaignRepository } from '@/lib/server/repositories/campaign'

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

  // Repository를 직접 사용 (API 호출 대신)
  const result = await campaignRepository.list({ status: params.status || 'planning' })

  const campaigns = result.data

  return (
    <div className="min-h-screen bg-white">
      <CampaignListContent initialCampaigns={campaigns} initialStatus={params.status || 'planning'} />
    </div>
  )
}