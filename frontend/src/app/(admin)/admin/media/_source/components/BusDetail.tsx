import { MediaBanner } from './MediaBanner'
import { MediaSpecGrid } from './MediaSpecGrid'
import { MediaOptions } from './MediaOptions'

interface BusDetailProps {
  media: any
}

export function BusDetail({ media }: BusDetailProps) {
  const specs = [
    { label: '타입', value: media.type, show: !!media.type },
    { label: '스펙', value: media.spec, show: !!media.spec },
    { label: '해상도', value: media.resolution, show: !!media.resolution },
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
        🚌 버스 상세 정보
      </h3>
      <div className="space-y-3 text-gray-600">
        <MediaBanner
          icon="🚌"
          title={media.type || '버스 광고'}
          description={media.description || '버스 정류장 디지털 광고 매체입니다'}
        />

        <MediaSpecGrid specs={specs} />

        {media.bus_stop_items && media.bus_stop_items.length > 0 && (
          <div className="space-y-2">
            <p className="font-medium">정류장 정보:</p>
            <div className="space-y-2">
              {media.bus_stop_items.map((stop: any, idx: number) => (
                <div key={idx} className="rounded-lg bg-gray-50 p-3">
                  <p className="font-medium">{stop.bus_stop_name}</p>
                  <p className="text-sm">정류장 코드: {stop.bus_stop_code}</p>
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
