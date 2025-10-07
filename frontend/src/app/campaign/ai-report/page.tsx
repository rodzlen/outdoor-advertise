import { Suspense } from 'react'
import { LoadingState } from '@/components/ui/loading-state'
import { AIReportContent } from './_source/components/ai-report-content'

export default function AIReportPage() {
  return (
    <Suspense
      fallback={
        <LoadingState
          message="페이지를 불러오는 중입니다..."
          fullScreen
          variant="primary"
        />
      }
    >
      <AIReportContent />
    </Suspense>
  )
}