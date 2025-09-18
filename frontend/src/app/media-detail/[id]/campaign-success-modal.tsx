'use client'

interface CampaignSuccessModalProps {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  isNewCampaign?: boolean  // 새 캠페인인지 기존 캠페인인지 구분
}

export function CampaignSuccessModal({
  open,
  onClose,
  onConfirm,
  isNewCampaign = false
}: CampaignSuccessModalProps) {
  if (!open) return null

  return (
    <div className="fixed inset-0 bg-[#111111]/60 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-[24px] w-full max-w-[420px] overflow-hidden">
        {/* 헤더 */}
        <div className="h-16 bg-white flex items-center justify-center relative">
          <h2 className="text-xl text-[#111111]">
            {isNewCampaign ? '캠페인 생성 완료' : '매체 추가 완료'}
          </h2>
        </div>

        {/* 컨텐츠 */}
        <div className="bg-white px-10 py-6">
          <div className="text-center">
            <p className="text-[16px] font-semibold text-[#222222] leading-[24px]">
              {isNewCampaign
                ? '새 캠페인이 생성되었습니다.'
                : '캠페인에 매체가 추가되었습니다.'}
              <br />
              바로 확인하시겠습니까?
            </p>
          </div>
        </div>

        {/* 푸터 버튼 */}
        <div className="bg-white px-6 pb-6 flex gap-4 justify-center">
          <button
            onClick={onClose}
            className="w-[120px] h-12 bg-[#F7F7FB] text-[#555555] text-[16px] font-medium rounded-full hover:bg-gray-200 transition-colors"
          >
            닫기
          </button>
          <button
            onClick={onConfirm}
            className="w-[120px] h-12 bg-[#111111] text-white text-[16px] font-medium rounded-full hover:bg-black transition-colors"
          >
            바로가기
          </button>
        </div>
      </div>
    </div>
  )
}