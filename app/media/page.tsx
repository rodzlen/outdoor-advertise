"use client"

import { useRouter } from "next/navigation"
import { Sidebar } from "@/components/layout/sidebar"
import { MediaTypeSelector } from "@/components/media/media-type-selector"
import { MediaSearchHeader } from "@/components/media/media-search-header-simple"

export default function MediaPage() {
  const router = useRouter()

  const handleMediaTypeSelect = (mediaType: string) => {
    router.push(`/media/search?type=${mediaType}`)
  }

  return (
    <div className="min-h-screen bg-[#fafafa]">
      <Sidebar />

      <main className="ml-64 p-8">
        <div className="max-w-6xl mx-auto">
          <MediaSearchHeader />
          <MediaTypeSelector onMediaTypeSelect={handleMediaTypeSelect} />
        </div>
      </main>
    </div>
  )
}
