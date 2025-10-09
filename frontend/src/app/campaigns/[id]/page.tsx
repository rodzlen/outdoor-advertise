import { CampaignDetailContent } from './_components/campaign-detail-content'
import { MOCK_CAMPAIGNS, MOCK_MEDIA_LIST } from '@/fixtures'
import { getCampaignWithMedia } from '@/lib/utils/mock-helpers'

interface PageProps {
  params: Promise<{
    id: string
  }>
}

export default async function CampaignDetailPage({ params }: PageProps) {
  const { id } = await params

  // Use mock data
  const campaignWithMedia = getCampaignWithMedia(MOCK_CAMPAIGNS, MOCK_MEDIA_LIST, id)

  if (!campaignWithMedia) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <p className="text-gray-600">캠페인을 찾을 수 없습니다.</p>
      </div>
    )
  }

  // medias 배열에서 null 값 필터링 및 불필요한 필드 제거
  const filteredCampaign = {
    ...campaignWithMedia,
    medias: campaignWithMedia.medias
      ?.filter((media): media is NonNullable<typeof media> => media !== null)
      .map((media) => {
        if ('addedAt' in media) {
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const { addedAt, ...rest } = media
          return rest
        }
        return media
      }) ?? []
  }

  return (
    <div className="min-h-screen bg-white">
      <CampaignDetailContent campaign={filteredCampaign} />
    </div>
  )
}