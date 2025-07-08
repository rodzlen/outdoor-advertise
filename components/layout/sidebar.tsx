"use client"

import { Search, MapPin, Target, BarChart3, User } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import Link from "next/link"
import { usePathname } from "next/navigation"

export function Sidebar() {
  const pathname = usePathname()

  const isActive = (path: string) => pathname === path

  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-white border-r border-gray-200 p-6 z-10">
      <Link href="/" className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 bg-[#eaddff] rounded-xl flex items-center justify-center">
          <Target className="w-6 h-6 text-[#4f378a]" />
        </div>
        <span className="font-semibold text-[#1c1b1d] text-lg">안녕옥외광고</span>
      </Link>

      <nav className="space-y-2">
        <Button
          variant="ghost"
          className={`w-full justify-start gap-3 h-12 ${
            isActive("/") ? "bg-[#f8f1f6] text-[#4f378a]" : "text-[#49454f] hover:bg-[#f8f1f6]"
          }`}
          asChild
        >
          <Link href="/">
            <Target className="w-5 h-5" />
            광고 게시하기
          </Link>
        </Button>
        <Button
          variant="ghost"
          className={`w-full justify-start gap-3 h-12 ${
            isActive("/media") ? "bg-[#f8f1f6] text-[#4f378a]" : "text-[#49454f] hover:bg-[#f8f1f6]"
          }`}
          asChild
        >
          <Link href="/media">
            <Search className="w-5 h-5" />
            매체 찾기
          </Link>
        </Button>
        <Button
          variant="ghost"
          className={`w-full justify-start gap-3 h-12 ${
            isActive("/campaigns") ? "bg-[#f8f1f6] text-[#4f378a]" : "text-[#49454f] hover:bg-[#f8f1f6]"
          }`}
          asChild
        >
          <Link href="/campaigns">
            <BarChart3 className="w-5 h-5" />
            캠페인 목록
          </Link>
        </Button>
        <Button
          variant="ghost"
          className={`w-full justify-start gap-3 h-12 ${
            isActive("/media/map") ? "bg-[#f8f1f6] text-[#4f378a]" : "text-[#49454f] hover:bg-[#f8f1f6]"
          }`}
          asChild
        >
          <Link href="/media/map">
            <MapPin className="w-5 h-5" />
            검색 매체
          </Link>
        </Button>
      </nav>

      <div className="absolute bottom-6 left-6">
        <Avatar className="w-10 h-10">
          <AvatarFallback className="bg-[#e8def8] text-[#4a4459]">
            <User className="w-5 h-5" />
          </AvatarFallback>
        </Avatar>
      </div>
    </aside>
  )
}
