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
    <div className={cn('flex flex-col items-center', className)}>
      <div className="relative">
        <Textarea
          value={value}
          onChange={handleInputChange}
          placeholder={`e.g.) \n회신제품 런칭을 위한 브랜드 인지도 향상이 목적입니다. 20-30대 직장인을 타겟으로 하며, 지하철역이나 버스정류장 등 대중교통 이용객이 많은 곳에 광고를 집행하고 싶습니다. 깔끔하고 모던한 디자인을 선호합니다.`}
          className={cn(
            "w-[618px] h-[300px] text-[16px] leading-[1.5] border rounded-[20px] px-4 py-4 resize-none placeholder:text-[#999999] placeholder:whitespace-pre-line bg-white tracking-[-0.4px]",
            error
              ? "border-red-500 focus:border-red-500 focus:ring-1 focus:ring-red-500"
              : "border-[#e5e5ec] focus:border-[#111111] focus:ring-1 focus:ring-[#111111]"
          )}
        />
        {/* Character count display */}
        <div className="absolute bottom-4 right-4 text-sm text-gray-500">
          {value.length}/500
        </div>
      </div>
      {/* Error message */}
      {error && (
        <p className="mt-2 text-sm text-red-600">{error}</p>
      )}
    </div>
  )
}

export default AiPromptInput