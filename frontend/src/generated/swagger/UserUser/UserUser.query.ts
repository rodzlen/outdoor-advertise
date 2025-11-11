export const userUserApi = new UserUserApi({ instance: instance })

/**
 * query key 에 undefined 를 포함시키지 않기 위한 함수입니다.
 */
const isDefined = (v: unknown) => typeof v !== 'undefined'

/**
 * query-keys
 */

export const QUERY_KEY_USER_USER_API = {
  V_1_USERS_AUTH_LOGIN_CREATE: () => ['V_1_USERS_AUTH_LOGIN_CREATE'],
  V_1_USERS_AUTH_REFRESH_CREATE: () => ['V_1_USERS_AUTH_REFRESH_CREATE'],
  V_1_USERS_AUTH_SIGNUP_CREATE: () => ['V_1_USERS_AUTH_SIGNUP_CREATE'],
  V_1_USERS_ME_RETRIEVE: (variables?: Parameter<typeof userUserApi.v1UsersMeRetrieve>) =>
    ['V_1_USERS_ME_RETRIEVE', variables].filter(isDefined),
  V_1_USERS_ME_DELETE_DESTROY: () => ['V_1_USERS_ME_DELETE_DESTROY'],
  V_1_USERS_ME_REGISTER_PARTIAL_UPDATE: () => ['V_1_USERS_ME_REGISTER_PARTIAL_UPDATE'],
  V_1_USERS_ME_UPDATE_PARTIAL_UPDATE: () => ['V_1_USERS_ME_UPDATE_PARTIAL_UPDATE'],
  V_1_USERS_PASSWORD_CHANGE_CREATE: () => ['V_1_USERS_PASSWORD_CHANGE_CREATE'],
}

/**
 * @description 이메일과 비밀번호로 로그인합니다. - JWT 토큰 발급 - 로그인 이력 기록 - 실패 시 잠금 정책 적용
 *
 * @tags [User] User
 * @name V1UsersAuthLoginCreate
 * @summary 로그인
 * @request POST:/api/v1/users/auth/login/
 * @secure  */

export const useV1UsersAuthLoginCreateMutation = (
  params: MutationHookParams<
    typeof userUserApi.v1UsersAuthLoginCreate,
    AxiosError<Record<string, any>>
  >
) => {
  const mutationKey = QUERY_KEY_USER_USER_API.V_1_USERS_AUTH_LOGIN_CREATE()
  return useMutation({
    mutationKey,
    mutationFn: userUserApi.v1UsersAuthLoginCreate,
    ...params?.options,
  })
}

/**
 * @description Refresh Token으로 새로운 Access Token을 발급받습니다. - Refresh Token 필수 - 유효한 토큰인 경우 새로운 Access Token 발급 - Refresh Token도 새로 발급
 *
 * @tags [User] User
 * @name V1UsersAuthRefreshCreate
 * @summary 토큰 갱신
 * @request POST:/api/v1/users/auth/refresh/
 * @secure  */

export const useV1UsersAuthRefreshCreateMutation = (
  params: MutationHookParams<
    typeof userUserApi.v1UsersAuthRefreshCreate,
    AxiosError<Record<string, any>>
  >
) => {
  const mutationKey = QUERY_KEY_USER_USER_API.V_1_USERS_AUTH_REFRESH_CREATE()
  return useMutation({
    mutationKey,
    mutationFn: userUserApi.v1UsersAuthRefreshCreate,
    ...params?.options,
  })
}

/**
 * @description 새로운 사용자 계정을 생성합니다. - 이메일, 비밀번호, 닉네임 필수 - 이메일 중복 확인 - 비밀번호 보안 정책 적용 - 약관 동의 내역 저장
 *
 * @tags [User] User
 * @name V1UsersAuthSignupCreate
 * @summary 회원가입
 * @request POST:/api/v1/users/auth/signup/
 * @secure  */

export const useV1UsersAuthSignupCreateMutation = (
  params: MutationHookParams<
    typeof userUserApi.v1UsersAuthSignupCreate,
    AxiosError<Record<string, any>>
  >
) => {
  const mutationKey = QUERY_KEY_USER_USER_API.V_1_USERS_AUTH_SIGNUP_CREATE()
  return useMutation({
    mutationKey,
    mutationFn: userUserApi.v1UsersAuthSignupCreate,
    ...params?.options,
  })
}

/**
 * @description 현재 로그인한 사용자의 프로필 정보를 조회합니다. - 본인 정보만 조회 가능 - 인증 토큰 필요
 *
 * @tags [User] User
 * @name V1UsersMeRetrieve
 * @summary 프로필 조회
 * @request GET:/api/v1/users/me/
 * @secure    */

export const useV1UsersMeRetrieveQuery = <
  TData = RequestFnReturn<typeof userUserApi.v1UsersMeRetrieve>,
>(
  params?: QueryHookParams<
    typeof userUserApi.v1UsersMeRetrieve,
    AxiosError<Record<string, any>>,
    TData
  >
) => {
  const queryKey = QUERY_KEY_USER_USER_API.V_1_USERS_ME_RETRIEVE(params?.variables)
  return useQuery({
    queryKey,
    queryFn: () => userUserApi.v1UsersMeRetrieve(params?.variables),
    ...params?.options,
  })
}

/**
 * @description 사용자 계정을 영구적으로 삭제합니다. - 본인 계정만 삭제 가능 - 삭제된 데이터는 복구 불가 - 관련된 모든 데이터 함께 삭제
 *
 * @tags [User] User
 * @name V1UsersMeDeleteDestroy
 * @summary 회원탈퇴
 * @request DELETE:/api/v1/users/me/delete/
 * @secure  */

export const useV1UsersMeDeleteDestroyMutation = (
  params?: MutationHookParams<
    typeof userUserApi.v1UsersMeDeleteDestroy,
    AxiosError<Record<string, any>>
  >
) => {
  const mutationKey = QUERY_KEY_USER_USER_API.V_1_USERS_ME_DELETE_DESTROY()
  return useMutation({
    mutationKey,
    mutationFn: userUserApi.v1UsersMeDeleteDestroy,
    ...params?.options,
  })
}

/**
 * @description 사용자의 프로필을 변경합니다. - company_name 검증 - name 검증 - phone 검증
 *
 * @tags [User] User
 * @name V1UsersMeRegisterPartialUpdate
 * @summary 프로필 추가 정보 입력
 * @request PATCH:/api/v1/users/me/register/
 * @secure  */

export const useV1UsersMeRegisterPartialUpdateMutation = (
  params: MutationHookParams<
    typeof userUserApi.v1UsersMeRegisterPartialUpdate,
    AxiosError<Record<string, any>>
  >
) => {
  const mutationKey = QUERY_KEY_USER_USER_API.V_1_USERS_ME_REGISTER_PARTIAL_UPDATE()
  return useMutation({
    mutationKey,
    mutationFn: userUserApi.v1UsersMeRegisterPartialUpdate,
    ...params?.options,
  })
}

/**
 * @description 사용자의 프로필 정보를 수정합니다. - 닉네임, 프로필 이미지 등 수정 가능 - 본인 계정만 수정 가능 - 인증 토큰 필요
 *
 * @tags [User] User
 * @name V1UsersMeUpdatePartialUpdate
 * @summary 프로필 정보 수정
 * @request PATCH:/api/v1/users/me/update/
 * @secure  */

export const useV1UsersMeUpdatePartialUpdateMutation = (
  params: MutationHookParams<
    typeof userUserApi.v1UsersMeUpdatePartialUpdate,
    AxiosError<Record<string, any>>
  >
) => {
  const mutationKey = QUERY_KEY_USER_USER_API.V_1_USERS_ME_UPDATE_PARTIAL_UPDATE()
  return useMutation({
    mutationKey,
    mutationFn: userUserApi.v1UsersMeUpdatePartialUpdate,
    ...params?.options,
  })
}

/**
 * @description 사용자의 비밀번호를 변경합니다. - 기존 비밀번호 확인 필요 - 새 비밀번호 보안 정책 적용 - 변경 후 모든 세션 무효화
 *
 * @tags [User] User
 * @name V1UsersPasswordChangeCreate
 * @summary 비밀번호 변경
 * @request POST:/api/v1/users/password/change/
 * @secure  */

export const useV1UsersPasswordChangeCreateMutation = (
  params: MutationHookParams<
    typeof userUserApi.v1UsersPasswordChangeCreate,
    AxiosError<Record<string, any>>
  >
) => {
  const mutationKey = QUERY_KEY_USER_USER_API.V_1_USERS_PASSWORD_CHANGE_CREATE()
  return useMutation({
    mutationKey,
    mutationFn: userUserApi.v1UsersPasswordChangeCreate,
    ...params?.options,
  })
}

import { useMutation, useQuery } from '@tanstack/react-query'
import { AxiosError } from 'axios'
import {
  MutationHookParams,
  Parameter,
  QueryHookParams,
  RequestFnReturn,
} from '../@types/react-query-type'
import { UserUserApi } from './UserUser.api'

import instance from '@/configs/axios/instance'

/**
 * !DO NOT EDIT THIS FILE
 *
 * 스크립트가 실행될때, 파일을 항상 새로 쓰기 때문에 파일 수정시 작성내용이 제거 될 수 있습니다.
 */

/**
 * tok-cli.config.ts 에서 설정된 instance 경로의 axios instace 가 적용된, api 의 instance 입니다.
 */
