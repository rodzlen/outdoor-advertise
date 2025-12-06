'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useQueryClient } from '@tanstack/react-query'
import { Modal } from '../../core/modal'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ChevronRight } from 'lucide-react'
import {
  QUERY_KEY_USER_USER_API,
  useV1UsersMeRegisterPartialUpdateMutation,
} from '@/generated/swagger/UserUser/UserUser.query'
import { useModalStore } from '../../store/modal-store'
import { useAuth } from '@/hooks/use-auth'
import { formatPhoneNumber, extractPhoneNumbers } from '@/utils/phone-format'

// Zod 스키마 정의 - 추가 정보만 필요
const additionalInfoSchema = z.object({
  company: z
    .string()
    .min(1, '회사명을 입력해 주세요.')
    .min(2, '회사명은 2자 이상 입력해 주세요.')
    .max(255, '회사명은 255자 이하로 입력해 주세요.'),
  name: z
    .string()
    .min(1, '이름을 입력해 주세요.')
    .min(2, '이름은 2자 이상 입력해 주세요.')
    .max(255, '이름은 255자 이하로 입력해 주세요.'),
  phone: z
    .string()
    .min(1, '전화번호를 입력해 주세요.')
    .refine((phone) => {
      const numbers = extractPhoneNumbers(phone)
      return /^01[0-9]{8,9}$/.test(numbers)
    }, '올바른 전화번호 형식을 입력해 주세요.'),
})

type AdditionalInfoFormData = z.infer<typeof additionalInfoSchema>

interface AdditionalInfoModalProps {
  onSuccess?: () => void
}

export function AdditionalInfoModal({ onSuccess }: AdditionalInfoModalProps) {
  const [serverError, setServerError] = useState<string | null>(null)
  const { globalModals, closeAuthModals } = useModalStore()
  const queryClient = useQueryClient()
  const { refetch } = useAuth()

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
    reset,
  } = useForm<AdditionalInfoFormData>({
    resolver: zodResolver(additionalInfoSchema),
    mode: 'onChange',
    defaultValues: {
      company: '',
      name: '',
      phone: '',
    },
  })

  // 추가 정보 입력 Mutation
  const { mutateAsync: updateAdditionalInfo, isPending: isSubmitting } =
    useV1UsersMeRegisterPartialUpdateMutation({
      options: {
        onSuccess: async () => {
          // useAuth의 refetch 직접 호출로 최신 사용자 데이터 가져오기
          console.log('사용자 프로필 데이터 재조회 시작')
          await refetch()
          console.log('사용자 프로필 데이터 재조회 완료')

          closeAuthModals()
          reset()
          if (onSuccess) {
            onSuccess()
          }
        },
        onError: (error: any) => {
          console.error('추가 정보 입력 실패:', error)
          const message = error?.response?.data?.message || '추가 정보 입력에 실패했습니다.'
          setServerError(message)
        },
      },
    })

  const onSubmit = async (data: AdditionalInfoFormData) => {
    setServerError(null)

    try {
      await updateAdditionalInfo({
        data: {
          company_name: data.company,
          name: data.name,
          phone: extractPhoneNumbers(data.phone), // 숫자만 전송
        },
      })
    } catch (error) {
      // onError에서 처리됨
    }
  }

  const handleClose = () => {
    // 추가 정보 입력은 필수이므로 임의로 닫을 수 없도록 함
    return
  }

  return (
    <Modal
      open={globalModals.additionalInfo}
      onClose={handleClose}
      size="md"
      closeOnOverlayClick={false}
      closeOnEsc={false}
    >
      <Modal.Header showCloseButton={false}>추가 정보 입력</Modal.Header>

      <Modal.Body>
        <div className="mb-6 text-center text-neutral-500">
          서비스 이용을 위해 추가 정보를 입력해주세요
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="space-y-4">
            {/* 회사명 필드 */}
            <div>
              <Label
                htmlFor="company"
                className="mb-2 block text-base font-semibold text-neutral-800"
              >
                회사명
              </Label>
              <Input
                id="company"
                type="text"
                placeholder="회사명 입력"
                {...register('company')}
                className={`h-14 rounded-lg px-4 text-base placeholder:text-neutral-400 ${
                  errors.company
                    ? 'border-error focus:border-error focus:ring-[#dc0000]'
                    : 'border-neutral-200 focus:border-neutral-800 focus:ring-[#111111]'
                }`}
              />
              {errors.company && (
                <p className="text-error mt-2 px-1 text-[13px]">{errors.company.message}</p>
              )}
            </div>

            {/* 이름 필드 */}
            <div>
              <Label htmlFor="name" className="mb-2 block text-base font-semibold text-neutral-800">
                이름
              </Label>
              <Input
                id="name"
                type="text"
                placeholder="이름 입력"
                {...register('name')}
                className={`h-14 rounded-lg px-4 text-base placeholder:text-neutral-400 ${
                  errors.name
                    ? 'border-error focus:border-error focus:ring-[#dc0000]'
                    : 'border-neutral-200 focus:border-neutral-800 focus:ring-[#111111]'
                }`}
              />
              {errors.name && (
                <p className="text-error mt-2 px-1 text-[13px]">{errors.name.message}</p>
              )}
            </div>

            {/* 전화번호 필드 */}
            <div>
              <Label
                htmlFor="phone"
                className="mb-2 block text-base font-semibold text-neutral-800"
              >
                전화번호
              </Label>
              <Input
                id="phone"
                type="tel"
                placeholder="010-0000-0000"
                {...register('phone')}
                onChange={(e) => {
                  const formatted = formatPhoneNumber(e.target.value)
                  e.target.value = formatted
                  register('phone').onChange(e)
                }}
                maxLength={13}
                className={`h-14 rounded-lg px-4 text-base placeholder:text-neutral-400 ${
                  errors.phone
                    ? 'border-error focus:border-error focus:ring-[#dc0000]'
                    : 'border-neutral-200 focus:border-neutral-800 focus:ring-[#111111]'
                }`}
              />
              {errors.phone && (
                <p className="text-error mt-2 px-1 text-[13px]">{errors.phone.message}</p>
              )}
            </div>

            {/* 약관 동의 섹션 */}
            <div className="mt-6 border-t border-gray-100 pt-6">
              <p className="mb-4 text-sm text-gray-600">
                서비스 이용을 위해 다음 약관을 확인해주세요
              </p>
              <div className="space-y-3">
                <div className="flex items-center justify-between py-2">
                  <span className="text-sm text-gray-700">이용약관 (필수)</span>
                  <button
                    type="button"
                    onClick={() => window.open('/terms', '_blank')}
                    className="text-brand-primary hover:text-brand-primary-dark flex cursor-pointer items-center transition-colors"
                  >
                    <span className="text-sm">보기</span>
                    <ChevronRight className="ml-1 h-4 w-4" />
                  </button>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-sm text-gray-700">개인정보처리방침 (필수)</span>
                  <button
                    type="button"
                    onClick={() => window.open('/privacy', '_blank')}
                    className="text-brand-primary hover:text-brand-primary-dark flex cursor-pointer items-center transition-colors"
                  >
                    <span className="text-sm">보기</span>
                    <ChevronRight className="ml-1 h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {serverError && (
            <div className="border-error text-error rounded border bg-red-50 px-4 py-3 text-sm">
              {serverError}
            </div>
          )}

          <Button
            onClick={handleSubmit(onSubmit)}
            disabled={!isValid || isSubmitting}
            className={`h-12 w-full rounded-lg text-[16px] font-semibold transition-colors ${
              isValid && !isSubmitting
                ? 'bg-brand-primary hover:bg-brand-primary-dark active:bg-brand-primary-dark text-white'
                : 'cursor-not-allowed bg-neutral-100 text-neutral-400'
            }`}
          >
            {isSubmitting ? '저장 중...' : '위 내용에 동의하고 완료'}
          </Button>
        </form>
      </Modal.Body>
    </Modal>
  )
}
