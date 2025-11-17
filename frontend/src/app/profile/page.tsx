'use client'

import { useState, useEffect } from 'react'
import { ChevronRight } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal-v2/core/modal'
import { ConfirmModal } from '@/components/ui/modal-v2/variants/confirm-modal'
import { useAuth } from '@/hooks/use-auth'
import { AuthService } from '@/services/auth.service'
import { useV1UsersMeDeleteDestroyMutation } from '@/generated/swagger/UserUser/UserUser.query'
import { formatPhoneNumber, extractPhoneNumbers } from '@/utils/phone-format'
import { useNotification } from '@/app/(admin)/admin/_components/notification'

// Zod 스키마 정의
const profileSchema = z.object({
  company: z.string().min(1, '회사명을 입력해주세요').max(100, '회사명은 100자 이내로 입력해주세요'),
  name: z.string().min(1, '이름을 입력해주세요').max(50, '이름은 50자 이내로 입력해주세요'),
  phone: z.string()
    .refine((phone) => {
      if (!phone) return true // 빈 값 허용
      const numbers = extractPhoneNumbers(phone)
      return /^01[0-9]{8,9}$/.test(numbers)
    }, '올바른 전화번호 형식이 아닙니다 (010-0000-0000)')
    .optional(),
  email: z.string().email('올바른 이메일 형식이 아닙니다')
})

const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, '현재 비밀번호를 입력해주세요'),
  newPassword: z.string()
    .min(1, '비밀번호를 입력해 주세요.')
    .min(8, '비밀번호는 8자 이상 입력해 주세요.')
    .regex(/^(?=.*[a-zA-Z])(?=.*[0-9])(?=.*[!@#$%^&*])/, '영문, 숫자, 특수문자를 포함해 주세요.'),
  confirmPassword: z.string().min(1, '새 비밀번호를 다시 입력해주세요')
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: '새 비밀번호가 일치하지 않습니다',
  path: ['confirmPassword'],
})

// TypeScript 타입 추론
type ProfileFormData = z.infer<typeof profileSchema>
type PasswordChangeFormData = z.infer<typeof passwordChangeSchema>

export default function ProfilePage() {
  const router = useRouter()
  const { user, isLoading, isAuthenticated, updateUser, changePassword } = useAuth()
  const { addNotification } = useNotification()
  const [showPasswordDialog, setShowPasswordDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [isEditing, setIsEditing] = useState(false)

  // 회원 탈퇴 Mutation
  const { mutateAsync: deleteAccountMutation } = useV1UsersMeDeleteDestroyMutation()

  // Profile Form with React Hook Form
  const {
    register: registerProfile,
    handleSubmit: handleSubmitProfile,
    reset: resetProfile,
    formState: { errors: profileErrors, isSubmitting: isSaving }
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    mode: 'onChange', // 실시간 유효성 검사 활성화
    defaultValues: {
      company: '',
      name: '',
      phone: '',
      email: ''
    }
  })

  // Password Form with React Hook Form
  const {
    register: registerPassword,
    handleSubmit: handleSubmitPassword,
    reset: resetPassword,
    formState: { errors: passwordErrors, isSubmitting: isChangingPassword }
  } = useForm<PasswordChangeFormData>({
    resolver: zodResolver(passwordChangeSchema),
    mode: 'onChange' // 실시간 유효성 검사 활성화
  })

  // 사용자 정보가 변경되면 form 업데이트
  useEffect(() => {
    if (user) {
      resetProfile({
        company: user.company || '',
        name: user.name || '',
        phone: user.phone ? formatPhoneNumber(user.phone) : '', // 기존 전화번호도 포매팅
        email: user.email || ''
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])

  // 로그인되지 않은 경우 리다이렉트
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/')
    }
  }, [isLoading, isAuthenticated, router])

  // 로딩 중일 때 표시
  if (isLoading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-gray-500">로딩 중...</div>
      </div>
    )
  }

  // 유저 정보가 없을 때 (보안상 필요)
  if (!user) {
    return null
  }

  // 실제 사용자 데이터 사용
  const userData = {
    company: user.company || '',
    name: user.name,
    phone: user.phone || '',
    email: user.email,
    password: '***********'
  }

  // 소셜 로그인 타입 가져오기
  const socialLoginType = typeof window !== 'undefined' ? localStorage.getItem('socialLoginType') : null

  // 수정 모드 토글
  const handleEditToggle = () => {
    if (isEditing) {
      // 취소 시 원래 데이터로 복원
      resetProfile({
        company: user.company || '',
        name: user.name || '',
        phone: user.phone ? formatPhoneNumber(user.phone) : '',
        email: user.email || ''
      })
    }
    setIsEditing(!isEditing)
  }

  // 프로필 저장 처리
  const onSubmitProfile = async (data: ProfileFormData) => {
    try {
      // 전화번호는 숫자만 전송
      const updateData = {
        ...data,
        phone: data.phone ? extractPhoneNumbers(data.phone) : ''
      }
      
      const result = await updateUser(updateData)
      if (result?.success) {
        setIsEditing(false)
        // 성공 알림
        addNotification({
          type: 'success',
          title: '프로필 수정 완료',
          message: '프로필 정보가 성공적으로 수정되었습니다.'
        })
      } else {
        // 에러 처리
        addNotification({
          type: 'error',
          title: '프로필 수정 실패',
          message: result?.error || '프로필 수정에 실패했습니다.'
        })
      }
    } catch (error) {
      console.error('Save error:', error)
      addNotification({
        type: 'error',
        title: '오류 발생',
        message: '프로필 수정 중 오류가 발생했습니다.'
      })
    }
  }

  // 비밀번호 변경 처리
  const onSubmitPasswordChange = async (data: PasswordChangeFormData) => {
    try {
      if (changePassword) {
        const result = await changePassword({
          currentPassword: data.currentPassword,
          newPassword: data.newPassword,
        })

        if (result?.success) {
          // 성공 시 다이얼로그 닫기 및 폼 초기화
          setShowPasswordDialog(false)
          resetPassword()
          // 성공 알림
          addNotification({
            type: 'success',
            title: '비밀번호 변경 완료',
            message: '비밀번호가 성공적으로 변경되었습니다.'
          })
        } else {
          // 에러 처리 - useAuth에서 이미 파싱된 에러 메시지 사용
          addNotification({
            type: 'error',
            title: '비밀번호 변경 실패',
            message: result?.error || '비밀번호 변경에 실패했습니다.'
          })
        }
      }
    } catch (error: any) {
      console.error('Password change error:', error)
      
      addNotification({
        type: 'error',
        title: '비밀번호 변경 실패',
        message: '비밀번호 변경 중 오류가 발생했습니다.'
      })
    }
  }

  const handleLogout = async () => {
    try {
      await AuthService.logout()
      
      // 로그아웃 성공 알림
      addNotification({
        type: 'success',
        title: '로그아웃 완료',
        message: '로그아웃이 완료되었습니다.'
      })
      
      // 약간의 딜레이 후 리다이렉트 (알림 표시 시간)
      setTimeout(() => {
        window.location.href = '/'
      }, 1000)
    } catch (error) {
      console.error('Logout error:', error)
      addNotification({
        type: 'error',
        title: '로그아웃 실패',
        message: '로그아웃 중 오류가 발생했습니다.'
      })
    }
  }

  const handleDeleteAccount = async () => {
    try {
      // 회원 탈퇴 API 호출
      await deleteAccountMutation({})

      // 성공 시 로그아웃 처리
      await AuthService.logout()

      // 모달 닫기
      setShowDeleteDialog(false)

      // 성공 알림
      addNotification({
        type: 'success',
        title: '회원 탈퇴 완료',
        message: '회원 탈퇴가 완료되었습니다.'
      })

      // 홈으로 리다이렉트 (약간의 딜레이 후)
      setTimeout(() => {
        window.location.href = '/'
      }, 1500)
    } catch (error: any) {
      console.error('Delete account error:', error)
      const errorMessage = error?.response?.data?.message || '회원 탈퇴에 실패했습니다.'
      addNotification({
        type: 'error',
        title: '회원 탈퇴 실패',
        message: errorMessage
      })
      setShowDeleteDialog(false)
    }
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-[1920px] mx-auto flex justify-center">
        <div className="w-full max-w-[960px] px-4 sm:px-8 py-16 md:py-24 lg:py-36">
          {/* 내 프로필 관리 섹션 */}
          <section className="mb-12 md:mb-20">
            <div className="flex items-center justify-between mb-8 md:mb-12">
              <h2 className="text-xl md:text-2xl font-semibold text-neutral-800">
                내 프로필 관리
              </h2>
              {!isEditing ? (
                <Button
                  onClick={handleEditToggle}
                  className="h-10 px-4 bg-neutral-800 text-white text-sm font-medium rounded-lg"
                >
                  수정하기
                </Button>
              ) : (
                <div className="flex gap-2">
                  <Button
                    onClick={handleEditToggle}
                    variant="outline"
                    className="h-10 px-4 border-neutral-200 hover:bg-neutral-50 text-sm font-medium rounded-lg"
                    disabled={isSaving}
                  >
                    취소
                  </Button>
                  <Button
                    onClick={handleSubmitProfile(onSubmitProfile)}
                    className="h-10 px-4 bg-neutral-800 text-white text-sm font-medium rounded-lg"
                    disabled={isSaving}
                  >
                    {isSaving ? '저장 중...' : '저장'}
                  </Button>
                </div>
              )}
            </div>

            <form className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-x-12 md:gap-y-8">
              {/* 회사명 필드 */}
              <div className="space-y-2">
                <Label className="text-base font-semibold text-neutral-800">
                  회사명
                </Label>
                <Input
                  type="text"
                  {...registerProfile('company')}
                  className={`h-12 md:h-14 text-base text-neutral-800 focus:ring-[#111111]/20 ${
                    isEditing ? 'bg-white border-neutral-800' : 'bg-neutral-50 border-neutral-200'
                  } ${profileErrors.company ? 'border-red-500' : ''}`}
                  readOnly={!isEditing}
                />
                {profileErrors.company && isEditing && (
                  <p className="text-sm text-red-500 mt-1">{profileErrors.company.message}</p>
                )}
              </div>

              {/* 이름 필드 */}
              <div className="space-y-2">
                <Label className="text-base font-semibold text-neutral-800">
                  이름
                </Label>
                <Input
                  type="text"
                  {...registerProfile('name')}
                  className={`h-12 md:h-14 text-base text-neutral-800 focus:border-neutral-800 focus:ring-[#111111]/20 ${
                    isEditing ? 'bg-white border-neutral-800' : 'bg-neutral-50 border-neutral-200'
                  } ${profileErrors.name ? 'border-red-500' : ''}`}
                  readOnly={!isEditing}
                />
                {profileErrors.name && isEditing && (
                  <p className="text-sm text-red-500 mt-1">{profileErrors.name.message}</p>
                )}
              </div>

              {/* 전화번호 필드 */}
              <div className="space-y-2">
                <Label className="text-base font-semibold text-neutral-800">
                  전화번호
                </Label>
                <Input
                  type="tel"
                  {...registerProfile('phone')}
                  onChange={(e) => {
                    if (isEditing) {
                      const formatted = formatPhoneNumber(e.target.value)
                      e.target.value = formatted
                      registerProfile('phone').onChange(e)
                    }
                  }}
                  maxLength={13}
                  className={`h-12 md:h-14 text-base text-neutral-800 focus:border-success focus:ring-[#111111]/20 ${
                    isEditing ? 'bg-white border-neutral-800' : 'bg-neutral-50 border-neutral-200'
                  } ${profileErrors.phone ? 'border-red-500' : ''}`}
                  readOnly={!isEditing}
                  placeholder="010-0000-0000"
                />
                {profileErrors.phone && isEditing && (
                  <p className="text-sm text-red-500 mt-1">{profileErrors.phone.message}</p>
                )}
              </div>

              {/* 아이디(이메일) 필드 - 수정 불가 */}
              <div className="space-y-2">
                <Label className="text-base font-semibold text-neutral-800">
                  아이디(이메일)
                </Label>
                <Input
                  type="email"
                  value={userData.email}
                  className="h-12 md:h-14 bg-neutral-50 border-neutral-200 text-base text-neutral-400 focus:border-neutral-800 focus:ring-[#111111]/20"
                  readOnly
                  title="이메일은 수정할 수 없습니다"
                />
              </div>

              {/* 비밀번호 필드 - 소셜로그인 사용자에게는 숨김 */}
              {!socialLoginType && (
                <div className="space-y-2 md:col-span-2">
                  <Label className="text-base font-semibold text-neutral-800">
                    비밀번호
                  </Label>
                  <div className="flex gap-3 items-center">
                    <Input
                      type="password"
                      value={userData.password}
                      className="h-12 md:h-14 bg-neutral-50 border-neutral-200 text-base text-neutral-800 max-w-[324px] focus:border-success focus:ring-[#111111]/20"
                      readOnly
                    />
                    <Button
                      type="button"
                      variant="outline"
                      className="h-12 md:h-14 px-6 border-neutral-200 text-base text-neutral-600 hover:bg-neutral-50 hover:border-neutral-800 hover:text-neutral-800 transition-colors"
                      onClick={() => {
                        setShowPasswordDialog(true)
                        resetPassword()
                      }}
                    >
                      재설정
                    </Button>
                  </div>
                </div>
              )}
            </form>
          </section>

          {/* 구분선 */}
          <div className="h-px bg-neutral-100 mb-8 md:mb-12" />

          {/* 계정 관리 섹션 */}
          <section>
            <h2 className="text-xl md:text-2xl font-semibold text-neutral-800 mb-8 md:mb-12">
              계정 관리
            </h2>

            <div className="space-y-2">
              {/* 로그아웃 */}
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-between py-4 px-4 group hover:bg-neutral-50 rounded-lg transition-all duration-200"
              >
                <span className="text-base text-neutral-800 group-hover:text-neutral-800 transition-colors">
                  로그아웃
                </span>
                <ChevronRight className="w-5 h-5 md:w-6 md:h-6 text-neutral-400 group-hover:text-success transition-all duration-200 group-hover:translate-x-1" />
              </button>

              {/* 회원 탈퇴 */}
              <button
                onClick={() => setShowDeleteDialog(true)}
                className="w-full flex items-center justify-between py-4 px-4 group hover:bg-red-50 rounded-lg transition-all duration-200"
              >
                <span className="text-base text-neutral-800 group-hover:text-red-600 transition-colors">
                  회원 탈퇴
                </span>
                <ChevronRight className="w-5 h-5 md:w-6 md:h-6 text-neutral-400 group-hover:text-red-600 transition-all duration-200 group-hover:translate-x-1" />
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* 비밀번호 변경 다이얼로그 */}
      <Modal
        open={showPasswordDialog}
        onClose={() => {
          setShowPasswordDialog(false)
          resetPassword()
        }}
        size="md"
        closeOnOverlayClick={!isChangingPassword}
        closeOnEsc={!isChangingPassword}
      >
        <Modal.Header>비밀번호 변경</Modal.Header>
        <Modal.Description className="text-center mb-6 text-neutral-500">
          안전한 새 비밀번호를 입력해주세요
        </Modal.Description>
        <Modal.Body>
          <form onSubmit={handleSubmitPassword(onSubmitPasswordChange)} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="current-password" className="text-base font-medium text-neutral-800">
                현재 비밀번호
              </Label>
              <Input
                id="current-password"
                type="password"
                {...registerPassword('currentPassword')}
                className={`h-12 bg-neutral-50 border-neutral-200 focus:border-success focus:ring-[#098200]/20 ${
                  passwordErrors.currentPassword ? 'border-red-500' : ''
                }`}
                placeholder="현재 비밀번호를 입력하세요"
              />
              {passwordErrors.currentPassword && (
                <p className="text-sm text-red-500 mt-1">{passwordErrors.currentPassword.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-password" className="text-base font-medium text-neutral-800">
                새 비밀번호
              </Label>
              <Input
                id="new-password"
                type="password"
                {...registerPassword('newPassword')}
                className={`h-12 bg-neutral-50 border-neutral-200 focus:border-success focus:ring-[#098200]/20 ${
                  passwordErrors.newPassword ? 'border-red-500' : ''
                }`}
                placeholder="새 비밀번호를 입력하세요"
              />
              {passwordErrors.newPassword && (
                <p className="text-sm text-red-500 mt-1">{passwordErrors.newPassword.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password" className="text-base font-medium text-neutral-800">
                새 비밀번호 확인
              </Label>
              <Input
                id="confirm-password"
                type="password"
                {...registerPassword('confirmPassword')}
                className={`h-12 bg-neutral-50 border-neutral-200 focus:border-success focus:ring-[#098200]/20 ${
                  passwordErrors.confirmPassword ? 'border-red-500' : ''
                }`}
                placeholder="새 비밀번호를 다시 입력하세요"
              />
              {passwordErrors.confirmPassword && (
                <p className="text-sm text-red-500 mt-1">{passwordErrors.confirmPassword.message}</p>
              )}
            </div>
          </form>
        </Modal.Body>
        <Modal.Footer>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setShowPasswordDialog(false)
              resetPassword()
            }}
            className="h-12 px-6 border-neutral-200 hover:bg-neutral-50"
            disabled={isChangingPassword}
          >
            취소
          </Button>
          <Button
            onClick={handleSubmitPassword(onSubmitPasswordChange)}
            className="h-12 px-6 bg-neutral-800 text-white"
            disabled={isChangingPassword}
          >
            {isChangingPassword ? '변경 중...' : '변경하기'}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* 회원 탈퇴 다이얼로그 */}
      <ConfirmModal
        open={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        title="회원 탈퇴하시겠습니까?"
        message={
          <span className="text-error">
            회원 탈퇴 시 모든 캠페인 리스트가 삭제되며,
            <br />
            계정 복구가 불가능합니다.
          </span>
        }
        confirmText="네"
        cancelText="아니오"
        onConfirm={handleDeleteAccount}
        variant="danger"
      />
    </div>
  )
}
