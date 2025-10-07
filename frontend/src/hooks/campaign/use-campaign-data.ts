'use client'

import { useState, useEffect, useCallback } from 'react'
import type { CampaignData, AIAnalysisData, MediaItem } from '@/types/campaign'

export interface UseCampaignDataOptions {
  campaignId: string
  autoFetch?: boolean
  onError?: (error: Error) => void
}

export function useCampaignData({
  campaignId,
  autoFetch = true,
  onError,
}: UseCampaignDataOptions) {
  const [campaign, setCampaign] = useState<CampaignData | null>(null)
  const [media, setMedia] = useState<MediaItem[]>([])
  const [analysis, setAnalysis] = useState<AIAnalysisData | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  // 캠페인 데이터 가져오기
  const fetchCampaignData = useCallback(async () => {
    try {
      setIsLoading(true)
      setError(null)

      // API 호출 (현재는 mock)
      const response = await fetch(`/api/campaigns/${campaignId}`)
      if (!response.ok) {
        throw new Error('Failed to fetch campaign data')
      }

      const data = await response.json()
      setCampaign(data.campaign)
      setMedia(data.media || [])
      setAnalysis(data.analysis || null)
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Unknown error')
      setError(error)
      onError?.(error)
    } finally {
      setIsLoading(false)
    }
  }, [campaignId, onError])

  // 미디어 업데이트
  const updateMedia = useCallback(async (updatedMedia: MediaItem[]) => {
    try {
      setMedia(updatedMedia)

      // API 호출 (현재는 mock)
      const response = await fetch(`/api/campaigns/${campaignId}/media`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ media: updatedMedia }),
      })

      if (!response.ok) {
        throw new Error('Failed to update media')
      }

      return true
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Unknown error')
      onError?.(error)
      return false
    }
  }, [campaignId, onError])

  // 문의 제출
  const submitInquiry = useCallback(async () => {
    try {
      const response = await fetch(`/api/campaigns/${campaignId}/inquiry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          campaignId,
          media,
          totalAmount: media.reduce((sum, item) => sum + item.price * (item.quantity || 1), 0),
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to submit inquiry')
      }

      // 상태 업데이트
      setCampaign((prev) => prev ? { ...prev, status: 'inquiring' } : null)
      return true
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Unknown error')
      onError?.(error)
      return false
    }
  }, [campaignId, media, onError])

  // 리포트 내보내기
  const exportReport = useCallback(async (format: 'pdf' | 'excel') => {
    try {
      const response = await fetch(`/api/campaigns/${campaignId}/export?format=${format}`)

      if (!response.ok) {
        throw new Error('Failed to export report')
      }

      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `campaign-${campaignId}.${format === 'pdf' ? 'pdf' : 'xlsx'}`
      a.click()
      URL.revokeObjectURL(url)

      return true
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Unknown error')
      onError?.(error)
      return false
    }
  }, [campaignId, onError])

  // 자동 로드
  useEffect(() => {
    if (autoFetch && campaignId) {
      fetchCampaignData()
    }
  }, [autoFetch, campaignId, fetchCampaignData])

  return {
    // Data
    campaign,
    media,
    analysis,
    isLoading,
    error,

    // Actions
    fetchCampaignData,
    updateMedia,
    submitInquiry,
    exportReport,
    refetch: fetchCampaignData,
  }
}