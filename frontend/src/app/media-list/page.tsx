'use client'

import { useSearchParams, useRouter } from 'next/navigation'
import Image from 'next/image'
import { ChevronLeft, MapPin, Share2, Map, Search, ChevronDown, Bookmark } from 'lucide-react'

export default function MediaListPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const mediaType = searchParams.get('type')

  const getMediaTitle = () => {
    switch(mediaType) {
      case 'billboard': return '전광판'
      case 'subway': return '지하철'
      case 'bus': return '버스 정류장'
      case 'apartment': return '아파트 엘리베이터'
      default: return '매체'
    }
  }

  const mockMediaItems = [
    {
      id: 1,
      title: '강남대로 브라운성형외과 전광판',
      location: '서울시 강남구',
      price: '3백만',
      unit: '원/월',
      image: '/api/placeholder/400/300',
      isLiked: true
    },
    {
      id: 2,
      title: '강남대로 브라운성형외과 전광판',
      location: '서울시 강남구',
      price: '3백만',
      unit: '원/월',
      image: '/api/placeholder/400/300',
      isLiked: false
    },
    {
      id: 3,
      title: '강남대로 브라운성형외과 전광판',
      location: '서울시 강남구',
      price: '3백만',
      unit: '원/월',
      image: '/api/placeholder/400/300',
      isLiked: false
    },
    {
      id: 4,
      title: '강남대로 브라운성형외과 전광판',
      location: '서울시 강남구',
      price: '3백만',
      unit: '원/월',
      image: '/api/placeholder/400/300',
      isLiked: false
    },
    {
      id: 5,
      title: '강남대로 브라운성형외과 전광판',
      location: '서울시 강남구',
      price: '3백만',
      unit: '원/월',
      image: '/api/placeholder/400/300',
      isLiked: false
    },
    {
      id: 6,
      title: '강남대로 브라운성형외과 전광판',
      location: '서울시 강남구',
      price: '3백만',
      unit: '원/월',
      image: '/api/placeholder/400/300',
      isLiked: false
    },
    {
      id: 7,
      title: '강남대로 브라운성형외과 전광판',
      location: '서울시 강남구',
      price: '3백만',
      unit: '원/월',
      image: '/api/placeholder/400/300',
      isLiked: false
    },
    {
      id: 8,
      title: '강남대로 브라운성형외과 전광판',
      location: '서울시 강남구',
      price: '3백만',
      unit: '원/월',
      image: '/api/placeholder/400/300',
      isLiked: false
    },
    {
      id: 9,
      title: '강남대로 브라운성형외과 전광판',
      location: '서울시 강남구',
      price: '3백만',
      unit: '원/월',
      image: '/api/placeholder/400/300',
      isLiked: false
    },
    {
      id: 10,
      title: '강남대로 브라운성형외과 전광판',
      location: '서울시 강남구',
      price: '3백만',
      unit: '원/월',
      image: '/api/placeholder/400/300',
      isLiked: true
    },
    {
      id: 11,
      title: '강남대로 브라운성형외과 전광판',
      location: '서울시 강남구',
      price: '3백만',
      unit: '원/월',
      image: '/api/placeholder/400/300',
      isLiked: false
    },
    {
      id: 12,
      title: '강남대로 브라운성형외과 전광판',
      location: '서울시 강남구',
      price: '3백만',
      unit: '원/월',
      image: '/api/placeholder/400/300',
      isLiked: false
    },
    {
      id: 13,
      title: '강남대로 브라운성형외과 전광판',
      location: '서울시 강남구',
      price: '3백만',
      unit: '원/월',
      image: '/api/placeholder/400/300',
      isLiked: false
    },
    {
      id: 14,
      title: '강남대로 브라운성형외과 전광판',
      location: '서울시 강남구',
      price: '3백만',
      unit: '원/월',
      image: '/api/placeholder/400/300',
      isLiked: false
    },
    {
      id: 15,
      title: '강남대로 브라운성형외과 전광판',
      location: '서울시 강남구',
      price: '3백만',
      unit: '원/월',
      image: '/api/placeholder/400/300',
      isLiked: false
    }
  ]

  const mediaCategories = [
    { key: 'billboard', label: '전광판 광고' },
    { key: 'subway', label: '지하철 광고' },
    { key: 'bus', label: '버스정류장 광고' },
    { key: 'apartment', label: '아파트 엘리베이터 광고' }
  ]

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 w-full">
        {/* Category Tabs */}
        <div className="border-b border-gray-200">
          <div className="container mx-auto">
            <div className="flex items-center gap-4 overflow-x-auto scrollbar-hide">
              {mediaCategories.map((category) => (
                <button
                  key={category.key}
                  onClick={() => router.push(`/media-list?type=${category.key}`)}
                  className={`py-3 px-1 border-b-2 whitespace-nowrap transition-all ${
                    mediaType === category.key
                      ? 'border-gray-900 font-semibold text-gray-900'
                      : 'border-transparent text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {category.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="border-gray-200">
          <div className="container mx-auto">
            <div className="flex items-center justify-between gap-4 px-4 lg:px-20 py-4">
              {/* Location Filters */}
              <div className="flex items-center gap-3 overflow-x-auto scrollbar-hide">
                <button className="flex items-center gap-1 px-4 py-2 bg-white border border-gray-300 rounded-full hover:bg-gray-50 transition-colors whitespace-nowrap">
                  <span className="text-gray-700 text-sm">대한민국 전 지역</span>
                  <ChevronDown className="w-4 h-4 text-gray-500" />
                </button>
                <button className="flex items-center gap-1 px-4 py-2 bg-white border border-gray-300 rounded-full hover:bg-gray-50 transition-colors whitespace-nowrap">
                  <span className="text-gray-700 text-sm">서울특별시</span>
                  <ChevronDown className="w-4 h-4 text-gray-500" />
                </button>
                <button className="flex items-center gap-1 px-4 py-2 bg-white border border-gray-300 rounded-full hover:bg-gray-50 transition-colors whitespace-nowrap">
                  <span className="text-gray-700 text-sm">강남구</span>
                  <ChevronDown className="w-4 h-4 text-gray-500" />
                </button>
              </div>

              {/* Search Bar */}
              <div className="hidden lg:flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-full min-w-[360px]">
                <Search className="w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder={`${getMediaTitle()} 광고 검색`}
                  className="flex-1 outline-none text-gray-700 placeholder-gray-400"
                />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto py-8">
        {/* Page Title */}
        <div className="mb-6">
          <h2 className="text-2xl lg:text-3xl font-bold text-gray-900">{getMediaTitle()} 광고</h2>
          <p className="mt-2 text-sm text-gray-600">총 {mockMediaItems.length}개의 매체</p>
        </div>

        {/* Media Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6 mb-20">
          {mockMediaItems.map((item) => (
            <div
              key={item.id}
              className="group cursor-pointer"
              onClick={() => router.push(`/media-detail/${item.id}`)}
            >
              <div className="relative aspect-square rounded-2xl overflow-hidden bg-gray-100 mb-4">
                <Image
                  src={item.image}
                  alt={item.title}
                  fill
                  className="object-cover"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
                />

                {/* Bookmark Button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    // Handle bookmark toggle
                  }}
                  className="absolute top-4 right-4 p-2 bg-white rounded-full shadow-lg hover:shadow-xl transition-shadow"
                >
                  <Bookmark />
                </button>
              </div>

              <div className="px-2">
                <h3 className="font-semibold text-gray-900 text-sm mb-1 line-clamp-1">
                  {item.title}
                </h3>
                <p className="text-gray-600 text-sm mb-2.5">
                  {item.location}
                </p>
                <div className="flex items-center justify-between">
                  <p className="font-bold text-gray-900 text-lg">
                    {item.price}
                    <span className="font-semibold text-base ml-0.5">{item.unit}</span>
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-center gap-2 pb-20">
          <button className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
            <ChevronLeft className="w-5 h-5 text-gray-400" />
          </button>

          <button className="w-8 h-8 rounded-lg bg-gray-900 text-white text-sm font-medium">
            1
          </button>
          <button className="w-8 h-8 rounded-lg hover:bg-gray-100 text-gray-700 text-sm font-medium transition-colors">
            2
          </button>
          <button className="w-8 h-8 rounded-lg hover:bg-gray-100 text-gray-700 text-sm font-medium transition-colors">
            3
          </button>
          <button className="w-8 h-8 rounded-lg hover:bg-gray-100 text-gray-700 text-sm font-medium transition-colors">
            4
          </button>
          <span className="px-2 text-gray-700">...</span>
          <button className="w-8 h-8 rounded-lg hover:bg-gray-100 text-gray-700 text-sm font-medium transition-colors">
            15
          </button>

          <button className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
            <ChevronLeft className="w-5 h-5 text-gray-900 rotate-180" />
          </button>
        </div>
      </main>

      {/* Floating Map Button */}
      <button
        className="fixed bottom-8 left-1/2 transform -translate-x-1/2 z-40 flex items-center gap-2 px-6 py-3 bg-white rounded-full shadow-[0px_0px_1px_0px_rgba(0,0,0,0.02),0px_6px_8px_0px_rgba(0,0,0,0.1),0px_16px_56px_0px_rgba(0,0,0,0.2)] border border-gray-900 hover:shadow-xl transition-shadow"
        onClick={() => router.push('/media-map')}
      >
        <Map className="w-5 h-5" />
        <span className="font-semibold">지도</span>
      </button>
    </div>
  )
}