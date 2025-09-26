import Link from 'next/link'

export default function AlternativeLink() {
  return (
    <div className="flex items-center justify-center pt-20">
      <Link
        href="/media-search"
        className="text-gray-700 hover:text-primary underline underline-offset-4 transition-colors duration-300"
      >
        매체를 직접 찾아보시겠어요?
      </Link>
    </div>
  )
}