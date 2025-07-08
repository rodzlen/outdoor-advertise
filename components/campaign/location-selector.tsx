"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Search, MapPin } from "lucide-react"

interface LocationSelectorProps {
  selectedLocations: string[]
  onLocationChange: (locations: string[]) => void
}

const seoulDistricts = [
  "서울 전체",
  "강남구",
  "강동구",
  "강북구",
  "강서구",
  "관악구",
  "광진구",
  "구로구",
  "금천구",
  "노원구",
  "도봉구",
  "동대문구",
  "동작구",
  "마포구",
  "서대문구",
  "서초구",
  "성동구",
  "성북구",
  "송파구",
  "양천구",
  "영등포구",
  "용산구",
  "은평구",
  "종로구",
  "중구",
  "중랑구",
]

const otherCities = ["모든 광역시", "인천", "부산", "대구", "광주", "대전", "울산", "세종"]

export function LocationSelector({ selectedLocations, onLocationChange }: LocationSelectorProps) {
  const [searchTerm, setSearchTerm] = useState("")

  const toggleLocation = (location: string) => {
    if (selectedLocations.includes(location)) {
      onLocationChange(selectedLocations.filter((l) => l !== location))
    } else {
      onLocationChange([...selectedLocations, location])
    }
  }

  const filteredSeoulDistricts = seoulDistricts.filter((district) =>
    district.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const filteredOtherCities = otherCities.filter((city) => city.toLowerCase().includes(searchTerm.toLowerCase()))

  return (
    <div className="space-y-8">
      {/* Selected Locations */}
      {selectedLocations.length > 0 && (
        <div className="p-4 bg-[#f8f1f6] rounded-xl">
          <h3 className="text-sm font-medium text-[#4a4459] mb-3">선택된 지역</h3>
          <div className="flex flex-wrap gap-2">
            {selectedLocations.map((location) => (
              <Badge
                key={location}
                variant="secondary"
                className="bg-[#eaddff] text-[#4f378a] hover:bg-[#e8def8] cursor-pointer"
                onClick={() => toggleLocation(location)}
              >
                {location} ×
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Seoul Districts */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <MapPin className="w-5 h-5 text-[#4f378a]" />
          <h3 className="text-lg font-semibold text-[#1c1b1d]">서울</h3>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {filteredSeoulDistricts.map((district) => (
            <Button
              key={district}
              variant={selectedLocations.includes(district) ? "default" : "outline"}
              className={`h-12 text-sm font-medium rounded-xl transition-all ${
                selectedLocations.includes(district)
                  ? "bg-[#4f378a] hover:bg-[#4a4459] text-white"
                  : "bg-white hover:bg-[#f8f1f6] text-[#49454f] border-gray-200"
              }`}
              onClick={() => toggleLocation(district)}
            >
              {district}
            </Button>
          ))}
        </div>
      </div>

      {/* Other Cities */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <MapPin className="w-5 h-5 text-[#4a4459]" />
          <h3 className="text-lg font-semibold text-[#1c1b1d]">광역시</h3>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {filteredOtherCities.map((city) => (
            <Button
              key={city}
              variant={selectedLocations.includes(city) ? "default" : "outline"}
              className={`h-12 text-sm font-medium rounded-xl transition-all ${
                selectedLocations.includes(city)
                  ? "bg-[#4a4459] hover:bg-[#49454f] text-white"
                  : "bg-white hover:bg-[#f8f1f6] text-[#49454f] border-gray-200"
              }`}
              onClick={() => toggleLocation(city)}
            >
              {city}
            </Button>
          ))}
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-[#625b71]" />
        <Input
          placeholder="특정 지역이나 구를 검색해보세요"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-12 h-14 text-base rounded-xl border-gray-200 focus:border-[#4f378a] focus:ring-[#4f378a]"
        />
      </div>
    </div>
  )
}
