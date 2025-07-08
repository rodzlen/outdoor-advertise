"use client"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { DollarSign, TrendingUp } from "lucide-react"

interface BudgetSelectorProps {
  minBudget: number
  maxBudget: number
  onMinBudgetChange: (budget: number) => void
  onMaxBudgetChange: (budget: number) => void
}

export function BudgetSelector({ minBudget, maxBudget, onMinBudgetChange, onMaxBudgetChange }: BudgetSelectorProps) {
  const formatBudget = (amount: number) => {
    return `${amount.toLocaleString()}만원`
  }

  return (
    <div className="space-y-12">
      {/* Budget Inputs */}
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
              placeholder="5,000"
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
              placeholder="12,000"
            />
            <div className="text-center mt-2 text-[#625b71]">{formatBudget(maxBudget)}</div>
          </div>
        </div>
      </div>

      {/* Budget Range Display */}
      <div className="text-center p-6 bg-gradient-to-r from-[#eaddff] to-[#e8def8] rounded-xl">
        <div className="text-3xl font-bold text-[#4f378a] mb-2">
          {formatBudget(minBudget)} ~ {formatBudget(maxBudget)}
        </div>
        <p className="text-[#4a4459]">예상 캠페인 예산 범위</p>
      </div>

      {/* Budget Guidelines */}
      <div className="bg-[#f8f1f6] rounded-xl p-6">
        <h3 className="font-medium text-[#1c1b1d] mb-4 flex items-center gap-2">
          <DollarSign className="w-5 h-5 text-[#4f378a]" />
          예산 가이드라인
        </h3>
        <div className="grid md:grid-cols-3 gap-4 text-sm">
          <div className="text-center p-4 bg-white rounded-lg">
            <div className="font-semibold text-[#4f378a] mb-1">소규모</div>
            <div className="text-[#625b71]">1,000 ~ 5,000만원</div>
            <div className="text-xs text-[#625b71] mt-1">지역 중심 캠페인</div>
          </div>
          <div className="text-center p-4 bg-white rounded-lg">
            <div className="font-semibold text-[#4a4459] mb-1">중규모</div>
            <div className="text-[#625b71]">5,000 ~ 15,000만원</div>
            <div className="text-xs text-[#625b71] mt-1">광역시 단위 캠페인</div>
          </div>
          <div className="text-center p-4 bg-white rounded-lg">
            <div className="font-semibold text-[#49454f] mb-1">대규모</div>
            <div className="text-[#625b71]">15,000만원 이상</div>
            <div className="text-xs text-[#625b71] mt-1">전국 단위 캠페인</div>
          </div>
        </div>
      </div>
    </div>
  )
}
