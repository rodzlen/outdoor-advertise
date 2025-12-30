import Link from 'next/link'

export default function AlternativeLink() {
  return (
    <div className="flex items-center justify-center pt-20">
      <Link
        href="/media-search"
        className="hover:text-primary text-gray-700 underline underline-offset-4 transition-colors duration-300"
      >
        <button className="cursor-pointer rounded-lg bg-gray-900 px-6 py-3 text-white transition-colors hover:bg-gray-800">
          매체 찾기
        </button>
      </Link>
    </div>
  )
}
