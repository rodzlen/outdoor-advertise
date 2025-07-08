"use client"

import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Sidebar } from "@/components/layout/sidebar"
import { MapPin, Target } from "lucide-react"

export default function HomePage() {
  const router = useRouter()

  return (
    <div className="min-h-screen bg-[#fafafa]">
      <Sidebar />

      <main className="ml-64 flex flex-col items-center justify-center px-6 pb-20 text-center">
        {/* Hero */}
        <div className="max-w-3xl mx-auto space-y-6">
          <h1 className="text-5xl md:text-6xl font-bold text-[#1c1b1d] leading-tight">
            AI 기반 맞춤&nbsp;
            <span className="text-[#4f378a]">옥외광고</span> 캠페인 만들기
          </h1>
          <p className="text-lg md:text-xl text-[#625b71]">
            간단한 정보 입력으로 내 비즈니스에 맞는 옥외광고 플랜을 받아보세요
          </p>
        </div>

        {/* CTA cards */}
        <div className="grid md:grid-cols-2 gap-8 mt-16 w-full max-w-4xl">
          {/* Range-based */}
          <div className="p-8 bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col">
            <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-[#eaddff] mb-6 mx-auto">
              <Target className="w-8 h-8 text-[#4f378a]" />
            </div>
            <h3 className="text-2xl font-semibold text-[#1c1b1d] mb-3">광고할 범위로 시작</h3>
            <p className="text-[#625b71] flex-1">
              전국 또는 광역권 단위로 광고 범위를 먼저 설정합니다. 기업 및 브랜드 광고에 적합합니다.
            </p>
            <Button
              className="mt-8 h-12 rounded-xl bg-[#4f378a] hover:bg-[#4a4459] text-white"
              onClick={() => router.push("/campaign/range-based/step-1")}
            >
              범위 기반으로 시작하기
            </Button>
          </div>

          {/* Location-focused */}
          <div className="p-8 bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col">
            <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-[#e8def8] mb-6 mx-auto">
              <MapPin className="w-8 h-8 text-[#4a4459]" />
            </div>
            <h3 className="text-2xl font-semibold text-[#1c1b1d] mb-3">장소 중심으로 시작</h3>
            <p className="text-[#625b71] flex-1">
              병원·학원·음식점 등 지역 상권 중심 비즈니스에 맞춰 구체적인 위치를 먼저 선택합니다.
            </p>
            <Button
              className="mt-8 h-12 rounded-xl bg-[#4f378a] hover:bg-[#4a4459] text-white"
              onClick={() => router.push("/campaign/location-based/step-1")}
            >
              장소 기반으로 시작하기
            </Button>
          </div>
        </div>
      </main>
    </div>
  )
}
