"use client"

import { Button } from "@/components/ui/button"
import { ArrowLeft, ArrowRight } from "lucide-react"

interface WizardNavigationProps {
  onBack: () => void
  onNext: () => void
  nextDisabled?: boolean
  backLabel?: string
  nextLabel?: string
}

export function WizardNavigation({
  onBack,
  onNext,
  nextDisabled = false,
  backLabel = "이전",
  nextLabel = "다음",
}: WizardNavigationProps) {
  return (
    <div className="flex justify-between items-center pt-8 mt-8 border-t border-gray-100">
      <Button
        variant="outline"
        onClick={onBack}
        className="h-12 px-6 rounded-xl bg-white hover:bg-[#f8f1f6] border-gray-200"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        {backLabel}
      </Button>

      <Button
        onClick={onNext}
        disabled={nextDisabled}
        className="h-12 px-8 rounded-xl bg-[#4f378a] hover:bg-[#4a4459] text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {nextLabel}
        <ArrowRight className="w-4 h-4 ml-2" />
      </Button>
    </div>
  )
}
