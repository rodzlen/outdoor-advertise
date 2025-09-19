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
  // CampaignListContent는 'active'를 사용하지만, DB는 'in_progress'를 사용
  const dbStatus = params.status === 'active' ? 'in_progress' : (params.status || 'planning')
  const result = await campaignRepository.list({ status: dbStatus as 'planning' | 'inquiring' | 'in_progress' | 'completed' })

  // DB의 status를 컴포넌트에 맞게 변환
  const campaigns = result.data.map(campaign => ({
    ...campaign,
    status: campaign.status === 'in_progress' ? 'active' as const : campaign.status
  }))

  return (
    <div className="min-h-screen bg-white">
      <CampaignListContent initialCampaigns={campaigns} initialStatus={params.status || 'planning'} />
    </div>
  )
}