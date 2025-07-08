import type React from "react"
import { Progress } from "@/components/ui/progress"
import { Sidebar } from "@/components/layout/sidebar"

interface CampaignWizardLayoutProps {
  children: React.ReactNode
  currentStep: number
  totalSteps: number
  title: string
  subtitle?: string
}

export function CampaignWizardLayout({
  children,
  currentStep,
  totalSteps,
  title,
  subtitle,
}: CampaignWizardLayoutProps) {
  const progressPercentage = (currentStep / totalSteps) * 100

  return (
    <div className="min-h-screen bg-[#fafafa]">
      <Sidebar />

      <main className="ml-64 p-8">
        <div className="max-w-4xl mx-auto">
          {/* Progress Header */}
          <div className="mb-12">
            <div className="flex items-center justify-between mb-6">
              <div className="text-sm text-[#625b71]">캠페인 생성 • 단계 표시</div>
              <div className="text-sm text-[#625b71]">
                {currentStep} / {totalSteps}
              </div>
            </div>

            <Progress value={progressPercentage} className="h-2 mb-8" />

            <div className="text-center">
              <h1 className="text-4xl font-semibold text-[#1c1b1d] mb-4">{title}</h1>
              {subtitle && <p className="text-lg text-[#625b71] max-w-2xl mx-auto">{subtitle}</p>}
            </div>
          </div>

          {/* Content */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">{children}</div>
        </div>
      </main>
    </div>
  )
}
