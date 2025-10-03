import type { CampaignFeatures, CampaignViewMode, UserRole, CampaignStatus } from '@/types/campaign'

// 기본 feature flags
export const DEFAULT_FEATURES: CampaignFeatures = {
  enableEdit: false,
  enableInquiry: false,
  enableAnalysis: false,
  enableComments: false,
  enableHistory: false,
  enableMap: true,
  enableMediaManagement: true,
  enableExport: false,
  viewMode: 'detail' as CampaignViewMode,
  userRole: 'viewer' as UserRole,
  canEdit: false,
  canDelete: false,
  canInquire: false,
  canComment: false,
  canExport: false,
}

// View Mode별 기본 설정
export const VIEW_MODE_FEATURES: Record<CampaignViewMode, Partial<CampaignFeatures>> = {
  'ai-report': {
    enableEdit: true,
    enableInquiry: true,
    enableAnalysis: true,
    enableMap: true,
    enableMediaManagement: true,
    enableExport: true,
    enableComments: false,
    enableHistory: false,
  },
  'detail': {
    enableEdit: false,
    enableInquiry: false,
    enableAnalysis: false,
    enableMap: true,
    enableMediaManagement: true,
    enableExport: true,
    enableComments: true,
    enableHistory: true,
  },
  'edit': {
    enableEdit: true,
    enableInquiry: false,
    enableAnalysis: false,
    enableMap: true,
    enableMediaManagement: true,
    enableExport: false,
    enableComments: false,
    enableHistory: false,
  },
  'preview': {
    enableEdit: false,
    enableInquiry: false,
    enableAnalysis: true,
    enableMap: true,
    enableMediaManagement: true,
    enableExport: false,
    enableComments: false,
    enableHistory: false,
  },
}

// User Role별 권한
export const ROLE_PERMISSIONS: Record<UserRole, Partial<CampaignFeatures>> = {
  owner: {
    canEdit: true,
    canDelete: true,
    canInquire: true,
    canComment: true,
    canExport: true,
  },
  admin: {
    canEdit: true,
    canDelete: true,
    canInquire: true,
    canComment: true,
    canExport: true,
  },
  viewer: {
    canEdit: false,
    canDelete: false,
    canInquire: false,
    canComment: true,
    canExport: false,
  },
}

// Campaign Status별 제약
export const STATUS_CONSTRAINTS: Record<CampaignStatus, Partial<CampaignFeatures>> = {
  planning: {
    enableEdit: true,
    enableInquiry: true,
    canEdit: true,
    canInquire: true,
  },
  inquiring: {
    enableEdit: false,
    enableInquiry: false,
    canEdit: false,
    canInquire: false,
  },
  active: {
    enableEdit: false,
    enableInquiry: false,
    canEdit: false,
    canInquire: false,
  },
  completed: {
    enableEdit: false,
    enableInquiry: false,
    canEdit: false,
    canInquire: false,
    canDelete: false,
  },
}

// Feature Flags 생성 함수
export function createFeatureFlags(
  mode: CampaignViewMode,
  userRole: UserRole,
  status?: CampaignStatus,
  customFeatures?: Partial<CampaignFeatures>
): CampaignFeatures {
  // 1. 기본 features
  let features = { ...DEFAULT_FEATURES }

  // 2. View Mode 설정 적용
  features = {
    ...features,
    ...VIEW_MODE_FEATURES[mode],
    viewMode: mode,
  }

  // 3. User Role 권한 적용
  features = {
    ...features,
    ...ROLE_PERMISSIONS[userRole],
    userRole,
  }

  // 4. Campaign Status 제약 적용
  if (status) {
    features = {
      ...features,
      ...STATUS_CONSTRAINTS[status],
    }
  }

  // 5. Custom features 적용 (최우선)
  if (customFeatures) {
    features = {
      ...features,
      ...customFeatures,
    }
  }

  // 6. 논리적 검증
  // 권한이 없으면 기능도 비활성화
  if (!features.canEdit) {
    features.enableEdit = false
  }
  if (!features.canInquire) {
    features.enableInquiry = false
  }
  if (!features.canExport) {
    features.enableExport = false
  }

  return features
}

// Feature Flag 체크 헬퍼
export function hasFeature(features: CampaignFeatures, feature: keyof CampaignFeatures): boolean {
  return Boolean(features[feature])
}

// 다중 Feature 체크
export function hasAllFeatures(
  features: CampaignFeatures,
  requiredFeatures: Array<keyof CampaignFeatures>
): boolean {
  return requiredFeatures.every((feature) => hasFeature(features, feature))
}

// 하나라도 있는지 체크
export function hasAnyFeature(
  features: CampaignFeatures,
  requiredFeatures: Array<keyof CampaignFeatures>
): boolean {
  return requiredFeatures.some((feature) => hasFeature(features, feature))
}