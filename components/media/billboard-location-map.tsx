"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { MapPin, Train, Bus } from "lucide-react"

interface BillboardLocationMapProps {
  location: {
    address: string
    coordinates: { lat: number; lng: number }
    landmarks: string[]
    transportation: string[]
  }
  title: string
}

export function BillboardLocationMap({ location, title }: BillboardLocationMapProps) {
  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="text-xl font-semibold text-[#1c1b1d] flex items-center gap-2">
          <MapPin className="w-5 h-5 text-[#4f378a]" />
          위치 정보
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Map Placeholder */}
        <div className="aspect-[2/1] rounded-xl bg-gray-100 flex items-center justify-center">
          <div className="text-center text-[#625b71]">
            <MapPin className="w-12 h-12 mx-auto mb-2 text-[#4f378a]" />
            <p className="font-medium">{title}</p>
            <p className="text-sm">{location.address}</p>
          </div>
        </div>

        {/* Location Details */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Landmarks */}
          <div>
            <h4 className="font-medium text-[#1c1b1d] mb-3">주변 랜드마크</h4>
            <div className="flex flex-wrap gap-2">
              {location.landmarks.map((landmark, index) => (
                <Badge key={index} variant="secondary" className="bg-[#f8f1f6] text-[#4a4459]">
                  {landmark}
                </Badge>
              ))}
            </div>
          </div>

          {/* Transportation */}
          <div>
            <h4 className="font-medium text-[#1c1b1d] mb-3">교통 정보</h4>
            <div className="space-y-2">
              {location.transportation.map((transport, index) => (
                <div key={index} className="flex items-center gap-2 text-sm text-[#625b71]">
                  {transport.includes("지하철") ? (
                    <Train className="w-4 h-4 text-[#4f378a]" />
                  ) : (
                    <Bus className="w-4 h-4 text-[#4a4459]" />
                  )}
                  <span>{transport}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
