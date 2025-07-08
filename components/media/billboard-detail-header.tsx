"use client"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Heart, Share, MapPin, Eye } from "lucide-react"
import { useRouter } from "next/navigation"

interface BillboardDetailHeaderProps {
  billboard: {
    title: string
    location: string
    description: string
    featured: boolean
    specifications: {
      dailyViews: string
    }
  }
}

export function BillboardDetailHeader({ billboard }: BillboardDetailHeaderProps) {
  const router = useRouter()

  return (
    <div className="space-y-6">
      {/* Navigation */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => router.back()} className="h-10 w-10 rounded-full hover:bg-[#f8f1f6]">
          <ArrowLeft className="w-5 h-5" />
        </Button>

        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" className="h-10 px-4 rounded-xl hover:bg-[#f8f1f6]">
            <Share className="w-4 h-4 mr-2" />
            공유
          </Button>
          <Button variant="ghost" size="sm" className="h-10 px-4 rounded-xl hover:bg-[#f8f1f6]">
            <Heart className="w-4 h-4 mr-2" />
            저장
          </Button>
        </div>
      </div>

      {/* Title and Location */}
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-bold text-[#1c1b1d]">{billboard.title}</h1>
          {billboard.featured && <Badge className="bg-[#4f378a] hover:bg-[#4a4459] text-white">추천</Badge>}
        </div>

        <div className="flex items-center gap-6 text-[#625b71]">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4" />
            <span>{billboard.location}</span>
          </div>
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4" />
            <span>일 평균 {billboard.specifications.dailyViews} 노출</span>
          </div>
        </div>

        <p className="text-[#625b71] leading-relaxed max-w-4xl">{billboard.description}</p>
      </div>
    </div>
  )
}
