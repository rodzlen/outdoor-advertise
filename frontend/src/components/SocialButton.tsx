'use client'

import { useSearchParams } from 'next/navigation'
import {
  Apple,
  AppleButton,
  AppleIconButton,
  Facebook,
  FacebookButton,
  FacebookIconButton,
  GOOGLE_AUTH_SCOPE,
  Google,
  GoogleButton,
  GoogleIconButton,
  Kakao,
  KakaoButton,
  KakaoIconButton,
  Naver,
  NaverButton,
  NaverIconButton,
  useOauthPopupListener,
} from '@toktokhan-dev/react-web'

import { ENV } from '@/configs/env'

const kakao = new Kakao(ENV.KAKAO_CLIENT_ID)
const naver = new Naver(ENV.NAVER_CLIENT_ID)
const google = new Google(ENV.GOOGLE_CLIENT_ID)
const facebook = new Facebook(ENV.FACEBOOK_CLIENT_ID)
const apple = new Apple(ENV.APPLE_CLIENT_ID)

export interface OauthCallback {
  code: string
  state: {
    returnUrl: string
    type: 'kakao' | 'naver' | 'google' | 'facebook' | 'apple'
  }
}

export const SocialButton = () => {
  const searchParams = useSearchParams()
  const returnUrl = searchParams.get('returnUrl')

  useOauthPopupListener<OauthCallback>({
    onSuccess: (res) => {
      console.log('Social login success:', res)
      // TODO: API 호출하여 토큰 저장
      // if (!res?.code || !res.state) return
      // mutateAsync({
      //   data: {
      //     code: res.code,
      //     type: res.state.type,
      //   },
      // }).then((res) => {
      //   // save token to client storage
      // })
    },
    onFail: () => {
      console.error('Social login failed')
    },
  })

  return (
    <div className="space-y-4">
      {/* 버튼 형태 */}
      <div className="flex flex-wrap gap-4">
        <KakaoButton
          onClick={() =>
            kakao.loginToLink({
              redirect_uri: `${window.origin}/social/callback`,
              state: {
                returnUrl: returnUrl || '/',
                type: 'kakao',
              },
            })
          }
        />
        <NaverButton
          onClick={() =>
            naver.loginToLink({
              redirect_uri: `${window.origin}/social/callback`,
              state: {
                returnUrl: returnUrl || '/',
                type: 'naver',
              },
            })
          }
        />
        <GoogleButton
          onClick={() =>
            google.loginToLink({
              redirect_uri: `${window.origin}/social/callback`,
              scope: [GOOGLE_AUTH_SCOPE.email, GOOGLE_AUTH_SCOPE.profile],
              state: {
                returnUrl: returnUrl || '/',
                type: 'google',
              },
            })
          }
        />
        <FacebookButton
          onClick={() =>
            facebook.loginToLink({
              redirect_uri: `${window.origin}/social/callback`,
              state: {
                returnUrl: returnUrl || '/',
                type: 'facebook',
              },
            })
          }
        />
        <AppleButton
          onClick={() =>
            apple.loginToLink({
              redirect_uri: `${window.origin}/social/callback`,
              state: {
                returnUrl: returnUrl || '/',
                type: 'apple',
              },
            })
          }
        />
      </div>

      {/* 아이콘 형태 (팝업 방식) */}
      <div className="flex flex-wrap gap-4">
        <KakaoIconButton
          onClick={() =>
            kakao.loginToPopup({
              redirect_uri: `${window.origin}/social/callback`,
              state: {
                returnUrl: returnUrl || '/login',
                type: 'kakao',
              },
            })
          }
        />
        <NaverIconButton
          onClick={() =>
            naver.loginToPopup({
              redirect_uri: `${window.origin}/social/callback`,
              state: {
                returnUrl: returnUrl || '/login',
                type: 'naver',
              },
            })
          }
        />
        <GoogleIconButton
          onClick={() =>
            google.loginToPopup({
              redirect_uri: `${window.origin}/social/callback`,
              scope: [GOOGLE_AUTH_SCOPE.email, GOOGLE_AUTH_SCOPE.profile],
              state: {
                returnUrl: returnUrl || '/login',
                type: 'google',
              },
            })
          }
        />
        <FacebookIconButton
          onClick={() =>
            facebook.loginToPopup({
              redirect_uri: `${window.origin}/social/callback`,
              state: {
                returnUrl: returnUrl || '/login',
                type: 'facebook',
              },
            })
          }
        />
        <AppleIconButton
          onClick={() =>
            apple.loginToPopup({
              redirect_uri: `${window.origin}/social/callback`,
              state: {
                returnUrl: returnUrl || '/login',
                type: 'apple',
              },
            })
          }
        />
      </div>
    </div>
  )
}
