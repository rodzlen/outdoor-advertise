/**
 * MSW Handlers - Central export
 * 모든 API mock handlers를 한 곳에서 관리
 */

import { mediaHandlers } from './media.handlers'
import { campaignsHandlers } from './campaigns.handlers'
import { authHandlers } from './auth.handlers'
import { aiCampaignReportHandlers } from './ai-campaign-report.handlers'

/**
 * 모든 API mock handlers
 * 실제 API 경로와 동일한 엔드포인트를 제공
 */
export const handlers = [
  ...authHandlers,
  ...mediaHandlers,
  ...campaignsHandlers,
  ...aiCampaignReportHandlers,
]
