'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useOauthLinkCallback } from '@toktokhan-dev/react-web'
import { OauthCallback } from '@/components/SocialButton'

export const LinkCallback = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const returnUrl = searchParams.get('returnUrl')

  const result = useOauthLinkCallback<OauthCallback>({
    onSuccess: (res) => {
      console.log('Link login succeeded:', res)
      // TODO: API 호출하여 토큰 저장
      // mutateAsync({
      //   data: {
      //     code: res.code,
      //     type: res.state.type,
      //   },
      // }).then((res) => {
      //   // save token to client storage
      //   router.push(returnUrl || '/')
      // })
    },
    onFail: (res) => {
      console.error('Link login failed:', res)
      router.push('/admin/login')
    },
  })

  if (result.isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
          <p className="text-gray-600">로그인 처리 중...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen items-center justify-center">
      <div className="text-center">
        <button
          onClick={() => router.push(returnUrl || '/')}
          className="rounded bg-primary px-6 py-3 text-white hover:bg-primary/90"
        >
          로그인 성공 - 메인으로 이동
        </button>
      </div>
    </div>
  )
}
