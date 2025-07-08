"use client"

import { Slider } from "@/components/ui/slider"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Calendar, Clock, Info } from "lucide-react"

interface CampaignDurationSelectorProps {
  duration: number
  startDate: string
  endDate: string
  onDurationChange: (duration: number) => void
  onStartDateChange: (date: string) => void
  onEndDateChange: (date: string) => void
}

export function CampaignDurationSelector({
  duration,
  startDate,
  endDate,
  onDurationChange,
  onStartDateChange,
  onEndDateChange,
}: CampaignDurationSelectorProps) {
  const getDiscountInfo = (months: number) => {
    if (months >= 12) return "12개월 이상 시 20% 할인"
    if (months >= 6) return "6개월 이상 시 10% 할인"
    if (months >= 3) return "3개월 이상 시 5% 할인"
    return "단기 캠페인"
  }

  return (
    <div className="space-y-12">
      {/* Duration Slider */}
      <div className="text-center space-y-8">
        <div>
          <div className="text-6xl font-bold text-[#4f378a] mb-4">{duration}개월</div>
          <p className="text-[#625b71] text-lg">캠페인 진행 기간</p>
          <div className="inline-flex items-center gap-2 mt-2 px-3 py-1 bg-[#eaddff] rounded-full">
            <Info className="w-4 h-4 text-[#4f378a]" />
            <span className="text-sm text-[#4f378a] font-medium">{getDiscountInfo(duration)}</span>
          </div>
        </div>

        <div className="max-w-md mx-auto">
          <Slider
            value={[duration]}
            onValueChange={(value) => onDurationChange(value[0])}
            max={24}
            min={1}
            step={1}
            className="w-full"
          />
          <div className="flex justify-between text-sm text-[#625b71] mt-2">
            <span>1개월</span>
            <span>24개월</span>
          </div>
        </div>
      </div>

      {/* Date Selection */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="space-y-3">
          <Label htmlFor="startDate" className="text-base font-medium text-[#1c1b1d] flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            시작일
          </Label>
          <Input
            id="startDate"
            type="date"
            value={startDate}
            onChange={(e) => onStartDateChange(e.target.value)}
            className="h-14 text-base rounded-xl border-gray-200 focus:border-[#4f378a] focus:ring-[#4f378a]"
          />
        </div>

        <div className="space-y-3">
          <Label htmlFor="endDate" className="text-base font-medium text-[#1c1b1d] flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            종료일
          </Label>
          <Input
            id="endDate"
            type="date"
            value={endDate}
            onChange={(e) => onEndDateChange(e.target.value)}
            className="h-14 text-base rounded-xl border-gray-200 focus:border-[#4f378a] focus:ring-[#4f378a]"
          />
        </div>
      </div>

      {/* Duration Benefits */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-[#f8f1f6] rounded-xl p-6">
          <div className="flex items-center gap-2 mb-3">
            <Clock className="w-5 h-5 text-[#4f378a]" />
            <h3 className="font-medium text-[#1c1b1d]">기간별 혜택</h3>
          </div>
          <div className="space-y-2 text-sm text-[#625b71]">
            <div>• 3개월 이상: 5% 할인</div>
            <div>• 6개월 이상: 10% 할인</div>
            <div>• 12개월 이상: 20% 할인</div>
          </div>
        </div>

        <div className="bg-[#e8def8] rounded-xl p-6">
          <div className="flex items-center gap-2 mb-3">
            <Info className="w-5 h-5 text-[#4a4459]" />
            <h3 className="font-medium text-[#1c1b1d]">추천 기간</h3>
          </div>
          <div className="space-y-2 text-sm text-[#625b71]">
            <div>• 신규 사업장: 3-6개월</div>
            <div>• 브랜드 인지도: 6-12개월</div>
            <div>• 지속적 홍보: 12개월 이상</div>
          </div>
        </div>
      </div>
    </div>
  )
}
