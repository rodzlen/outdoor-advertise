import Link from 'next/link'

export default function Footer() {
  return (
    <footer className="w-full bg-gray-50 border-t border-gray-200">
      <div className="px-5 sm:px-20 py-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-sm text-gray-600">
          {/* 좌측: 저작권 및 이용약관 */}
          <div className="flex items-center gap-2">
            <span>© 2025 adrover, Inc.</span>
            <span className="text-gray-400">·</span>
            <Link
              href="/terms"
              className="hover:underline hover:text-gray-900 transition-colors"
            >
              이용약관
            </Link>
          </div>

          {/* 우측: 연락처 정보 */}
          <div className="flex items-center gap-2 flex-wrap">
            <span>연락처</span>
            <span className="text-gray-400">·</span>
            <a
              href="mailto:contact@adrover.com"
              className="hover:underline hover:text-gray-900 transition-colors"
            >
              contact@adrover.com
            </a>
            <span className="text-gray-400">·</span>
            <a
              href="tel:02-1234-5678"
              className="hover:underline hover:text-gray-900 transition-colors"
            >
              02-1234-5678
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
