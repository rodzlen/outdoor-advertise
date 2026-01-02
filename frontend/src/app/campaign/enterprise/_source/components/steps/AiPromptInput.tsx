'use client'

import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

interface AiPromptInputProps {
  value?: string
  onChange?: (value: string) => void
  error?: string
  className?: string
}

export function AiPromptInput({ value = '', onChange, error, className }: AiPromptInputProps) {
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onChange?.(e.target.value)
  }

  return (
    <div className={cn('flex w-full flex-col items-center', className)}>
      <div className="relative w-full max-w-[618px]">
        <Textarea
          value={value}
          onChange={handleInputChange}
          placeholder={`e.g.) \n신제품 런칭을 위한 브랜드 인지도 향상이 목적입니다. 30대 직장인을 타겟으로 하며, 지하철역이나 버스정류장 등 대중교통 이용객이 많은 곳에 광고를 집행하고 싶습니다.`}
          className={cn(
            'h-[200px] w-full resize-none rounded-xl border bg-white px-3 py-3 text-sm leading-relaxed tracking-[-0.2px] transition-colors placeholder:whitespace-pre-line placeholder:text-neutral-400 focus-visible:ring-0 focus-visible:ring-offset-0 sm:h-[250px] sm:rounded-2xl sm:px-4 sm:py-4 sm:text-base sm:tracking-[-0.3px] md:h-[280px] lg:h-[300px] lg:rounded-[20px] lg:tracking-[-0.4px]',
            error
              ? 'border-red-500 focus:border-red-500 focus-visible:outline-none'
              : 'border-neutral-200 focus:border-neutral-800 focus-visible:outline-none'
          )}
        />
        {/* Character count display */}
        <div className="absolute right-2 bottom-2 text-xs text-gray-500 sm:right-3 sm:bottom-3 sm:text-sm lg:right-4 lg:bottom-4">
          {value.length}/500
        </div>
      </div>
      {/* Error message */}
      {error && <p className="mt-2 px-2 text-center text-xs text-red-600 sm:text-sm">{error}</p>}
    </div>
  )
}

export default AiPromptInput
