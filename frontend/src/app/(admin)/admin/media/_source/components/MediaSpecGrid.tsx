interface SpecItem {
  label: string
  value: string | number
  show?: boolean
}

interface MediaSpecGridProps {
  specs: SpecItem[]
}

export function MediaSpecGrid({ specs }: MediaSpecGridProps) {
  const visibleSpecs = specs.filter(spec => spec.show !== false && spec.value)

  if (visibleSpecs.length === 0) return null

  return (
    <div className="grid grid-cols-2 gap-3 text-sm">
      {visibleSpecs.map((spec, idx) => (
        <div key={idx} className="rounded bg-gray-50 p-2">
          <span className="font-medium text-gray-800">{spec.label}:</span>
          <span className="ml-2">{spec.value}</span>
        </div>
      ))}
    </div>
  )
}