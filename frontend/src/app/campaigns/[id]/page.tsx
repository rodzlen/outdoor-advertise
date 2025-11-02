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

  // medias 배열 변환: Media 타입 → CampaignWithMedias의 medias 타입으로
  const filteredCampaign = {
    ...campaignWithMedia,
    medias: campaignWithMedia.medias
      ?.filter((media): media is NonNullable<typeof media> => media !== null)
      .map((media) => ({
        id: media.id,
        name: media.name,
        type: media.category, // category → type
        imageUrl: media.imageUrl,
        exposureInfo: media.exposureInfo || '',
        monthlyPrice: `${media.price.toLocaleString()}원`, // number → string
        quantity: 1, // 기본값
        lat: media.location.lat,
        lng: media.location.lng,
      })) ?? []
  }

  return (
    <div className="min-h-screen bg-white">
      <CampaignDetailContent campaign={filteredCampaign} />
    </div>
  )
}