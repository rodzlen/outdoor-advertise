import Image from 'next/image'
import { ChevronLeft, ChevronRight } from 'lucide-react'

interface ImageGalleryProps {
  images: string[]
  currentIndex: number
  onPrevious: () => void
  onNext: () => void
  mediaName: string
  imageAlt?: string
}

export function ImageGallery({
  images,
  currentIndex,
  onPrevious,
  onNext,
  mediaName,
  imageAlt,
}: ImageGalleryProps) {
  const hasImages = images.length > 0
  const hasMultipleImages = images.length > 1

  return (
    <div className="relative mb-4 aspect-[2/1] h-auto overflow-hidden rounded-lg bg-gray-100 sm:mb-6 sm:rounded-xl lg:mb-8 lg:rounded-[24px]">
      {hasImages ? (
        <Image
          src={images[currentIndex]}
          alt={imageAlt || `${mediaName} - Image ${currentIndex + 1}`}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 100vw, 50vw"
          className="object-contain"
          priority
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gray-200">
          <div className="text-center text-gray-500">
            <div className="mb-2 text-lg">이미지 없음</div>
            <div className="text-sm">매체 이미지가 제공되지 않았습니다</div>
          </div>
        </div>
      )}

      {/* 이미지가 있을 때만 네비게이션 표시 */}
      {hasImages && (
        <>
          {/* Gradient Overlay */}
          <div className="absolute right-0 bottom-0 left-0 h-32 bg-gradient-to-t from-black/20 to-transparent" />

          {/* Navigation Arrows - 이미지가 2개 이상일 때만 표시 */}
          {hasMultipleImages && (
            <>
              <button
                onClick={onPrevious}
                className="absolute top-1/2 left-2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/30 text-white transition-colors hover:bg-black/50 sm:left-4 sm:h-12 sm:w-12 lg:h-14 lg:w-14"
                aria-label="이전 이미지"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>

              <button
                onClick={onNext}
                className="absolute top-1/2 right-2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/30 text-white transition-colors hover:bg-black/50 sm:right-4 sm:h-12 sm:w-12 lg:h-14 lg:w-14"
                aria-label="다음 이미지"
              >
                <ChevronRight className="h-6 w-6" />
              </button>

              {/* Page Indicator */}
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/30 px-3 py-2 text-sm text-white sm:bottom-4 sm:px-5 sm:py-3 sm:text-base">
                {currentIndex + 1} / {images.length}
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}
