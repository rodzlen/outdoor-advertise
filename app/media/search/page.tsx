"use client"

import { useState, useEffect } from "react"
import { useSearchParams } from "next/navigation"
import { Sidebar } from "@/components/layout/sidebar"
import { MediaSearchHeader } from "@/components/media/media-search-header"
import { MediaTypeGrid } from "@/components/media/media-type-grid"
import { MediaFilters } from "@/components/media/media-filters"
import { CategorySpecificFilters } from "@/components/media/category-specific-filters"

export default function MediaSearchPage() {
  const searchParams = useSearchParams()
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedFilters, setSelectedFilters] = useState({
    location: "",
    priceRange: "",
    mediaType: "",
  })
  const [categoryFilters, setCategoryFilters] = useState({
    locationPath: ["전체", "서울", "광역시", "자치도"],
    selectedDistrict: "전체",
  })

  // Sync URL params → local state (only when they differ)
  useEffect(() => {
    const query = searchParams.get("q") ?? ""
    const type = searchParams.get("type") ?? ""

    // update search term only when it changed
    if (query !== searchTerm) {
      setSearchTerm(query)
    }

    // update media type only when it changed
    if (type && type !== selectedFilters.mediaType) {
      setSelectedFilters((prev) => ({
        ...prev,
        mediaType: type,
      }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  const isDigitalBillboard = selectedFilters.mediaType === "digital-billboard"

  return (
    <div className="min-h-screen bg-[#fafafa]">
      <Sidebar />

      <main className="ml-64 p-8">
        <div className="max-w-7xl mx-auto">
          <MediaSearchHeader
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            categoryTitle={isDigitalBillboard ? "전광판 광고" : undefined}
            categoryDescription={isDigitalBillboard ? "도심의 랜드마크에서 브랜드를 알리세요" : undefined}
          />

          <div className="grid lg:grid-cols-4 gap-8">
            {/* Filters Sidebar */}
            <div className="lg:col-span-1 space-y-6">
              <MediaFilters filters={selectedFilters} onFiltersChange={setSelectedFilters} />

              {/* Category-specific filters */}
              {isDigitalBillboard && (
                <CategorySpecificFilters
                  categoryFilters={categoryFilters}
                  onCategoryFiltersChange={setCategoryFilters}
                />
              )}
            </div>

            {/* Media Grid */}
            <div className="lg:col-span-3">
              <MediaTypeGrid searchTerm={searchTerm} filters={selectedFilters} categoryFilters={categoryFilters} />
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
