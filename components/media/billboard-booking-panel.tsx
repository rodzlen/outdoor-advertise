"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { MessageCircle, Phone, DollarSign } from "lucide-react"

interface BillboardBookingPanelProps {
  billboard: {
    title: string
    pricing: Array<{
      duration: string
      frequency: string
      price: number
      period: string
    }>
  }
}

export function BillboardBookingPanel({ billboard }: BillboardBookingPanelProps) {
  const [selectedOption, setSelectedOption] = useState("")
  const [duration, setDuration] = useState("1")
  const [startDate, setStartDate] = useState("")

  const selectedPricing = billboard.pricing.find((p) => p.duration === selectedOption)
  const totalPrice = selectedPricing ? selectedPricing.price * Number.parseInt(duration) : 0

  const formatPrice = (price: number) => {
    return price.toLocaleString() + "원"
  }

  return (
    <Card className="border-0 shadow-lg">
      <CardContent className="p-6 space-y-6">
        {/* Pricing Summary */}
        <div className="text-center pb-6 border-b border-gray-100">
          <div className="text-3xl font-bold text-[#4f378a] mb-2">{formatPrice(totalPrice)}</div>
          <div className="text-[#625b71]">총 광고 비용</div>
        </div>

        {/* Booking Form */}
        <div className="space-y-4">
          <div>
            <Label htmlFor="option" className="text-sm font-medium text-[#1c1b1d]">
              송출 옵션
            </Label>
            <Select value={selectedOption} onValueChange={setSelectedOption}>
              <SelectTrigger className="mt-2 h-12 rounded-xl border-gray-200">
                <SelectValue placeholder="송출 시간을 선택하세요" />
              </SelectTrigger>
              <SelectContent>
                {billboard.pricing.map((option, index) => (
                  <SelectItem key={index} value={option.duration}>
                    {option.duration} - {option.frequency} ({formatPrice(option.price)}/월)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="duration" className="text-sm font-medium text-[#1c1b1d]">
              광고 기간 (개월)
            </Label>
            <Select value={duration} onValueChange={setDuration}>
              <SelectTrigger className="mt-2 h-12 rounded-xl border-gray-200">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[1, 2, 3, 6, 12].map((month) => (
                  <SelectItem key={month} value={month.toString()}>
                    {month}개월
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="startDate" className="text-sm font-medium text-[#1c1b1d]">
              시작일
            </Label>
            <Input
              id="startDate"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-2 h-12 rounded-xl border-gray-200"
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3 pt-4">
          <Button className="w-full h-12 rounded-xl bg-[#4f378a] hover:bg-[#4a4459] text-white font-medium">
            <DollarSign className="w-4 h-4 mr-2" />
            캠페인에 추가
          </Button>
          <Button variant="outline" className="w-full h-12 rounded-xl bg-white hover:bg-[#f8f1f6] border-gray-200">
            <MessageCircle className="w-4 h-4 mr-2" />
            문의하기
          </Button>
          <Button variant="outline" className="w-full h-12 rounded-xl bg-white hover:bg-[#f8f1f6] border-gray-200">
            <Phone className="w-4 h-4 mr-2" />
            전화 상담
          </Button>
        </div>

        {/* Contact Info */}
        <div className="pt-4 border-t border-gray-100 text-center">
          <p className="text-sm text-[#625b71] mb-2">전문 상담이 필요하신가요?</p>
          <p className="text-sm font-medium text-[#4f378a]">1588-1234</p>
          <p className="text-xs text-[#625b71]">평일 09:00-18:00</p>
        </div>
      </CardContent>
    </Card>
  )
}
