import { MediaBanner } from './MediaBanner'
import { MediaOptions } from './MediaOptions'

interface ElevatorPackageDetailProps {
  media: any
}

export function ElevatorPackageDetail({ media }: ElevatorPackageDetailProps) {
  return (
    <div>
      <h3 className="mb-3 border-b border-gray-200 pb-1 text-lg font-bold text-gray-800">
        🏢 엘리베이터 패키지 상세 정보
      </h3>
      <div className="space-y-3 text-gray-600">
        <MediaBanner
          icon="🏢"
          title="엘리베이터 패키지"
          description={media.description || '여러 엘리베이터를 묶은 통합 광고 상품입니다'}
        />

        {media.brand && (
          <div className="space-y-2">
            <p className="font-medium">브랜드:</p>
            <p className="rounded bg-gray-50 p-2 text-sm font-medium text-gray-800">
              {media.brand}
            </p>
          </div>
        )}

        {media.region_description && (
          <div className="space-y-2">
            <p className="font-medium">적용 지역:</p>
            <p className="rounded bg-gray-50 p-2 text-sm">
              {media.region_description}
            </p>
          </div>
        )}

        {media.spec && media.resolution_width && media.resolution_height && (
          <div className="space-y-2">
            <p className="font-medium">패키지 스펙:</p>
            <div className="space-y-1 rounded bg-gray-50 p-3 text-sm">
              <p>화면 크기: {media.spec}인치</p>
              <p>
                해상도: {media.resolution_width} × {media.resolution_height}
              </p>
            </div>
          </div>
        )}

        {media.package_items && media.package_items.length > 0 && (
          <div className="space-y-2">
            <p className="font-medium">
              포함 매체 ({media.package_items.length}개):
            </p>
            <div className="max-h-40 space-y-1 overflow-y-auto">
              {media.package_items
                .slice(0, 10)
                .map((item: any, idx: number) => (
                  <div
                    key={idx}
                    className="flex justify-between rounded bg-gray-50 p-2 text-sm"
                  >
                    <span>{item.name}</span>
                    <span className="text-gray-500">
                      {item.location ? `${item.location.district} ${item.location.town}` : ''}
                    </span>
                  </div>
                ))}
              {media.package_items.length > 10 && (
                <p className="p-2 text-sm text-gray-500">
                  외 {media.package_items.length - 10}개 매체
                </p>
              )}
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