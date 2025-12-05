'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

interface AdvertiserCardProps {
  title: string
  description: string
  tags: string[]
  href: string
  variant: 'enterprise' | 'local'
}

export default function AdvertiserCard({ title, description, tags, href }: AdvertiserCardProps) {
  return (
    <div className="group flex min-h-[250px] flex-col rounded-lg border border-gray-300 bg-white p-5 transition-all duration-300 hover:border-gray-400 hover:shadow-xl sm:min-h-[267px] sm:p-6 lg:p-8">
      <h3 className="mb-3 text-xl font-semibold text-gray-900 sm:text-2xl lg:text-[28px]">
        {title}
      </h3>

      <p className="mb-8 text-sm leading-relaxed text-gray-600 sm:text-base">{description}</p>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-700 transition-colors group-hover:bg-gray-200"
            >
              {tag}
            </span>
          ))}
        </div>

        <Link href={href}>
          <button className="bg-brand-primary hover:bg-brand-primary-dark inline-flex cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-3.5 text-[15px] leading-[1.5] font-semibold tracking-[-0.375px] whitespace-nowrap text-white transition-all duration-300 hover:gap-3">
            캠페인 생성하기
            <ArrowRight className="h-6 w-6" />
          </button>
        </Link>
      </div>
    </div>
  )
}
