import Link from 'next/link'

export default function Footer() {
  return (
    <footer className="w-full border-t border-gray-200 bg-gray-50">
      <div className="px-5 py-6 sm:px-20">
        <div className="flex flex-col items-start justify-between gap-4 text-sm text-gray-600 sm:flex-row sm:items-center">
          {/* 좌측: 저작권 및 이용약관 */}
          <div className="flex items-center gap-2">
          <span>© 2026 Hello Lab Inc.</span>
            <Link href="/terms" className="transition-colors hover:text-gray-900 hover:underline">
              이용약관
            </Link>
            <Link href="/privacy" className="transition-colors hover:text-gray-900 hover:underline">
              개인정보처리방침
            </Link>
            <a className='transition-colors hover:text-gray-900 hover:underline' href='https://www.notion.so/2af0495e6494802992d3eba0dc771521' target="_blank" rel="noopener noreferrer">회사소개</a>
          </div>

          {/* 우측: 연락처 정보 */}
          <div className="flex flex-wrap items-center gap-2">
            <span>연락처</span>
            <span className="text-gray-400">·</span>
            <a
              href="mailto:contact@helloooh.co.kr"
              className="transition-colors hover:text-gray-900 hover:underline"
            >
              contact@helloooh.co.kr
            </a>
            <span className="text-gray-400">·</span>
            <a
              href="tel:02-1670-0930"
              className="transition-colors hover:text-gray-900 hover:underline"
            >
              02-1670-0930
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
