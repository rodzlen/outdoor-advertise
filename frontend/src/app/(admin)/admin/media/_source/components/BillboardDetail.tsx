import { MediaBanner } from './MediaBanner'
import { MediaSpecGrid } from './MediaSpecGrid'
import { MediaOptions } from './MediaOptions'

interface BillboardDetailProps {
  media: any
}

export function BillboardDetail({ media }: BillboardDetailProps) {
  const specs = [
    { label: '타입', value: media.type, show: !!media.type },
    { label: '화면 크기', value: media.width && media.height ? `${media.width}m × ${media.height}m` : '', show: !!(media.width && media.height) },
    { label: '해상도', value: media.pixel_weight && media.pixel_height ? `${media.pixel_weight} × ${media.pixel_height}` : '', show: !!(media.pixel_weight && media.pixel_height) },
    { label: '기기 수', value: media.device_amount ? `${media.device_amount}개` : '', show: !!media.device_amount },
    { label: '면 수', value: media.surface_amount ? `${media.surface_amount}개` : '', show: !!media.surface_amount },
  ]

  return (
    <div>
      <h3 className="mb-3 border-b border-gray-200 pb-1 text-lg font-bold text-gray-800">
        📺 전광판 상세 정보
      </h3>
      <div className="space-y-3 text-gray-600">
        <MediaBanner
          icon="📺"
          title="디지털 전광판"
          description={media.description || '고해상도 디지털 광고 매체입니다'}
        />

        <MediaSpecGrid specs={specs} />

        {media.coordinates && media.coordinates.length > 0 && (
          <div className="space-y-2">
            <p className="font-medium">위치 좌표:</p>
            <div className="space-y-1">
              {media.coordinates.map((coordinate: any, idx: number) => (
                <div key={idx} className="rounded bg-gray-50 p-2 text-sm space-y-1">
                  <p className="font-medium">{coordinate.address}</p>
                  <p className="text-xs text-gray-500">
                    위도: {coordinate.lat}, 경도: {coordinate.lon}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        <MediaOptions options={media.media_options || []} />
      </div>
    </div>
  )
}