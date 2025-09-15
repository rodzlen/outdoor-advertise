'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'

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

      <p className="text-sm sm:text-base text-gray-600 mb-4 flex-grow leading-relaxed">
        {description}
      </p>

      <div className="flex flex-wrap gap-2 mb-6">
        {tags.map((tag) => (
          <span
            key={tag}
            className="px-3 py-1 text-xs bg-gray-100 text-gray-700 rounded-full transition-colors group-hover:bg-gray-200"
          >
            {tag}
          </span>
        ))}
      </div>

      <Link href={href} className="w-full">
        <Button
          className="w-full bg-primary hover:bg-primary/90 text-white flex items-center justify-center gap-2 transition-all duration-300 hover:gap-3"
          size="lg"
        >
          캠페인 생성하기
          <ArrowRight className="w-4 h-4" />
        </Button>
      </Link>
    </div>
  )
}