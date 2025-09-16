'use client'

import React, { createContext, useContext } from 'react'
import type { CampaignFeatures, CampaignViewMode } from '../../types'

// Layout Context
interface CampaignLayoutContextValue {
  mode: CampaignViewMode
  features: CampaignFeatures
}

const CampaignLayoutContext = createContext<CampaignLayoutContextValue | undefined>(undefined)

const useCampaignLayout = () => {
  const context = useContext(CampaignLayoutContext)
  if (!context) {
    throw new Error('Campaign layout components must be used within CampaignLayout')
  }
  return context
}

// Main Layout Component
interface CampaignLayoutProps {
  mode: CampaignViewMode
  features: CampaignFeatures
  children: React.ReactNode
  className?: string
}

const CampaignLayout = ({
  mode,
  features,
  children,
  className = '',
}: CampaignLayoutProps) => {
  return (
    <CampaignLayoutContext.Provider value={{ mode, features }}>
      <div className={`min-h-screen bg-white ${className}`}>
        {children}
      </div>
    </CampaignLayoutContext.Provider>
  )
}

// Header Component
interface HeaderProps {
  children?: React.ReactNode
  title?: string
  subtitle?: React.ReactNode
  actions?: React.ReactNode
  className?: string
}

const Header = ({ children, title, subtitle, actions, className = '' }: HeaderProps) => {
  const { features } = useCampaignLayout()

  if (children) {
    return <div className={`bg-white ${className}`}>{children}</div>
  }

  return (
    <div className={`bg-white ${className}`}>
      <div className="max-w-[1920px] mx-auto px-4 sm:px-6 md:px-10 lg:px-16 xl:px-20 py-4 sm:py-6 md:py-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4">
            {title && (
              <h1 className="text-[20px] sm:text-[24px] md:text-[28px] lg:text-[32px] font-semibold text-[#111111] tracking-[-0.8px] leading-[1.4]">
                {title}
              </h1>
            )}
            {subtitle && (
              <div className="flex items-center">{subtitle}</div>
            )}
          </div>
          {actions && features.enableEdit && (
            <div className="flex items-center gap-2">{actions}</div>
          )}
        </div>
      </div>
    </div>
  )
}

// Content Component
interface ContentProps {
  children: React.ReactNode
  className?: string
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full'
}

const Content = ({ children, className = '', maxWidth = 'full' }: ContentProps) => {
  const maxWidthClasses = {
    sm: 'max-w-screen-sm',
    md: 'max-w-screen-md',
    lg: 'max-w-screen-lg',
    xl: 'max-w-screen-xl',
    '2xl': 'max-w-screen-2xl',
    full: 'max-w-[1920px]',
  }

  return (
    <div className={`${maxWidthClasses[maxWidth]} mx-auto px-4 sm:px-6 md:px-10 lg:px-16 xl:px-20 py-6 ${className}`}>
      {children}
    </div>
  )
}

// Media Section Component
interface MediaSectionProps {
  children?: React.ReactNode
  title?: string
  className?: string
}

const MediaSection = ({ children, title = '추천 미디어', className = '' }: MediaSectionProps) => {
  const { features } = useCampaignLayout()

  if (!features.enableMediaManagement) return null

  return (
    <section className={`${className}`}>
      {title && (
        <h2 className="text-[20px] font-semibold text-[#111111] mb-4">
          {title}
        </h2>
      )}
      {children}
    </section>
  )
}

// Map Section Component
interface MapSectionProps {
  children?: React.ReactNode
  title?: string
  className?: string
}

const MapSection = ({ children, title = '미디어 위치', className = '' }: MapSectionProps) => {
  const { features } = useCampaignLayout()

  if (!features.enableMap) return null

  return (
    <section className={`${className}`}>
      {title && (
        <h2 className="text-[20px] font-semibold text-[#111111] mb-4">
          {title}
        </h2>
      )}
      <div className="bg-white rounded-2xl overflow-hidden shadow-sm">
        {children}
      </div>
    </section>
  )
}

// Analysis Section Component
interface AnalysisSectionProps {
  children?: React.ReactNode
  title?: string
  className?: string
}

const AnalysisSection = ({ children, title = 'AI 분석 리포트', className = '' }: AnalysisSectionProps) => {
  const { features } = useCampaignLayout()

  if (!features.enableAnalysis) return null

  return (
    <section className={`${className}`}>
      {title && (
        <h2 className="text-[20px] font-semibold text-[#111111] mb-4">
          {title}
        </h2>
      )}
      <div className="bg-[#F7F7FB] rounded-2xl p-2">
        {children}
      </div>
    </section>
  )
}

// Actions Component
interface ActionsProps {
  children?: React.ReactNode
  className?: string
}

const Actions = ({ children, className = '' }: ActionsProps) => {
  const { features } = useCampaignLayout()

  if (!features.enableInquiry && !features.enableExport) return null

  return (
    <div className={`fixed bottom-4 sm:bottom-10 md:bottom-16 lg:bottom-20 right-4 sm:right-10 md:right-16 lg:right-20 z-50 ${className}`}>
      {children}
    </div>
  )
}

// Assign compound components
CampaignLayout.Header = Header
CampaignLayout.Content = Content
CampaignLayout.MediaSection = MediaSection
CampaignLayout.MapSection = MapSection
CampaignLayout.AnalysisSection = AnalysisSection
CampaignLayout.Actions = Actions

export { CampaignLayout, useCampaignLayout }