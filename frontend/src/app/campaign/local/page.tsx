'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useLocalCampaignStore } from '@/stores/local-campaign-store'

export default function LocalCampaignPage() {
  const router = useRouter()
  const { resetCampaign } = useLocalCampaignStore()

  useEffect(() => {
    resetCampaign() // 새 캠페인 시작 시 스토어 초기화
    router.replace('/campaign/local/step-1')
  }, [resetCampaign, router])

  return null
}
