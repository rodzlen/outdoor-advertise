"use client"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { DollarSign, TrendingUp } from "lucide-react"

interface MonthlyBudgetSelectorProps {
  minBudget: number
  maxBudget: number
  onMinBudgetChange: (budget: number) => void
  onMaxBudgetChange: (budget: number) => void
}

const budgetPresets = [
  { label: "소규모", min: 50, max: 150, description: "개인 사업장" },
  { label: "중규모", min: 100, max: 300, description: "중소기업" },
  { label: "대규모", min: 300, max: 800, description: "대기업" },
]

export function MonthlyBudgetSelector({
  minBudget,
  maxBudget,
  onMinBudgetChange,
  onMaxBudgetChange,
}: MonthlyBudgetSelectorProps) {
  const formatBudget = (amount: number) => {
    return `${amount}만원`
  }

  const handlePresetSelect = (preset: { min: number; max: number }) => {
    onMinBudgetChange(preset.min)
    onMaxBudgetChange(preset.max)
  }

  return (
    <div className="space-y-12">
      {/* Budget Presets */}
      <div className="grid md:grid-cols-3 gap-4">
        {budgetPresets.map((preset, index) => (
          <Button
            key={index}
            variant="outline"
            onClick={() => handlePresetSelect(preset)}
            className="h-20 flex-col gap-2 rounded-xl bg-white hover:bg-[#f8f1f6] border-gray-200 text-center"
          >
            <div className="font-semibold text-[#1c1b1d]">{preset.label}</div>
            <div className="text-sm text-[#4f378a]">
              {formatBudget(preset.min)} ~ {formatBudget(preset.max)}
            </div>
            <div className="text-xs text-[#625b71]">{preset.description}</div>
          </Button>
        ))}
      </div>

      {/* Custom Budget Inputs */}
      <div className="grid md:grid-cols-2 gap-8">
        <div className="space-y-4">
          <Label htmlFor="minBudget" className="text-lg font-medium text-[#1c1b1d] flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-[#4f378a]" />
            최소
          </Label>
          <div className="relative">
            <Input
              id="minBudget"
              type="number"
              value={minBudget}
              onChange={(e) => onMinBudgetChange(Number(e.target.value))}
              className="h-16 text-2xl font-semibold text-center rounded-xl border-2 border-gray-200 focus:border-[#4f378a] focus:ring-[#4f378a]"
              placeholder="100"
            />
            <div className="text-center mt-2 text-[#625b71]">{formatBudget(minBudget)}</div>
          </div>
        </div>

        <div className="space-y-4">
          <Label htmlFor="maxBudget" className="text-lg font-medium text-[#1c1b1d] flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#4a4459]" />
            최대
          </Label>
          <div className="relative">
            <Input
              id="maxBudget"
              type="number"
              value={maxBudget}
              onChange={(e) => onMaxBudgetChange(Number(e.target.value))}
              className="h-16 text-2xl font-semibold text-center rounded-xl border-2 border-gray-200 focus:border-[#4a4459] focus:ring-[#4a4459]"
              placeholder="300"
            />
            <div className="text-center mt-2 text-[#625b71]">{formatBudget(maxBudget)}</div>
          </div>
        </div>
      </div>

      {/* Budget Range Display */}
      <div className="text-center p-6 bg-gradient-to-r from-[#eaddff] to-[#e8def8] rounded-xl">
        <div className="text-3xl font-bold text-[#4f378a] mb-2">
          월 {formatBudget(minBudget)} ~ {formatBudget(maxBudget)}
        </div>
        <p className="text-[#4a4459]">예상 월 광고 예산</p>
      </div>

      {/* Budget Tips */}
      <div className="bg-[#f8f1f6] rounded-xl p-6">
        <h3 className="font-medium text-[#1c1b1d] mb-4 flex items-center gap-2">
          <DollarSign className="w-5 h-5 text-[#4f378a]" />월 예산 가이드
        </h3>
        <div className="text-sm text-[#625b71] space-y-2">
          <div>• 지역 상권 기준으로 월 50만원부터 시작 가능합니다</div>
          <div>• 매체 종류와 위치에 따라 예산이 달라집니다</div>
          <div>• 장기 계약 시 할인 혜택을 받을 수 있습니다</div>
        </div>
      </div>
    </div>
  )
}
