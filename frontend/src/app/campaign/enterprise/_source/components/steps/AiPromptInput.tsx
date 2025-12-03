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
    <div className={cn('flex flex-col items-center w-full', className)}>
      <div className="relative w-full max-w-[618px]">
        <Textarea
          value={value}
          onChange={handleInputChange}
          placeholder={`e.g.) \n회신제품 런칭을 위한 브랜드 인지도 향상이 목적입니다. 20-30대 직장인을 타겟으로 하며, 지하철역이나 버스정류장 등 대중교통 이용객이 많은 곳에 광고를 집행하고 싶습니다. 깔끔하고 모던한 디자인을 선호합니다.`}
          className={cn(
            "w-full h-[200px] sm:h-[250px] md:h-[280px] lg:h-[300px] text-sm sm:text-base leading-relaxed border rounded-xl sm:rounded-2xl lg:rounded-[20px] px-3 sm:px-4 py-3 sm:py-4 resize-none placeholder:text-neutral-400 placeholder:whitespace-pre-line bg-white tracking-[-0.2px] sm:tracking-[-0.3px] lg:tracking-[-0.4px] transition-colors focus-visible:ring-0 focus-visible:ring-offset-0",
            error
              ? "border-red-500 focus:border-red-500 focus-visible:outline-none"
              : "border-neutral-200 focus:border-neutral-800 focus-visible:outline-none"
          )}
        />
        {/* Character count display */}
        <div className="absolute bottom-2 right-2 sm:bottom-3 sm:right-3 lg:bottom-4 lg:right-4 text-xs sm:text-sm text-gray-500">
          {value.length}/500
        </div>
      </div>
      {/* Error message */}
      {error && (
        <p className="mt-2 text-xs sm:text-sm text-red-600 px-2 text-center">{error}</p>
      )}
    </div>
  )
}

export default AiPromptInput