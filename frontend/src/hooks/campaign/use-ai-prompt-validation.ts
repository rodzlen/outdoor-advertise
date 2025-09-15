'use client'

import { useMemo } from 'react'

interface ValidationResult {
  isValid: boolean
  errors: string[]
  warnings?: string[]
  characterCount: number
  isMinimumMet: boolean
  isMaximumExceeded: boolean
}

interface UseAiPromptValidationProps {
  prompt: string
  minLength?: number
  maxLength?: number
}

export function useAiPromptValidation({
  prompt,
  minLength = 10,
  maxLength = 500,
}: UseAiPromptValidationProps): ValidationResult {
  return useMemo(() => {
    const trimmedPrompt = prompt.trim()
    const characterCount = trimmedPrompt.length
    const isMinimumMet = characterCount >= minLength
    const isMaximumExceeded = characterCount > maxLength

    const errors: string[] = []
    const warnings: string[] = []

    // Character count validation
    if (characterCount === 0) {
      errors.push('AI 프롬프트를 입력해주세요')
    } else if (!isMinimumMet) {
      errors.push(`최소 ${minLength}자 이상 입력해주세요`)
    }

    if (isMaximumExceeded) {
      errors.push(`최대 ${maxLength}자까지 입력 가능합니다`)
    }

    // Content validation
    if (trimmedPrompt.length > 0) {
      // Check for excessive special characters
      const specialCharCount = (trimmedPrompt.match(/[^\w\s가-힣]/g) || []).length
      const specialCharRatio = specialCharCount / trimmedPrompt.length

      if (specialCharRatio > 0.5) {
        warnings.push('특수문자가 너무 많습니다. 읽기 쉬운 텍스트를 권장합니다')
      }

      // Check for repeated characters
      const repeatedChars = trimmedPrompt.match(/(.)\1{4,}/g)
      if (repeatedChars) {
        warnings.push('동일한 문자가 연속으로 반복되고 있습니다')
      }

      // Basic profanity check (simple word filter)
      const profanityWords = ['욕설', '비속어'] // This would be expanded with actual filter words
      const hasProfanity = profanityWords.some(word =>
        trimmedPrompt.toLowerCase().includes(word.toLowerCase())
      )

      if (hasProfanity) {
        errors.push('부적절한 내용이 포함되어 있습니다')
      }
    }

    // Provide helpful warnings for better prompts
    if (isMinimumMet && characterCount < 50) {
      warnings.push('더 구체적인 설명을 추가하면 더 좋은 AI 결과를 얻을 수 있습니다')
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings: warnings.length > 0 ? warnings : undefined,
      characterCount,
      isMinimumMet,
      isMaximumExceeded,
    }
  }, [prompt, minLength, maxLength])
}

// Utility function for real-time character count display
export function formatCharacterCount(current: number, max: number): string {
  return `${current}/${max}`
}

// Utility function to get character count color class
export function getCharacterCountColorClass(current: number, max: number, min: number): string {
  if (current === 0) {
    return 'text-gray-400'
  } else if (current < min) {
    return 'text-amber-500'
  } else if (current > max * 0.9) {
    return 'text-red-500'
  } else if (current >= min) {
    return 'text-green-600'
  }
  return 'text-gray-600'
}

// Export types for use in components
export type { ValidationResult, UseAiPromptValidationProps }