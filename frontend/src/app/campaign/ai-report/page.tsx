import { Suspense } from 'react'
import { AIReportContent } from './_components/ai-report-content'

export default function AIReportPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <AIReportContent />
    </Suspense>
  )
}

function LoadingState() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#6040B0] mx-auto mb-4"></div>
        <p className="text-gray-600">AI 분석 중입니다...</p>
      </div>
    </div>
  )
}