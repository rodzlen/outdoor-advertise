"use client"

import { useParams, useRouter } from "next/navigation"
import { Sidebar } from "@/components/layout/sidebar"
import { BillboardDetailHeader } from "@/components/media/billboard-detail-header"
import { BillboardImageGallery } from "@/components/media/billboard-image-gallery"
import { BillboardLocationMap } from "@/components/media/billboard-location-map"
import { BillboardSpecifications } from "@/components/media/billboard-specifications"
import { BillboardPricingOptions } from "@/components/media/billboard-pricing-options"
import { BillboardBookingPanel } from "@/components/media/billboard-booking-panel"

// Mock data - in real app this would come from API
const getBillboardData = (id: string) => {
  const billboards = {
    "parnas-media-tower": {
      id: "parnas-media-tower",
      title: "파르나스 미디어타워 전광판",
      location: "서울 강남구 테헤란로 521",
      description:
        "테헤란로와 영동대로가 교차하는 삼성역 사거리에 위치, 하루 약 100만 명의 유동인구가 오가는 특별한 입지를 자랑합니다. 코엑스, 파르나스몰, 현대백화점 무역센터와 인접하여 높은 유동량과 주목도를 확보할 수 있습니다.",
      images: [
        "/placeholder.svg?height=600&width=800&text=Parnas+Media+Tower+Main",
        "/placeholder.svg?height=600&width=800&text=Parnas+Day+View",
        "/placeholder.svg?height=600&width=800&text=Parnas+Night+View",
        "/placeholder.svg?height=600&width=800&text=Parnas+Traffic+View",
      ],
      specifications: {
        size: "18m x 12m",
        resolution: "4K LED (3840 x 2160)",
        brightness: "6,000 nits",
        viewingAngle: "160°",
        dailyViews: "1,000,000+",
        peakHours: "07:00-09:00, 18:00-20:00",
        mediaFormat: "MP4, MOV, AVI",
        minDuration: "15초",
      },
      location_details: {
        address: "서울 강남구 테헤란로 521",
        coordinates: { lat: 37.5115, lng: 127.0595 },
        landmarks: ["삼성역", "코엑스", "파르나스몰", "현대백화점 무역센터"],
        transportation: ["지하철 2호선 삼성역", "버스정류장 5개소"],
      },
      pricing: [
        {
          duration: "15초",
          frequency: "1일 80회",
          price: 35000000,
          period: "월",
        },
        {
          duration: "20초",
          frequency: "1일 80회",
          price: 40000000,
          period: "월",
        },
        {
          duration: "30초",
          frequency: "1일 80회",
          price: 50000000,
          period: "월",
        },
      ],
      featured: true,
      district: "강남",
      category: "digital-billboard",
    },
  }

  return billboards[id as keyof typeof billboards] || null
}

export default function BillboardDetailPage() {
  const params = useParams()
  const router = useRouter()
  const billboard = getBillboardData(params.id as string)

  if (!billboard) {
    return (
      <div className="min-h-screen bg-[#fafafa] flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-[#1c1b1d] mb-4">전광판을 찾을 수 없습니다</h1>
          <button onClick={() => router.back()} className="text-[#4f378a] hover:text-[#4a4459] underline">
            이전 페이지로 돌아가기
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#fafafa]">
      <Sidebar />

      <main className="ml-64 p-8">
        <div className="max-w-7xl mx-auto">
          <BillboardDetailHeader billboard={billboard} />

          <div className="grid lg:grid-cols-3 gap-8 mt-8">
            {/* Left Column - Images and Details */}
            <div className="lg:col-span-2 space-y-8">
              <BillboardImageGallery images={billboard.images} title={billboard.title} />

              <BillboardLocationMap location={billboard.location_details} title={billboard.title} />

              <BillboardSpecifications specifications={billboard.specifications} />

              <BillboardPricingOptions pricing={billboard.pricing} />
            </div>

            {/* Right Column - Booking Panel */}
            <div className="lg:col-span-1">
              <div className="sticky top-8">
                <BillboardBookingPanel billboard={billboard} />
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
