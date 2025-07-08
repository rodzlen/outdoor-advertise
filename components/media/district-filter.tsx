"use client"

import { Button } from "@/components/ui/button"

interface DistrictFilterProps {
  selectedDistrict: string
  onDistrictChange: (district: string) => void
}

const districts = [
  "전체",
  "강남",
  "강동",
  "강서",
  "관악",
  "광진",
  "구로",
  "금천",
  "노원",
  "도봉",
  "동대문",
  "동작",
  "마포",
  "서대문",
  "서초",
  "성동",
  "성북",
  "송파",
  "양천",
  "영등포",
  "용산",
  "은평",
  "종로",
  "중구",
  "중랑",
]

export function DistrictFilter({ selectedDistrict, onDistrictChange }: DistrictFilterProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {districts.slice(0, 12).map((district) => (
        <Button
          key={district}
          variant={selectedDistrict === district ? "default" : "outline"}
          size="sm"
          onClick={() => onDistrictChange(district)}
          className={`h-8 px-3 rounded-full text-xs transition-all ${
            selectedDistrict === district
              ? "bg-[#4f378a] hover:bg-[#4a4459] text-white"
              : "bg-white hover:bg-[#f8f1f6] text-[#625b71] border-gray-200 hover:border-[#4f378a] hover:text-[#4f378a]"
          }`}
        >
          {district}
        </Button>
      ))}
      {districts.length > 12 && (
        <Button variant="ghost" size="sm" className="h-8 px-3 text-xs text-[#4f378a] hover:bg-[#f8f1f6]">
          +{districts.length - 12}개 더보기
        </Button>
      )}
    </div>
  )
}
