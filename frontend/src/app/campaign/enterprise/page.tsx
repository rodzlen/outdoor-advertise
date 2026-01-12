'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useEnterpriseCampaignWizardStore } from '@/stores/campaign/enterprise-wizard-store'

export default function EnterpriseCampaignPage() {
  const router = useRouter()
  const { reset } = useEnterpriseCampaignWizardStore()

  useEffect(() => {
    reset() // 새 캠페인 시작 시 스토어 초기화
    router.replace('/campaign/enterprise/step-1')
  }, [reset, router])

  return null
}
