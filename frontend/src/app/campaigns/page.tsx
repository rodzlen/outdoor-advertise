import { CampaignListContent } from './_components/campaign-list-content'
import { MOCK_CAMPAIGNS } from '@/fixtures'
import { filterCampaigns } from '@/lib/utils/mock-helpers'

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

  // Use mock data with filtering
  const campaigns = filterCampaigns(MOCK_CAMPAIGNS, {
    status: params.status || 'planning'
  })

  return (
    <div className="min-h-screen bg-white">
      <CampaignListContent initialCampaigns={campaigns} initialStatus={params.status || 'planning'} />
    </div>
  )
}