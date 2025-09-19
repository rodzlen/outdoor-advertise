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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useAuth } from '@/hooks/use-auth'

// Zod 스키마 정의
const profileSchema = z.object({
  company: z.string().min(1, '회사명을 입력해주세요').max(100, '회사명은 100자 이내로 입력해주세요'),
  name: z.string().min(1, '이름을 입력해주세요').max(50, '이름은 50자 이내로 입력해주세요'),
  phone: z.string()
    .regex(/^010-\d{4}-\d{4}$/, '올바른 전화번호 형식이 아닙니다 (010-0000-0000)')
    .optional()
    .or(z.literal('')),
  email: z.string().email('올바른 이메일 형식이 아닙니다')
})

const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, '현재 비밀번호를 입력해주세요'),
  newPassword: z.string()
    .min(8, '비밀번호는 최소 8자 이상이어야 합니다')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, '비밀번호는 대문자, 소문자, 숫자를 포함해야 합니다'),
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
  const [showPasswordDialog, setShowPasswordDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [isEditing, setIsEditing] = useState(false)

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
        phone: user.phone || '',
        email: user.email || ''
      })
    }
  }, [user, resetProfile])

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

  // 수정 모드 토글
  const handleEditToggle = () => {
    if (isEditing) {
      // 취소 시 원래 데이터로 복원
      resetProfile({
        company: user.company || '',
        name: user.name || '',
        phone: user.phone || '',
        email: user.email || ''
      })
    }
    setIsEditing(!isEditing)
  }

  // 프로필 저장 처리
  const onSubmitProfile = async (data: ProfileFormData) => {
    try {
      const result = await updateUser(data)
      if (result?.success) {
        setIsEditing(false)
        // 성공 메시지 표시 가능
      } else {
        // 에러 처리
        console.error('Update failed:', result?.error)
      }
    } catch (error) {
      console.error('Save error:', error)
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
          // 성공 메시지를 표시하고 싶다면 여기에 추가
          alert('비밀번호가 성공적으로 변경되었습니다.')
        } else {
          // 에러 처리 - 실제로는 toast나 다른 에러 표시 방법 사용
          alert(result?.error || '비밀번호 변경에 실패했습니다.')
        }
      }
    } catch (error) {
      console.error('Password change error:', error)
      alert('비밀번호 변경 중 오류가 발생했습니다.')
    }
  }

  const handleLogout = async () => {
    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
      })
      if (response.ok) {
        window.location.href = '/'
      }
    } catch (error) {
      console.error('Logout error:', error)
    }
  }

  const handleDeleteAccount = async () => {
    // API 호출 로직
    setShowDeleteDialog(false)
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-[1920px] mx-auto flex justify-center">
        <div className="w-full max-w-[960px] px-4 sm:px-8 py-16 md:py-24 lg:py-36">
          {/* 내 프로필 관리 섹션 */}
          <section className="mb-12 md:mb-20">
            <div className="flex items-center justify-between mb-8 md:mb-12">
              <h2 className="text-xl md:text-2xl font-semibold text-[#111111]">
                내 프로필 관리
              </h2>
              {!isEditing ? (
                <Button
                  onClick={handleEditToggle}
                  className="h-10 px-4 bg-[#111111] text-white text-sm font-medium rounded-lg"
                >
                  수정하기
                </Button>
              ) : (
                <div className="flex gap-2">
                  <Button
                    onClick={handleEditToggle}
                    variant="outline"
                    className="h-10 px-4 border-[#e5e5ec] hover:bg-[#f7f7fb] text-sm font-medium rounded-lg"
                    disabled={isSaving}
                  >
                    취소
                  </Button>
                  <Button
                    onClick={handleSubmitProfile(onSubmitProfile)}
                    className="h-10 px-4 bg-[#111111] text-white text-sm font-medium rounded-lg"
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
                <Label className="text-base font-semibold text-[#111111]">
                  회사명
                </Label>
                <Input
                  type="text"
                  {...registerProfile('company')}
                  className={`h-12 md:h-14 text-base text-[#111111] focus:ring-[#111111]/20 ${
                    isEditing ? 'bg-white border-[#111111]' : 'bg-[#f7f7fb] border-[#e5e5ec]'
                  } ${profileErrors.company ? 'border-red-500' : ''}`}
                  readOnly={!isEditing}
                />
                {profileErrors.company && isEditing && (
                  <p className="text-sm text-red-500 mt-1">{profileErrors.company.message}</p>
                )}
              </div>

              {/* 이름 필드 */}
              <div className="space-y-2">
                <Label className="text-base font-semibold text-[#111111]">
                  이름
                </Label>
                <Input
                  type="text"
                  {...registerProfile('name')}
                  className={`h-12 md:h-14 text-base text-[#111111] focus:border-[#111111] focus:ring-[#111111]/20 ${
                    isEditing ? 'bg-white border-[#111111]' : 'bg-[#f7f7fb] border-[#e5e5ec]'
                  } ${profileErrors.name ? 'border-red-500' : ''}`}
                  readOnly={!isEditing}
                />
                {profileErrors.name && isEditing && (
                  <p className="text-sm text-red-500 mt-1">{profileErrors.name.message}</p>
                )}
              </div>

              {/* 전화번호 필드 */}
              <div className="space-y-2">
                <Label className="text-base font-semibold text-[#111111]">
                  전화번호
                </Label>
                <Input
                  type="tel"
                  {...registerProfile('phone')}
                  className={`h-12 md:h-14 text-base text-[#111111] focus:border-[#098200] focus:ring-[#111111]/20 ${
                    isEditing ? 'bg-white border-[#111111]' : 'bg-[#f7f7fb] border-[#e5e5ec]'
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
                <Label className="text-base font-semibold text-[#111111]">
                  아이디(이메일)
                </Label>
                <Input
                  type="email"
                  value={userData.email}
                  className="h-12 md:h-14 bg-[#f7f7fb] border-[#e5e5ec] text-base text-[#999999] focus:border-[#111111] focus:ring-[#111111]/20"
                  readOnly
                  title="이메일은 수정할 수 없습니다"
                />
              </div>

              {/* 비밀번호 필드 */}
              <div className="space-y-2 md:col-span-2">
                <Label className="text-base font-semibold text-[#111111]">
                  비밀번호
                </Label>
                <div className="flex gap-3 items-center">
                  <Input
                    type="password"
                    value={userData.password}
                    className="h-12 md:h-14 bg-[#f7f7fb] border-[#e5e5ec] text-base text-[#111111] max-w-[324px] focus:border-[#098200] focus:ring-[#111111]/20"
                    readOnly
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="h-12 md:h-14 px-6 border-[#e5e5ec] text-base text-[#555555] hover:bg-[#f7f7fb] hover:border-[#111111] hover:text-[#111111] transition-colors"
                    onClick={() => {
                      setShowPasswordDialog(true)
                      resetPassword()
                    }}
                  >
                    재설정
                  </Button>
                </div>
              </div>
            </form>
          </section>

          {/* 구분선 */}
          <div className="h-px bg-[#f1f1f5] mb-8 md:mb-12" />

          {/* 계정 관리 섹션 */}
          <section>
            <h2 className="text-xl md:text-2xl font-semibold text-[#111111] mb-8 md:mb-12">
              계정 관리
            </h2>

            <div className="space-y-2">
              {/* 로그아웃 */}
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-between py-4 px-4 group hover:bg-[#f7f7fb] rounded-lg transition-all duration-200"
              >
                <span className="text-base text-[#111111] group-hover:text-[#111111] transition-colors">
                  로그아웃
                </span>
                <ChevronRight className="w-5 h-5 md:w-6 md:h-6 text-[#999999] group-hover:text-[#098200] transition-all duration-200 group-hover:translate-x-1" />
              </button>

              {/* 회원 탈퇴 */}
              <button
                onClick={() => setShowDeleteDialog(true)}
                className="w-full flex items-center justify-between py-4 px-4 group hover:bg-red-50 rounded-lg transition-all duration-200"
              >
                <span className="text-base text-[#111111] group-hover:text-red-600 transition-colors">
                  회원 탈퇴
                </span>
                <ChevronRight className="w-5 h-5 md:w-6 md:h-6 text-[#999999] group-hover:text-red-600 transition-all duration-200 group-hover:translate-x-1" />
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* 비밀번호 변경 다이얼로그 */}
      <Dialog open={showPasswordDialog} onOpenChange={setShowPasswordDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold">비밀번호 변경</DialogTitle>
            <DialogDescription className="text-[#767676] mt-2">
              안전한 새 비밀번호를 입력해주세요
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitPassword(onSubmitPasswordChange)} className="space-y-5 py-6">
            <div className="space-y-2">
              <Label htmlFor="current-password" className="text-base font-medium text-[#111111]">
                현재 비밀번호
              </Label>
              <Input
                id="current-password"
                type="password"
                {...registerPassword('currentPassword')}
                className={`h-12 bg-[#f7f7fb] border-[#e5e5ec] focus:border-[#098200] focus:ring-[#098200]/20 ${
                  passwordErrors.currentPassword ? 'border-red-500' : ''
                }`}
                placeholder="현재 비밀번호를 입력하세요"
              />
              {passwordErrors.currentPassword && (
                <p className="text-sm text-red-500 mt-1">{passwordErrors.currentPassword.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-password" className="text-base font-medium text-[#111111]">
                새 비밀번호
              </Label>
              <Input
                id="new-password"
                type="password"
                {...registerPassword('newPassword')}
                className={`h-12 bg-[#f7f7fb] border-[#e5e5ec] focus:border-[#098200] focus:ring-[#098200]/20 ${
                  passwordErrors.newPassword ? 'border-red-500' : ''
                }`}
                placeholder="새 비밀번호를 입력하세요"
              />
              {passwordErrors.newPassword && (
                <p className="text-sm text-red-500 mt-1">{passwordErrors.newPassword.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password" className="text-base font-medium text-[#111111]">
                새 비밀번호 확인
              </Label>
              <Input
                id="confirm-password"
                type="password"
                {...registerPassword('confirmPassword')}
                className={`h-12 bg-[#f7f7fb] border-[#e5e5ec] focus:border-[#098200] focus:ring-[#098200]/20 ${
                  passwordErrors.confirmPassword ? 'border-red-500' : ''
                }`}
                placeholder="새 비밀번호를 다시 입력하세요"
              />
              {passwordErrors.confirmPassword && (
                <p className="text-sm text-red-500 mt-1">{passwordErrors.confirmPassword.message}</p>
              )}
            </div>
            <DialogFooter className="gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowPasswordDialog(false)
                  resetPassword()
                }}
                className="h-12 px-6 border-[#e5e5ec] hover:bg-[#f7f7fb]"
                disabled={isChangingPassword}
              >
                취소
              </Button>
              <Button
                type="submit"
                className="h-12 px-6 bg-[#111111] text-white"
                disabled={isChangingPassword}
              >
                {isChangingPassword ? '변경 중...' : '변경하기'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 회원 탈퇴 다이얼로그 */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent className="w-[420px] rounded-3xl p-0 border-0">
          <div className="pt-16 pb-6 px-10 text-center">
            <DialogTitle className="text-base font-semibold text-black mb-2.5">
              회원 탈퇴하시겠습니까?
            </DialogTitle>
            <DialogDescription className="text-sm text-[#dc0000] leading-[1.5]">
              <span className="block">회원 탈퇴 시 모든 캠페인 리스트가 삭제되며,</span>
              <span className="block">계정 복구가 불가능합니다.</span>
            </DialogDescription>
          </div>
          <div className="flex items-center justify-center gap-3.5 px-0 py-6">
            <Button
              onClick={handleDeleteAccount}
              className="h-12 w-[120px] bg-[#f7f7fb] hover:bg-gray-100 text-[#555555] rounded-full text-base font-medium border-0"
            >
              네
            </Button>
            <Button
              onClick={() => setShowDeleteDialog(false)}
              className="h-12 w-[120px] bg-[#111111] hover:bg-gray-800 text-white rounded-full text-base font-medium border-0"
            >
              아니오
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}