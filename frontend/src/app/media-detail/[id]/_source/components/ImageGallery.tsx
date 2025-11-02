import Image from 'next/image'
import { ChevronLeft, ChevronRight } from 'lucide-react'

interface ImageGalleryProps {
  images: string[]
  currentIndex: number
  onPrevious: () => void
  onNext: () => void
  mediaName: string
}

export function ImageGallery({
  images,
  currentIndex,
  onPrevious,
  onNext,
  mediaName,
}: ImageGalleryProps) {
  const hasImages = images.length > 0
  const hasMultipleImages = images.length > 1

  return (
    <div className="relative w-full aspect-[16/9] sm:aspect-[16/10] lg:aspect-[16/9] rounded-lg sm:rounded-xl lg:rounded-[24px] overflow-hidden bg-gray-100 mb-4 sm:mb-6 lg:mb-8">
      {hasImages ? (
        <Image
          src={images[currentIndex]}
          alt={`${mediaName} - Image ${currentIndex + 1}`}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 100vw, 50vw"
          className="object-contain"
          priority
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-gray-200">
          <div className="text-center text-gray-500">
            <div className="text-lg mb-2">이미지 없음</div>
            <div className="text-sm">매체 이미지가 제공되지 않았습니다</div>
          </div>
        </div>
      )}

      {/* 이미지가 있을 때만 네비게이션 표시 */}
      {hasImages && (
        <>
          {/* Gradient Overlay */}
          <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black/20 to-transparent" />

          {/* Navigation Arrows - 이미지가 2개 이상일 때만 표시 */}
          {hasMultipleImages && (
            <>
              <button
                onClick={onPrevious}
                className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-12 sm:h-12 lg:w-14 lg:h-14 rounded-full bg-black/30 hover:bg-black/50 transition-colors flex items-center justify-center text-white"
                aria-label="이전 이미지"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>

              <button
                onClick={onNext}
                className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-12 sm:h-12 lg:w-14 lg:h-14 rounded-full bg-black/30 hover:bg-black/50 transition-colors flex items-center justify-center text-white"
                aria-label="다음 이미지"
              >
                <ChevronRight className="w-6 h-6" />
              </button>

              {/* Page Indicator */}
              <div className="absolute bottom-2 sm:bottom-4 left-1/2 -translate-x-1/2 px-3 sm:px-5 py-2 sm:py-3 bg-black/30 rounded-full text-white text-sm sm:text-base">
                {currentIndex + 1} / {images.length}
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}
