"use client"

import type React from "react"

import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Search, ArrowLeft } from "lucide-react"
import { useRouter } from "next/navigation"

interface MediaCategoryHeaderProps {
  title: string
  description: string
  searchTerm: string
  onSearchChange: (term: string) => void
}

export function MediaCategoryHeader({ title, description, searchTerm, onSearchChange }: MediaCategoryHeaderProps) {
  const router = useRouter()

  const handleSearch = () => {
    if (searchTerm.trim()) {
      // Handle search logic here
      console.log("Searching for:", searchTerm)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch()
    }
  }

  return (
    <div className="space-y-6">
      {/* Back Button and Title */}
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.back()}
          className="h-10 w-10 rounded-full hover:bg-[#f8f1f6]"
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-[#1c1b1d]">{title}</h1>
          <p className="text-[#625b71] mt-1">{description}</p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="max-w-2xl">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-[#625b71]" />
          <Input
            placeholder="매체 검색"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            onKeyPress={handleKeyPress}
            className="pl-12 pr-16 h-12 text-base rounded-xl border-gray-200 focus:border-[#4f378a] focus:ring-[#4f378a]"
          />
          <Button
            onClick={handleSearch}
            size="sm"
            className="absolute right-2 top-2 h-8 px-4 rounded-lg bg-[#4f378a] hover:bg-[#4a4459] text-white"
          >
            검색
          </Button>
        </div>
      </div>
    </div>
  )
}
