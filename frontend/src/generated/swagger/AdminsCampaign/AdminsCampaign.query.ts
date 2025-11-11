export const adminsCampaignApi = new AdminsCampaignApi({ instance: instance })

/**
 * query key 에 undefined 를 포함시키지 않기 위한 함수입니다.
 */
const isDefined = (v: unknown) => typeof v !== 'undefined'

/**
 * query-keys
 */

export const QUERY_KEY_ADMINS_CAMPAIGN_API = {
  V_1_ADMINS_CAMPAIGNS_LIST: (
    variables?: Parameter<typeof adminsCampaignApi.v1AdminsCampaignsList>
  ) => ['V_1_ADMINS_CAMPAIGNS_LIST', variables].filter(isDefined),
  V_1_ADMINS_CAMPAIGNS_RETRIEVE: (
    variables?: Parameter<typeof adminsCampaignApi.v1AdminsCampaignsRetrieve>
  ) => ['V_1_ADMINS_CAMPAIGNS_RETRIEVE', variables].filter(isDefined),
  V_1_ADMINS_CAMPAIGNS_FINISH_CREATE: () => ['V_1_ADMINS_CAMPAIGNS_FINISH_CREATE'],
  V_1_ADMINS_CAMPAIGNS_MEDIA_CREATE: () => ['V_1_ADMINS_CAMPAIGNS_MEDIA_CREATE'],
  V_1_ADMINS_CAMPAIGNS_MEDIA_DELETE_DESTROY: () => ['V_1_ADMINS_CAMPAIGNS_MEDIA_DELETE_DESTROY'],
  V_1_ADMINS_CAMPAIGNS_MEDIA_UPDATE_PARTIAL_UPDATE: () => [
    'V_1_ADMINS_CAMPAIGNS_MEDIA_UPDATE_PARTIAL_UPDATE',
  ],
  V_1_ADMINS_CAMPAIGNS_MEMO_PARTIAL_UPDATE: () => ['V_1_ADMINS_CAMPAIGNS_MEMO_PARTIAL_UPDATE'],
  V_1_ADMINS_CAMPAIGNS_REGISTER_CREATE: () => ['V_1_ADMINS_CAMPAIGNS_REGISTER_CREATE'],
  V_1_ADMINS_CAMPAIGNS_UPDATE_PARTIAL_UPDATE: () => ['V_1_ADMINS_CAMPAIGNS_UPDATE_PARTIAL_UPDATE'],
  V_1_ADMINS_CAMPAIGNS_NOTIFICATIONS_RETRIEVE: (
    variables?: Parameter<typeof adminsCampaignApi.v1AdminsCampaignsNotificationsRetrieve>
  ) => ['V_1_ADMINS_CAMPAIGNS_NOTIFICATIONS_RETRIEVE', variables].filter(isDefined),
}

/**
 * @description 유저들이 생성한 캠페인 목록을 조회합니다 캠페인명, 상태, 광고주명, 매체 수, 예산, 등록일을 반환합니다,
 *
 * @tags [Admins] Campaign
 * @name V1AdminsCampaignsList
 * @summary 캠페인 리스트 조회
 * @request GET:/api/v1/admins/campaigns/
 * @secure    */

export const useV1AdminsCampaignsListQuery = <
  TData = RequestFnReturn<typeof adminsCampaignApi.v1AdminsCampaignsList>,
>(
  params?: QueryHookParams<typeof adminsCampaignApi.v1AdminsCampaignsList, AxiosError<any>, TData>
) => {
  const queryKey = QUERY_KEY_ADMINS_CAMPAIGN_API.V_1_ADMINS_CAMPAIGNS_LIST(params?.variables)
  return useQuery({
    queryKey,
    queryFn: () => adminsCampaignApi.v1AdminsCampaignsList(params?.variables),
    ...params?.options,
  })
}

/**
 * @description 관리자용 캠페인 상세 정보를 조회합니다.
 *
 * @tags [Admins] Campaign
 * @name V1AdminsCampaignsRetrieve
 * @summary 캠페인 상세 조회
 * @request GET:/api/v1/admins/campaigns/{campaign_id}/
 * @secure    */

export const useV1AdminsCampaignsRetrieveQuery = <
  TData = RequestFnReturn<typeof adminsCampaignApi.v1AdminsCampaignsRetrieve>,
>(
  params: QueryHookParams<
    typeof adminsCampaignApi.v1AdminsCampaignsRetrieve,
    AxiosError<any>,
    TData
  >
) => {
  const queryKey = QUERY_KEY_ADMINS_CAMPAIGN_API.V_1_ADMINS_CAMPAIGNS_RETRIEVE(params.variables)
  return useQuery({
    queryKey,
    queryFn: () => adminsCampaignApi.v1AdminsCampaignsRetrieve(params.variables),
    ...params?.options,
  })
}

/**
 * @description 관리자가 캠페인을 종료 상태로 변경합니다. 계획중인 캠페인은 종료할 수 없습니다.
 *
 * @tags [Admins] Campaign
 * @name V1AdminsCampaignsFinishCreate
 * @summary 캠페인 종료 처리
 * @request POST:/api/v1/admins/campaigns/{campaign_id}/finish/
 * @secure  */

export const useV1AdminsCampaignsFinishCreateMutation = (
  params: MutationHookParams<
    typeof adminsCampaignApi.v1AdminsCampaignsFinishCreate,
    AxiosError<any>
  >
) => {
  const mutationKey = QUERY_KEY_ADMINS_CAMPAIGN_API.V_1_ADMINS_CAMPAIGNS_FINISH_CREATE()
  return useMutation({
    mutationKey,
    mutationFn: adminsCampaignApi.v1AdminsCampaignsFinishCreate,
    ...params?.options,
  })
}

/**
 * @description 관리자가 특정 캠페인에 매체와 옵션을 추가합니다.
 *
 * @tags [Admins] Campaign
 * @name V1AdminsCampaignsMediaCreate
 * @summary 캠페인 매체 추가
 * @request POST:/api/v1/admins/campaigns/{campaign_id}/media/
 * @secure  */

export const useV1AdminsCampaignsMediaCreateMutation = (
  params: MutationHookParams<typeof adminsCampaignApi.v1AdminsCampaignsMediaCreate, AxiosError<any>>
) => {
  const mutationKey = QUERY_KEY_ADMINS_CAMPAIGN_API.V_1_ADMINS_CAMPAIGNS_MEDIA_CREATE()
  return useMutation({
    mutationKey,
    mutationFn: adminsCampaignApi.v1AdminsCampaignsMediaCreate,
    ...params?.options,
  })
}

/**
 * @description 관리자가 특정 캠페인의 여러 매체를 한 번에 삭제합니다.
 *
 * @tags [Admins] Campaign
 * @name V1AdminsCampaignsMediaDeleteDestroy
 * @summary 캠페인 매체 벌크 삭제
 * @request DELETE:/api/v1/admins/campaigns/{campaign_id}/media/delete/
 * @secure  */

export const useV1AdminsCampaignsMediaDeleteDestroyMutation = (
  params: MutationHookParams<
    typeof adminsCampaignApi.v1AdminsCampaignsMediaDeleteDestroy,
    AxiosError<any>
  >
) => {
  const mutationKey = QUERY_KEY_ADMINS_CAMPAIGN_API.V_1_ADMINS_CAMPAIGNS_MEDIA_DELETE_DESTROY()
  return useMutation({
    mutationKey,
    mutationFn: adminsCampaignApi.v1AdminsCampaignsMediaDeleteDestroy,
    ...params?.options,
  })
}

/**
 * @description 관리자가 특정 캠페인의 여러 매체 옵션을 한 번에 수정합니다.
 *
 * @tags [Admins] Campaign
 * @name V1AdminsCampaignsMediaUpdatePartialUpdate
 * @summary 캠페인 매체 벌크 수정
 * @request PATCH:/api/v1/admins/campaigns/{campaign_id}/media/update/
 * @secure  */

export const useV1AdminsCampaignsMediaUpdatePartialUpdateMutation = (
  params: MutationHookParams<
    typeof adminsCampaignApi.v1AdminsCampaignsMediaUpdatePartialUpdate,
    AxiosError<any>
  >
) => {
  const mutationKey =
    QUERY_KEY_ADMINS_CAMPAIGN_API.V_1_ADMINS_CAMPAIGNS_MEDIA_UPDATE_PARTIAL_UPDATE()
  return useMutation({
    mutationKey,
    mutationFn: adminsCampaignApi.v1AdminsCampaignsMediaUpdatePartialUpdate,
    ...params?.options,
  })
}

/**
 * @description 특정 캠페인의 메모를 수정합니다. 메모가 없는 경우 새로 생성합니다.
 *
 * @tags [Admins] Campaign
 * @name V1AdminsCampaignsMemoPartialUpdate
 * @summary 캠페인 메모 수정
 * @request PATCH:/api/v1/admins/campaigns/{campaign_id}/memo/
 * @secure  */

export const useV1AdminsCampaignsMemoPartialUpdateMutation = (
  params: MutationHookParams<
    typeof adminsCampaignApi.v1AdminsCampaignsMemoPartialUpdate,
    AxiosError<any>
  >
) => {
  const mutationKey = QUERY_KEY_ADMINS_CAMPAIGN_API.V_1_ADMINS_CAMPAIGNS_MEMO_PARTIAL_UPDATE()
  return useMutation({
    mutationKey,
    mutationFn: adminsCampaignApi.v1AdminsCampaignsMemoPartialUpdate,
    ...params?.options,
  })
}

/**
 * @description 관리자가 문의중인 캠페인을 진행중으로 등록합니다. 각 매체의 price가 옵션 가격 합으로 설정됩니다.
 *
 * @tags [Admins] Campaign
 * @name V1AdminsCampaignsRegisterCreate
 * @summary 캠페인 등록 (문의중 → 진행중)
 * @request POST:/api/v1/admins/campaigns/{campaign_id}/register/
 * @secure  */

export const useV1AdminsCampaignsRegisterCreateMutation = (
  params: MutationHookParams<
    typeof adminsCampaignApi.v1AdminsCampaignsRegisterCreate,
    AxiosError<any>
  >
) => {
  const mutationKey = QUERY_KEY_ADMINS_CAMPAIGN_API.V_1_ADMINS_CAMPAIGNS_REGISTER_CREATE()
  return useMutation({
    mutationKey,
    mutationFn: adminsCampaignApi.v1AdminsCampaignsRegisterCreate,
    ...params?.options,
  })
}

/**
 * @description 관리자가 특정 캠페인의 예산과 희망 시작일자를 수정합니다. (상태, 캠페인명은 수정 불가)
 *
 * @tags [Admins] Campaign
 * @name V1AdminsCampaignsUpdatePartialUpdate
 * @summary 캠페인 정보 수정
 * @request PATCH:/api/v1/admins/campaigns/{campaign_id}/update/
 * @secure  */

export const useV1AdminsCampaignsUpdatePartialUpdateMutation = (
  params: MutationHookParams<
    typeof adminsCampaignApi.v1AdminsCampaignsUpdatePartialUpdate,
    AxiosError<any>
  >
) => {
  const mutationKey = QUERY_KEY_ADMINS_CAMPAIGN_API.V_1_ADMINS_CAMPAIGNS_UPDATE_PARTIAL_UPDATE()
  return useMutation({
    mutationKey,
    mutationFn: adminsCampaignApi.v1AdminsCampaignsUpdatePartialUpdate,
    ...params?.options,
  })
}

/**
 * @description status= 문의중, is_viewed=False인 캠페인을 조회합니다.
 *
 * @tags [Admins] Campaign
 * @name V1AdminsCampaignsNotificationsRetrieve
 * @summary 확인하지 않은 캠페인 리스트 조회
 * @request GET:/api/v1/admins/campaigns/notifications/
 * @secure    */

export const useV1AdminsCampaignsNotificationsRetrieveQuery = <
  TData = RequestFnReturn<typeof adminsCampaignApi.v1AdminsCampaignsNotificationsRetrieve>,
>(
  params?: QueryHookParams<
    typeof adminsCampaignApi.v1AdminsCampaignsNotificationsRetrieve,
    AxiosError<any>,
    TData
  >
) => {
  const queryKey = QUERY_KEY_ADMINS_CAMPAIGN_API.V_1_ADMINS_CAMPAIGNS_NOTIFICATIONS_RETRIEVE(
    params?.variables
  )
  return useQuery({
    queryKey,
    queryFn: () => adminsCampaignApi.v1AdminsCampaignsNotificationsRetrieve(params?.variables),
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
import { AdminsCampaignApi } from './AdminsCampaign.api'

import instance from '@/configs/axios/instance'

/**
 * !DO NOT EDIT THIS FILE
 *
 * 스크립트가 실행될때, 파일을 항상 새로 쓰기 때문에 파일 수정시 작성내용이 제거 될 수 있습니다.
 */

/**
 * tok-cli.config.ts 에서 설정된 instance 경로의 axios instace 가 적용된, api 의 instance 입니다.
 */
