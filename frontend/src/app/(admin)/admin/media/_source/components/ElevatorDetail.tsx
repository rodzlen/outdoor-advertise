import { MediaBanner } from './MediaBanner'
import { MediaSpecGrid } from './MediaSpecGrid'
import { MediaOptions } from './MediaOptions'

interface ElevatorDetailProps {
  media: any
}

export function ElevatorDetail({ media }: ElevatorDetailProps) {
  const specs = [
    {
      label: '세대 수',
      value: media.households ? `${media.households}세대` : '',
      show: !!media.households,
    },
    {
      label: '준공년도',
      value: media.occupancy_year ? `${media.occupancy_year}년` : '',
      show: !!media.occupancy_year,
    },
    {
      label: '내부 모니터',
      value: media.ev_internal_monitor ? `${media.ev_internal_monitor}개` : '',
      show: !!media.ev_internal_monitor,
    },
    {
      label: '대기실 모니터',
      value: media.waiting_area_monitor !== undefined ? `${media.waiting_area_monitor}개` : '',
      show: media.waiting_area_monitor !== undefined,
    },
    {
      label: '총 구좌 수',
      value: media.total_structure ? `${media.total_structure}개` : '',
      show: !!media.total_structure,
    },
    {
      label: '단가',
      value: media.unit_price ? `${media.unit_price.toLocaleString()}원` : '',
      show: !!media.unit_price,
    },
  ]

  return (
    <div>
      <h3 className="mb-3 border-b border-gray-200 pb-1 text-lg font-bold text-gray-800">
        🏢 엘리베이터 상세 정보
      </h3>
      <div className="space-y-3 text-gray-600">
        <MediaBanner
          icon="🏢"
          title={`${media.building_type} 엘리베이터`}
          description={media.complex_name}
        />

        {media.brand && (
          <div className="space-y-2">
            <p className="font-medium">브랜드:</p>
            <p className="rounded bg-gray-50 p-2 text-sm font-medium text-gray-800">
              {media.brand}
            </p>
          </div>
        )}

        <MediaSpecGrid specs={specs} />

        {media.spec && media.resolution_width && media.resolution_height && (
          <div className="space-y-2">
            <p className="font-medium">화면 사양:</p>
            <div className="space-y-1 rounded bg-gray-50 p-3 text-sm">
              <p>화면 크기: {media.spec}인치</p>
              <p>
                해상도: {media.resolution_width} × {media.resolution_height}
              </p>
            </div>
          </div>
        )}

        {media.addresses && media.addresses.length > 0 && (
          <div className="space-y-2">
            <p className="font-medium">주소:</p>
            <div className="space-y-1">
              {media.addresses.map((address: string, idx: number) => (
                <p key={idx} className="rounded bg-gray-50 p-2 text-sm">
                  {address}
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
