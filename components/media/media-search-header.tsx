"use client"

import type React from "react"

import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Search, ArrowLeft } from "lucide-react"
import { useRouter } from "next/navigation"

interface MediaSearchHeaderProps {
  searchTerm: string
  onSearchChange: (term: string) => void
  categoryTitle?: string
  categoryDescription?: string
}

export function MediaSearchHeader({
  searchTerm,
  onSearchChange,
  categoryTitle,
  categoryDescription,
}: MediaSearchHeaderProps) {
  const router = useRouter()

  const handleSearch = () => {
    if (searchTerm.trim()) {
      // Update URL with search query
      const params = new URLSearchParams(window.location.search)
      params.set("q", searchTerm)
      router.push(`/media/search?${params.toString()}`)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch()
    }
  }

  const handleBack = () => {
    if (categoryTitle) {
      router.push("/media")
    } else {
      router.back()
    }
  }

  return (
    <div className="mb-12">
      {/* Category Header (if specific category) */}
      {categoryTitle && (
        <div className="flex items-center gap-4 mb-8">
          <Button variant="ghost" size="sm" onClick={handleBack} className="h-10 w-10 rounded-full hover:bg-[#f8f1f6]">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-[#1c1b1d]">{categoryTitle}</h1>
            {categoryDescription && <p className="text-[#625b71] mt-1">{categoryDescription}</p>}
          </div>
        </div>
      )}

      {/* General Header (if no specific category) */}
      {!categoryTitle && (
        <div className="text-center mb-8">
          <h1 className="text-4xl lg:text-5xl font-bold text-[#1c1b1d] mb-4">옥외광고 매체 목록</h1>
          <p className="text-lg text-[#625b71] max-w-2xl mx-auto">
            다양한 옥외광고 매체를 탐색하고 귀하의 캠페인에 최적화된 매체를 찾아보세요
          </p>
        </div>
      )}

      {/* Search Bar */}
      <div className="max-w-2xl mx-auto">
        <div className="relative">
          <Search className="absolute left-6 top-1/2 transform -translate-y-1/2 w-5 h-5 text-[#625b71]" />
          <Input
            placeholder="매체 검색 (예: 강남역, 디지털 빌보드, 지하철)"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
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
              onClick={() => onSearchChange(tag)}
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
