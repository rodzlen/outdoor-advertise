import { X } from 'lucide-react'

interface DetailModalProps {
  isOpen: boolean
  onClose: () => void
}

export function DetailModal({ isOpen, onClose }: DetailModalProps) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl sm:rounded-[24px] w-full max-w-[760px] max-h-[80vh] overflow-hidden">
        <div className="h-16 bg-white flex items-center justify-center relative border-b border-gray-200">
          <h2 className="text-xl text-neutral-800">광고 상세 정보</h2>
          <button onClick={onClose} className="absolute right-6 top-5" aria-label="닫기">
            <X className="w-6 h-6" />
          </button>
        </div>
        <div className="p-4 sm:p-6 lg:p-8 overflow-y-auto max-h-[calc(80vh-64px)]">
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-neutral-700 mb-3">매체 사양</h3>
              <p className="text-sm text-neutral-500 leading-relaxed">
                화면 크기: 100m² (가로 20m × 세로 5m)
                <br />
                해상도: 4K UHD (3840 × 2160)
                <br />
                위치: 삼성역 2번 출구 정면
                <br />
                가시거리: 500m
              </p>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-neutral-700 mb-3">운영 정보</h3>
              <p className="text-sm text-neutral-500 leading-relaxed">
                운영 시간: 06:00 - 24:00 (18시간)
                <br />
                송출 횟수: 시간당 4-6회
                <br />
                일일 노출: 약 72-108회
                <br />
                유지보수: 매월 첫째 주 월요일
              </p>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-neutral-700 mb-3">가격 정책</h3>
              <p className="text-sm text-neutral-500 leading-relaxed">
                기본 요금: 월 1억 8천만원 (30초 기준)
                <br />
                장기 계약 할인: 6개월 이상 10%, 12개월 이상 15%
                <br />
                성수기 할증: 12월 20%, 7-8월 10%
                <br />
                취소 수수료: 계약금의 30%
              </p>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-neutral-700 mb-3">기술 사양</h3>
              <p className="text-sm text-neutral-500 leading-relaxed">
                파일 포맷: MP4, AVI, MOV
                <br />
                최대 파일 크기: 2GB
                <br />
                권장 비트레이트: 40Mbps
                <br />
                오디오: 지원 안 함
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
