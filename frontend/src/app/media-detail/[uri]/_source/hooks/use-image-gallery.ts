'use client'

import { useState, useCallback } from 'react'

interface UseImageGalleryResult {
  currentImageIndex: number
  handlePrevious: () => void
  handleNext: () => void
}

/**
 * 이미지 갤러리의 상태와 네비게이션 로직을 관리하는 훅
 *
 * @param totalImages - 전체 이미지 개수
 * @returns 현재 이미지 인덱스와 이전/다음 이미지 핸들러
 */
export function useImageGallery(totalImages: number): UseImageGalleryResult {
  const [currentImageIndex, setCurrentImageIndex] = useState(0)

  const handlePrevious = useCallback(() => {
    setCurrentImageIndex((prev) => (prev === 0 ? totalImages - 1 : prev - 1))
  }, [totalImages])

  const handleNext = useCallback(() => {
    setCurrentImageIndex((prev) => (prev === totalImages - 1 ? 0 : prev + 1))
  }, [totalImages])

  return {
    currentImageIndex,
    handlePrevious,
    handleNext,
  }
}
