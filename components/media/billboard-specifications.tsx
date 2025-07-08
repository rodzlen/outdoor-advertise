"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Monitor, Zap, Eye, Clock, FileVideo, Timer } from "lucide-react"

interface BillboardSpecificationsProps {
  specifications: {
    size: string
    resolution: string
    brightness: string
    viewingAngle: string
    dailyViews: string
    peakHours: string
    mediaFormat: string
    minDuration: string
  }
}

export function BillboardSpecifications({ specifications }: BillboardSpecificationsProps) {
  const specs = [
    { icon: Monitor, label: "화면 크기", value: specifications.size },
    { icon: Zap, label: "해상도", value: specifications.resolution },
    { icon: Eye, label: "밝기", value: specifications.brightness },
    { icon: Monitor, label: "시야각", value: specifications.viewingAngle },
    { icon: Eye, label: "일 노출량", value: specifications.dailyViews },
    { icon: Clock, label: "피크 시간", value: specifications.peakHours },
    { icon: FileVideo, label: "지원 포맷", value: specifications.mediaFormat },
    { icon: Timer, label: "최소 송출", value: specifications.minDuration },
  ]

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="text-xl font-semibold text-[#1c1b1d]">광고 상세 정보</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid md:grid-cols-2 gap-6">
          {specs.map((spec, index) => {
            const IconComponent = spec.icon
            return (
              <div key={index} className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#f8f1f6] flex items-center justify-center">
                  <IconComponent className="w-5 h-5 text-[#4f378a]" />
                </div>
                <div>
                  <div className="text-sm text-[#625b71]">{spec.label}</div>
                  <div className="font-medium text-[#1c1b1d]">{spec.value}</div>
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
