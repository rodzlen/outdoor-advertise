"use client"

import { useState } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { MapPin, Search, Navigation } from "lucide-react"

interface BusinessAddressSelectorProps {
  address: string
  detailAddress: string
  onAddressChange: (address: string) => void
  onDetailAddressChange: (detailAddress: string) => void
}

const popularAddresses = [
  "서울특별시 강남구 테헤란로",
  "서울특별시 서초구 서초대로",
  "서울특별시 마포구 홍익로",
  "서울특별시 종로구 종로",
  "부산광역시 해운대구 해운대해변로",
  "대구광역시 중구 동성로",
]

export function BusinessAddressSelector({
  address,
  detailAddress,
  onAddressChange,
  onDetailAddressChange,
}: BusinessAddressSelectorProps) {
  const [showSuggestions, setShowSuggestions] = useState(false)

  const handleAddressSelect = (selectedAddress: string) => {
    onAddressChange(selectedAddress)
    setShowSuggestions(false)
  }

  const handleCurrentLocation = () => {
    // In a real app, this would use geolocation API
    alert("현재 위치 기능은 개발 중입니다.")
  }

  return (
    <div className="space-y-8">
      {/* Main Address Input */}
      <div className="space-y-4">
        <Label htmlFor="address" className="text-lg font-medium text-[#1c1b1d] flex items-center gap-2">
          <MapPin className="w-5 h-5 text-[#4f378a]" />
          사업장 주소
        </Label>
        <div className="relative">
          <Input
            id="address"
            value={address}
            onChange={(e) => {
              onAddressChange(e.target.value)
              setShowSuggestions(e.target.value.length > 2)
            }}
            placeholder="예: 서울특별시 강남구 테헤란로 123"
            className="h-16 text-lg pl-12 rounded-xl border-2 border-gray-200 focus:border-[#4f378a] focus:ring-[#4f378a]"
          />
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-[#625b71]" />
        </div>

        {/* Address Suggestions */}
        {showSuggestions && (
          <div className="bg-white border border-gray-200 rounded-xl shadow-lg max-h-60 overflow-y-auto">
            {popularAddresses
              .filter((addr) => addr.toLowerCase().includes(address.toLowerCase()))
              .map((suggestion, index) => (
                <button
                  key={index}
                  onClick={() => handleAddressSelect(suggestion)}
                  className="w-full text-left px-4 py-3 hover:bg-[#f8f1f6] transition-colors border-b border-gray-100 last:border-b-0"
                >
                  <div className="flex items-center gap-3">
                    <MapPin className="w-4 h-4 text-[#625b71]" />
                    <span className="text-[#1c1b1d]">{suggestion}</span>
                  </div>
                </button>
              ))}
          </div>
        )}
      </div>

      {/* Detail Address */}
      <div className="space-y-4">
        <Label htmlFor="detailAddress" className="text-lg font-medium text-[#1c1b1d]">
          상세 주소 (선택사항)
        </Label>
        <Input
          id="detailAddress"
          value={detailAddress}
          onChange={(e) => onDetailAddressChange(e.target.value)}
          placeholder="예: 101호, 2층"
          className="h-14 text-base rounded-xl border-gray-200 focus:border-[#4f378a] focus:ring-[#4f378a]"
        />
      </div>

      {/* Current Location Button */}
      <div className="flex justify-center">
        <Button
          variant="outline"
          onClick={handleCurrentLocation}
          className="h-12 px-6 rounded-xl bg-white hover:bg-[#f8f1f6] border-gray-200 text-[#4f378a]"
        >
          <Navigation className="w-4 h-4 mr-2" />
          현재 위치 사용하기
        </Button>
      </div>

      {/* Address Preview */}
      {address && (
        <div className="bg-[#f8f1f6] rounded-xl p-6">
          <h3 className="font-medium text-[#1c1b1d] mb-2 flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[#4f378a]" />
            입력된 주소
          </h3>
          <div className="text-[#625b71]">
            <div className="font-medium">{address}</div>
            {detailAddress && <div className="text-sm mt-1">{detailAddress}</div>}
          </div>
        </div>
      )}
    </div>
  )
}
