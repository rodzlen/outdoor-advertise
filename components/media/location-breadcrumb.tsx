"use client"

import { Button } from "@/components/ui/button"
import { ChevronRight } from "lucide-react"

interface LocationBreadcrumbProps {
  locationPath: string[]
  onLocationChange: (path: string[]) => void
}

export function LocationBreadcrumb({ locationPath, onLocationChange }: LocationBreadcrumbProps) {
  const handleLocationClick = (index: number) => {
    const newPath = locationPath.slice(0, index + 1)
    onLocationChange(newPath)
  }

  return (
    <div className="flex items-center gap-2 py-4">
      {locationPath.map((location, index) => (
        <div key={index} className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleLocationClick(index)}
            className={`h-8 px-3 rounded-lg text-sm ${
              index === locationPath.length - 1
                ? "text-[#4f378a] bg-[#f8f1f6] hover:bg-[#eaddff]"
                : "text-[#625b71] hover:text-[#4f378a] hover:bg-[#f8f1f6]"
            }`}
          >
            {location}
          </Button>
          {index < locationPath.length - 1 && <ChevronRight className="w-4 h-4 text-[#625b71]" />}
        </div>
      ))}
    </div>
  )
}
