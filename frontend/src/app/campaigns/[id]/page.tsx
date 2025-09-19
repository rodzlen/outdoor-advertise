import { CampaignDetailContent } from './_components/campaign-detail-content'
import { campaignRepository } from '@/lib/server/repositories/campaign'

interface PageProps {
  params: Promise<{
    id: string
  }>
}


export default async function CampaignDetailPage({ params }: PageProps) {
  const { id } = await params

  try {
    // Repository를 직접 사용 (API 호출 대신)
    const result = await campaignRepository.get(id)
    const campaign = result.data

    // medias 배열에서 null 값 필터링 및 불필요한 필드 제거
    const filteredCampaign = {
      ...campaign,
      medias: campaign.medias
        ?.filter((media): media is NonNullable<typeof media> => media !== null)
        .map((media) => {
          const { addedAt, ...rest } = media as any
          return rest
        }) ?? []
    }

    return (
      <div className="min-h-screen bg-white">
        <CampaignDetailContent campaign={filteredCampaign} />
      </div>
    )
  } catch (error) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <p className="text-gray-600">캠페인을 찾을 수 없습니다.</p>
      </div>
    )
  }
}