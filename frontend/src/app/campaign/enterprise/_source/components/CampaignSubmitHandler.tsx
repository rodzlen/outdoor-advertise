'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useEnterpriseCampaignWizardStore } from '@/stores/campaign/enterprise-wizard-store'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Loader2, Sparkles, ArrowRight } from 'lucide-react'

interface CampaignSubmitHandlerProps {
  children: React.ReactNode
  className?: string
}

// Mock authentication store - replace with actual auth store
const useAuthStore = () => {
  return {
    isAuthenticated: false, // This would come from real auth store
    user: null,
    openLoginModal: () => {
      console.log('Opening login modal...')
      // This would open the actual login modal
    }
  }
}

export function CampaignSubmitHandler({ children, className }: CampaignSubmitHandlerProps) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showLoginPrompt, setShowLoginPrompt] = useState(false)
  const [showSuccessDialog, setShowSuccessDialog] = useState(false)

  const {
    aiPrompt,
    currentCampaign,
    budget,
    validateAiPrompt,
    save,
    reset
  } = useEnterpriseCampaignWizardStore()

  const { isAuthenticated, openLoginModal } = useAuthStore()

  const handleSubmit = async () => {
    // Validate AI prompt before submission
    const validation = validateAiPrompt()
    if (!validation.isValid) {
      return
    }

    // Check authentication status
    if (!isAuthenticated) {
      setShowLoginPrompt(true)
      return
    }

    // Proceed with campaign creation
    await createCampaign()
  }

  const createCampaign = async () => {
    setIsSubmitting(true)

    try {
      // Prepare campaign data
      const campaignData = {
        ...currentCampaign,
        aiPrompt,
        budget,
        createdAt: new Date().toISOString(),
        status: 'draft',
      }

      // Save to session storage first
      save()

      // Simulate AI processing
      await new Promise(resolve => setTimeout(resolve, 2000))

      // Mock API call to create campaign
      console.log('Creating campaign with data:', campaignData)

      // In real implementation, this would be an API call:
      // const response = await fetch('/api/campaigns', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(campaignData)
      // })

      setShowSuccessDialog(true)

      // Auto-navigate after showing success
      setTimeout(() => {
        router.push('/campaign/ai-report?id=mock-campaign-id')
      }, 2000)

    } catch (error) {
      console.error('Failed to create campaign:', error)
      // Handle error - show error dialog or toast
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleLoginRequired = () => {
    setShowLoginPrompt(false)
    openLoginModal()

    // Mock login success - in real app this would be handled by auth system
    setTimeout(() => {
      console.log('Login completed, proceeding with campaign creation...')
      createCampaign()
    }, 3000)
  }

  return (
    <>
      <div
        className={className}
        onClick={handleSubmit}
      >
        {children}
      </div>

      {/* Login Required Dialog */}
      <Dialog open={showLoginPrompt} onOpenChange={setShowLoginPrompt}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ArrowRight className="h-5 w-5" />
              로그인이 필요합니다
            </DialogTitle>
            <DialogDescription className="text-left space-y-3">
              <p>
                캠페인 생성을 완료하려면 로그인이 필요합니다.
              </p>
              <p className="text-sm text-gray-500">
                로그인 후 AI 리포트 페이지로 자동 이동됩니다.
              </p>
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3 mt-4">
            <Button
              onClick={handleLoginRequired}
              className="w-full"
            >
              로그인하고 계속하기
            </Button>
            <Button
              variant="outline"
              onClick={() => setShowLoginPrompt(false)}
              className="w-full"
            >
              나중에 하기
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* AI Processing Dialog */}
      <Dialog open={isSubmitting} onOpenChange={() => {}}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 justify-center">
              <Sparkles className="h-5 w-5 text-blue-500" />
              AI 분석 진행 중
            </DialogTitle>
            <DialogDescription className="text-center space-y-3">
              <div className="flex justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
              </div>
              <p>
                입력하신 정보를 바탕으로 AI가<br />
                최적의 광고 매체를 분석하고 있습니다.
              </p>
              <p className="text-sm text-gray-500">
                잠시만 기다려 주세요...
              </p>
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>

      {/* Success Dialog */}
      <Dialog open={showSuccessDialog} onOpenChange={() => {}}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 justify-center text-green-600">
              <Sparkles className="h-5 w-5" />
              캠페인 생성 완료
            </DialogTitle>
            <DialogDescription className="text-center space-y-3">
              <p>
                AI 분석이 완료되었습니다!<br />
                리포트 페이지로 이동 중입니다.
              </p>
              <div className="flex justify-center">
                <div className="h-1 w-24 bg-green-200 rounded-full overflow-hidden">
                  <div className="h-full bg-green-500 rounded-full animate-pulse" />
                </div>
              </div>
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </>
  )
}

export default CampaignSubmitHandler