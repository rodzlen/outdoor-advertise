/**
 * 이용약관 관련 타입 정의
 */

export interface Terms {
  id: string
  version: string
  title: string
  content: string // TipTap JSON 형태로 저장
  isActive: boolean
  createdAt: string
  updatedAt: string
  createdBy?: string
}

export interface TermsVersion {
  id: string
  version: string
  title: string
  isActive: boolean
  createdAt: string
  createdBy?: string
}

export interface TermsFormData {
  title: string
  content: string | object
  version?: string
  adjustAt?: string
}

export interface TermsModalProps {
  isOpen: boolean
  onClose: () => void
  onAgree: () => void
  onDecline?: () => void
}

export interface TermsEditorProps {
  content?: string | object
  onChange: (content: string) => void
  editable?: boolean
  placeholder?: string
}

export interface TermsViewerProps {
  content: string
  className?: string
}