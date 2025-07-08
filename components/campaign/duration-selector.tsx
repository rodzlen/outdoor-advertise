"use client"

import { Slider } from "@/components/ui/slider"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Calendar, Clock } from "lucide-react"

interface DurationSelectorProps {
  duration: number
  startDate: string
  endDate: string
  onDurationChange: (duration: number) => void
  onStartDateChange: (date: string) => void
  onEndDateChange: (date: string) => void
}

export function DurationSelector({
  duration,
  startDate,
  endDate,
  onDurationChange,
  onStartDateChange,
  onEndDateChange,
}: DurationSelectorProps) {
  return (
    <div className="space-y-12">
      {/* Duration Slider */}
      <div className="text-center space-y-8">
        <div>
          <div className="text-6xl font-bold text-[#4f378a] mb-4">{duration}개월</div>
          <p className="text-[#625b71]">캠페인 진행 기간</p>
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

      {/* Duration Info */}
      <div className="bg-[#f8f1f6] rounded-xl p-6">
        <div className="flex items-center gap-2 mb-2">
          <Clock className="w-5 h-5 text-[#4f378a]" />
          <h3 className="font-medium text-[#1c1b1d]">캠페인 기간 안내</h3>
        </div>
        <p className="text-[#625b71] text-sm leading-relaxed">
          • 최소 1개월부터 최대 24개월까지 설정 가능합니다
          <br />• 장기 캠페인일수록 더 나은 할인 혜택을 받을 수 있습니다
          <br />• 시작일은 오늘로부터 최소 7일 후로 설정해주세요
        </p>
      </div>
    </div>
  )
}
