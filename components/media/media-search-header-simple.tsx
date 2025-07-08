"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Search } from "lucide-react"

export function MediaSearchHeader() {
  const [searchTerm, setSearchTerm] = useState("")
  const router = useRouter()

  const handleSearch = () => {
    if (searchTerm.trim()) {
      router.push(`/media/search?q=${encodeURIComponent(searchTerm)}`)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch()
    }
  }

  return (
    <div className="mb-16">
      {/* Page Title */}
      <div className="text-center mb-12">
        <h1 className="text-4xl lg:text-5xl font-bold text-[#1c1b1d] mb-4">옥외광고 매체 목록</h1>
        <p className="text-lg text-[#625b71] max-w-2xl mx-auto">원하는 매체 유형을 선택하거나 직접 검색해보세요</p>
      </div>

      {/* Search Bar */}
      <div className="max-w-2xl mx-auto">
        <div className="relative">
          <Search className="absolute left-6 top-1/2 transform -translate-y-1/2 w-5 h-5 text-[#625b71]" />
          <Input
            placeholder="매체 검색 (예: 강남역, 디지털 빌보드, 지하철)"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyPress={handleKeyPress}
            className="pl-14 pr-20 h-16 text-lg rounded-2xl border-2 border-gray-200 focus:border-[#4f378a] focus:ring-[#4f378a] shadow-sm"
          />
          <Button
            onClick={handleSearch}
            className="absolute right-2 top-2 h-12 px-6 rounded-xl bg-[#4f378a] hover:bg-[#4a4459] text-white"
          >
            검색
          </Button>
        </div>

        {/* Quick Search Tags */}
        <div className="flex flex-wrap gap-2 mt-4 justify-center">
          {["강남역", "홍대", "디지털 빌보드", "지하철 광고", "버스정류장"].map((tag) => (
            <Button
              key={tag}
              variant="outline"
              size="sm"
              onClick={() => {
                setSearchTerm(tag)
                router.push(`/media/search?q=${encodeURIComponent(tag)}`)
              }}
              className="rounded-full bg-white hover:bg-[#f8f1f6] border-gray-200 text-[#625b71] hover:text-[#4f378a]"
            >
              {tag}
            </Button>
          ))}
        </div>
      </div>
    </div>
  )
}
