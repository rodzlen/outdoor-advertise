interface MediaBannerProps {
  icon: string
  title: string
  description: string
}

export function MediaBanner({ icon, title, description }: MediaBannerProps) {
  return (
    <div className="rounded-lg border-l-4 border-gray-500 bg-gray-50 p-3">
      <p className="font-medium text-gray-800">{icon} {title}</p>
      <p className="text-sm text-gray-600">{description}</p>
    </div>
  )
}