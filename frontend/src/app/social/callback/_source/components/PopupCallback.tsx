import { useOauthPopupCallback } from '@toktokhan-dev/react-web'
import { OauthCallback } from '@/components/SocialButton'

export const PopupCallback = () => {
  useOauthPopupCallback<OauthCallback>({
    onSuccess: (res) => {
      console.log('Popup login succeeded:', res)
      // TODO: API 호출 및 토큰 처리 후 팝업 닫기
      // res?.closePopup({
      //   code: res.code,
      //   state: res.state
      // })
    },
    onFail: (res) => {
      console.error('Popup login failed:', res)
      // res?.closePopup()
    },
  })

  return (
    <div className="flex h-screen items-center justify-center">
      <div className="text-center">
        <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
        <p className="text-gray-600">로그인 처리 중...</p>
      </div>
    </div>
  )
}
