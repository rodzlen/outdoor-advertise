import Link from 'next/link'

export default function AlternativeLink() {
  return (
    <div className="flex items-center justify-center py-20">
      <Link
        href="/media-search"
        className="text-indigo-500 underline underline-offset-4 transition-colors duration-300 hover:text-indigo-600"
      >
        <span className="text-base">매체를 직접 찾아보시겠어요?</span>
      </Link>
    </div>
  )
}
