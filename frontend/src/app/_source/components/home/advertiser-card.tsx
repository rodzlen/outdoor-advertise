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

export default function AdvertiserCard({
  title,
  description,
  tags,
  href
}: AdvertiserCardProps) {
  return (
    <div className="flex flex-col p-5 sm:p-6 lg:p-8 border border-gray-300 rounded-lg bg-white hover:shadow-xl hover:border-gray-400 transition-all duration-300 group min-h-[250px] sm:min-h-[267px]">
      <h3 className="text-xl sm:text-2xl lg:text-[28px] font-semibold mb-3 text-gray-900">
        {title}
      </h3>

      <p className="text-sm sm:text-base text-gray-600 mb-8 leading-relaxed">
        {description}
      </p>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <span
              key={tag}
              className="px-3 py-1 text-xs bg-gray-100 text-gray-700 rounded-full transition-colors group-hover:bg-gray-200"
            >
              {tag}
            </span>
          ))}
        </div>

        <Link href={href}>
          <button className="bg-brand-primary hover:bg-brand-primary-dark text-white inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full font-semibold text-[15px] leading-[1.5] tracking-[-0.375px] transition-all duration-300 hover:gap-3 whitespace-nowrap">
            캠페인 생성하기
            <ArrowRight className="w-6 h-6" />
          </button>
        </Link>
      </div>
    </div>
  )
}