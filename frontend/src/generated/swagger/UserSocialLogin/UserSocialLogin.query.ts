export const userSocialLoginApi = new UserSocialLoginApi({
  instance: instance,
})

/**
 * query key 에 undefined 를 포함시키지 않기 위한 함수입니다.
 */
const isDefined = (v: unknown) => typeof v !== 'undefined'

/**
 * query-keys
 */

export const QUERY_KEY_USER_SOCIAL_LOGIN_API = {
  V_1_USERS_AUTH_GOOGLE_RETRIEVE: (
    variables?: Parameter<typeof userSocialLoginApi.v1UsersAuthGoogleRetrieve>
  ) => ['V_1_USERS_AUTH_GOOGLE_RETRIEVE', variables].filter(isDefined),
  V_1_USERS_AUTH_GOOGLE_CALLBACK_RETRIEVE: (
    variables?: Parameter<typeof userSocialLoginApi.v1UsersAuthGoogleCallbackRetrieve>
  ) => ['V_1_USERS_AUTH_GOOGLE_CALLBACK_RETRIEVE', variables].filter(isDefined),
  V_1_USERS_AUTH_KAKAO_RETRIEVE: (
    variables?: Parameter<typeof userSocialLoginApi.v1UsersAuthKakaoRetrieve>
  ) => ['V_1_USERS_AUTH_KAKAO_RETRIEVE', variables].filter(isDefined),
  V_1_USERS_AUTH_KAKAO_CALLBACK_RETRIEVE: (
    variables?: Parameter<typeof userSocialLoginApi.v1UsersAuthKakaoCallbackRetrieve>
  ) => ['V_1_USERS_AUTH_KAKAO_CALLBACK_RETRIEVE', variables].filter(isDefined),
  V_1_USERS_AUTH_NAVER_RETRIEVE: (
    variables?: Parameter<typeof userSocialLoginApi.v1UsersAuthNaverRetrieve>
  ) => ['V_1_USERS_AUTH_NAVER_RETRIEVE', variables].filter(isDefined),
  V_1_USERS_AUTH_NAVER_CALLBACK_RETRIEVE: (
    variables?: Parameter<typeof userSocialLoginApi.v1UsersAuthNaverCallbackRetrieve>
  ) => ['V_1_USERS_AUTH_NAVER_CALLBACK_RETRIEVE', variables].filter(isDefined),
}

/**
 * @description 구글 로그인을 위한 인증 URL을 생성합니다. **브라우저에서 바로 로그인하기:** [구글 로그인 바로가기](http://127.0.0.1:8000/api/v1/users/auth/google/?redirect=true)
 *
 * @tags [User] Social Login
 * @name V1UsersAuthGoogleRetrieve
 * @summary 구글 회원가입 및 로그인
 * @request GET:/api/v1/users/auth/google/
 * @secure    */

export const useV1UsersAuthGoogleRetrieveQuery = <
  TData = RequestFnReturn<typeof userSocialLoginApi.v1UsersAuthGoogleRetrieve>,
>(
  params?: QueryHookParams<
    typeof userSocialLoginApi.v1UsersAuthGoogleRetrieve,
    AxiosError<any>,
    TData
  >
) => {
  const queryKey = QUERY_KEY_USER_SOCIAL_LOGIN_API.V_1_USERS_AUTH_GOOGLE_RETRIEVE(params?.variables)
  return useQuery({
    queryKey,
    queryFn: () => userSocialLoginApi.v1UsersAuthGoogleRetrieve(params?.variables),
    ...params?.options,
  })
}

/**
 * @description 구글 로그인 후 콜백 처리를 합니다.
 *
 * @tags [User] Social Login
 * @name V1UsersAuthGoogleCallbackRetrieve
 * @summary 구글 로그인 콜백 (자동 호출용)
 * @request GET:/api/v1/users/auth/google/callback/
 * @secure    */

export const useV1UsersAuthGoogleCallbackRetrieveQuery = <
  TData = RequestFnReturn<typeof userSocialLoginApi.v1UsersAuthGoogleCallbackRetrieve>,
>(
  params: QueryHookParams<
    typeof userSocialLoginApi.v1UsersAuthGoogleCallbackRetrieve,
    AxiosError<any>,
    TData
  >
) => {
  const queryKey = QUERY_KEY_USER_SOCIAL_LOGIN_API.V_1_USERS_AUTH_GOOGLE_CALLBACK_RETRIEVE(
    params.variables
  )
  return useQuery({
    queryKey,
    queryFn: () => userSocialLoginApi.v1UsersAuthGoogleCallbackRetrieve(params.variables),
    ...params?.options,
  })
}

/**
 * @description 카카오 로그인을 위한 인증 URL을 생성합니다. **브라우저에서 바로 로그인하기:** [카카오 로그인 바로가기](http://127.0.0.1:8000/api/v1/users/auth/kakao/?redirect=true)
 *
 * @tags [User] Social Login
 * @name V1UsersAuthKakaoRetrieve
 * @summary 카카오 회원가입 및 로그인
 * @request GET:/api/v1/users/auth/kakao/
 * @secure    */

export const useV1UsersAuthKakaoRetrieveQuery = <
  TData = RequestFnReturn<typeof userSocialLoginApi.v1UsersAuthKakaoRetrieve>,
>(
  params?: QueryHookParams<
    typeof userSocialLoginApi.v1UsersAuthKakaoRetrieve,
    AxiosError<any>,
    TData
  >
) => {
  const queryKey = QUERY_KEY_USER_SOCIAL_LOGIN_API.V_1_USERS_AUTH_KAKAO_RETRIEVE(params?.variables)
  return useQuery({
    queryKey,
    queryFn: () => userSocialLoginApi.v1UsersAuthKakaoRetrieve(params?.variables),
    ...params?.options,
  })
}

/**
 * @description 카카오 로그인 후 콜백 처리를 합니다.
 *
 * @tags [User] Social Login
 * @name V1UsersAuthKakaoCallbackRetrieve
 * @summary 카카오 로그인 콜백 (자동 호출용)
 * @request GET:/api/v1/users/auth/kakao/callback/
 * @secure    */

export const useV1UsersAuthKakaoCallbackRetrieveQuery = <
  TData = RequestFnReturn<typeof userSocialLoginApi.v1UsersAuthKakaoCallbackRetrieve>,
>(
  params: QueryHookParams<
    typeof userSocialLoginApi.v1UsersAuthKakaoCallbackRetrieve,
    AxiosError<any>,
    TData
  >
) => {
  const queryKey = QUERY_KEY_USER_SOCIAL_LOGIN_API.V_1_USERS_AUTH_KAKAO_CALLBACK_RETRIEVE(
    params.variables
  )
  return useQuery({
    queryKey,
    queryFn: () => userSocialLoginApi.v1UsersAuthKakaoCallbackRetrieve(params.variables),
    ...params?.options,
  })
}

/**
 * @description 네이버 로그인을 위한 인증 URL을 생성합니다. **브라우저에서 바로 로그인하기:** [네이버 로그인 바로가기](http://127.0.0.1:8000/api/v1/users/auth/naver/?redirect=true)
 *
 * @tags [User] Social Login
 * @name V1UsersAuthNaverRetrieve
 * @summary 네이버 회원가입 및 로그인
 * @request GET:/api/v1/users/auth/naver/
 * @secure    */

export const useV1UsersAuthNaverRetrieveQuery = <
  TData = RequestFnReturn<typeof userSocialLoginApi.v1UsersAuthNaverRetrieve>,
>(
  params?: QueryHookParams<
    typeof userSocialLoginApi.v1UsersAuthNaverRetrieve,
    AxiosError<any>,
    TData
  >
) => {
  const queryKey = QUERY_KEY_USER_SOCIAL_LOGIN_API.V_1_USERS_AUTH_NAVER_RETRIEVE(params?.variables)
  return useQuery({
    queryKey,
    queryFn: () => userSocialLoginApi.v1UsersAuthNaverRetrieve(params?.variables),
    ...params?.options,
  })
}

/**
 * @description 네이버 로그인 후 콜백 처리를 합니다.
 *
 * @tags [User] Social Login
 * @name V1UsersAuthNaverCallbackRetrieve
 * @summary 네이버 로그인 콜백 (자동 호출용)
 * @request GET:/api/v1/users/auth/naver/callback/
 * @secure    */

export const useV1UsersAuthNaverCallbackRetrieveQuery = <
  TData = RequestFnReturn<typeof userSocialLoginApi.v1UsersAuthNaverCallbackRetrieve>,
>(
  params?: QueryHookParams<
    typeof userSocialLoginApi.v1UsersAuthNaverCallbackRetrieve,
    AxiosError<any>,
    TData
  >
) => {
  const queryKey = QUERY_KEY_USER_SOCIAL_LOGIN_API.V_1_USERS_AUTH_NAVER_CALLBACK_RETRIEVE(
    params?.variables
  )
  return useQuery({
    queryKey,
    queryFn: () => userSocialLoginApi.v1UsersAuthNaverCallbackRetrieve(params?.variables),
    ...params?.options,
  })
}

import { useQuery } from '@tanstack/react-query'
import { AxiosError } from 'axios'
import { Parameter, QueryHookParams, RequestFnReturn } from '../@types/react-query-type'
import { UserSocialLoginApi } from './UserSocialLogin.api'

import instance from '@/configs/axios/instance'

/**
 * !DO NOT EDIT THIS FILE
 *
 * 스크립트가 실행될때, 파일을 항상 새로 쓰기 때문에 파일 수정시 작성내용이 제거 될 수 있습니다.
 */

/**
 * tok-cli.config.ts 에서 설정된 instance 경로의 axios instace 가 적용된, api 의 instance 입니다.
 */

import { useQuery } from '@tanstack/react-query'
import { AxiosError } from 'axios'
import { Parameter, QueryHookParams, RequestFnReturn } from '../@types/react-query-type'
import { UserSocialLoginApi } from './UserSocialLogin.api'

import instance from '@/configs/axios/instance'

/**
 * !DO NOT EDIT THIS FILE
 *
 * 스크립트가 실행될때, 파일을 항상 새로 쓰기 때문에 파일 수정시 작성내용이 제거 될 수 있습니다.
 */

/**
 * tok-cli.config.ts 에서 설정된 instance 경로의 axios instace 가 적용된, api 의 instance 입니다.
 */

import { useQuery } from '@tanstack/react-query'
import { AxiosError } from 'axios'
import { Parameter, QueryHookParams, RequestFnReturn } from '../@types/react-query-type'
import { UserSocialLoginApi } from './UserSocialLogin.api'

import instance from '@/configs/axios/instance'

/**
 * !DO NOT EDIT THIS FILE
 *
 * 스크립트가 실행될때, 파일을 항상 새로 쓰기 때문에 파일 수정시 작성내용이 제거 될 수 있습니다.
 */

/**
 * tok-cli.config.ts 에서 설정된 instance 경로의 axios instace 가 적용된, api 의 instance 입니다.
 */
