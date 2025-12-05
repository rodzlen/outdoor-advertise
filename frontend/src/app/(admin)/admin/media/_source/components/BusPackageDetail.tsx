import { MediaBanner } from './MediaBanner'
import { MediaSpecGrid } from './MediaSpecGrid'
import { MediaOptions } from './MediaOptions'

interface BusPackageDetailProps {
  media: any
}

export function BusPackageDetail({ media }: BusPackageDetailProps) {
  const specs = [
    { label: '타입', value: media.type, show: !!media.type },
    { label: '기기 수', value: media.device ? `${media.device}개` : '', show: !!media.device },
    { label: '면 수', value: media.surface ? `${media.surface}개` : '', show: !!media.surface },
    {
      label: '총 구좌 수',
      value: media.total_structure_count ? `${media.total_structure_count}개` : '',
      show: !!media.total_structure_count,
    },
  ]

  return (
    <div>
      <h3 className="mb-3 border-b border-gray-200 pb-1 text-lg font-bold text-gray-800">
        🚌 버스 패키지 상세 정보
      </h3>
      <div className="space-y-3 text-gray-600">
        <MediaBanner
          icon="🚌"
          title={media.type || '버스 패키지'}
          description={media.description || '여러 정류장을 묶은 통합 광고 상품입니다'}
        />

        <MediaSpecGrid specs={specs} />

        {media.spec && (
          <div className="space-y-2">
            <p className="font-medium">패키지 스펙:</p>
            <div className="rounded bg-gray-50 p-3 text-sm">
              <p className="whitespace-pre-line">{media.spec}</p>
            </div>
          </div>
        )}

        {media.resolution && (
          <div className="space-y-2">
            <p className="font-medium">해상도:</p>
            <div className="rounded bg-gray-50 p-3 text-sm">
              <p className="whitespace-pre-line">{media.resolution}</p>
            </div>
          </div>
        )}

        {media.location_addresses && media.location_addresses.length > 0 && (
          <div className="space-y-2">
            <p className="font-medium">패키지 위치:</p>
            <div className="space-y-1">
              {media.location_addresses.map((locationAddr: any, idx: number) => (
                <p key={idx} className="rounded bg-gray-50 p-2 text-sm">
                  {locationAddr.address}
                </p>
              ))}
            </div>
          </div>
        )}

        <MediaOptions options={media.media_options || []} />
      </div>
    </div>
  )
}
