"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Clock, Repeat, DollarSign } from "lucide-react"

interface BillboardPricingOptionsProps {
  pricing: Array<{
    duration: string
    frequency: string
    price: number
    period: string
  }>
}

export function BillboardPricingOptions({ pricing }: BillboardPricingOptionsProps) {
  const formatPrice = (price: number) => {
    return price.toLocaleString() + "원"
  }

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="text-xl font-semibold text-[#1c1b1d]">송출 방식 및 가격</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {pricing.map((option, index) => (
            <div
              key={index}
              className="p-6 border border-gray-200 rounded-xl hover:border-[#4f378a] hover:bg-[#fafafa] transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-6">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#4f378a]" />
                      <span className="font-medium text-[#1c1b1d]">{option.duration}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Repeat className="w-4 h-4 text-[#4a4459]" />
                      <span className="text-[#625b71]">{option.frequency}</span>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-[#4f378a]" />
                    <span className="text-2xl font-bold text-[#4f378a]">{formatPrice(option.price)}</span>
                    <span className="text-[#625b71]">/{option.period}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 p-4 bg-[#f8f1f6] rounded-xl">
          <h4 className="font-medium text-[#1c1b1d] mb-2">가격 안내</h4>
          <ul className="text-sm text-[#625b71] space-y-1">
            <li>• 최소 계약 기간: 1개월</li>
            <li>• 3개월 이상 계약 시 5% 할인</li>
            <li>• 6개월 이상 계약 시 10% 할인</li>
            <li>• 부가세 별도</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  )
}
