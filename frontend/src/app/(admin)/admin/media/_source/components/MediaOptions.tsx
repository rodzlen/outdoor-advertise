interface MediaOption {
  option_id: number
  transmission_second: number
  transmission_per_day: number
  price: number
  description?: string | null
}

interface MediaOptionsProps {
  options: MediaOption[]
}

export function MediaOptions({ options }: MediaOptionsProps) {
  if (!options || options.length === 0) return null

  return (
    <div className="space-y-2">
      <p className="font-medium">광고 옵션:</p>
      {options.map((option, idx) => (
        <div key={idx} className="rounded-lg bg-gray-50 p-3">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <p className="font-medium">{option.transmission_second}초 노출</p>
              <p className="text-sm">하루 {option.transmission_per_day}회 송출</p>
              {option.description && (
                <p className="mt-1 text-sm text-gray-500">{option.description}</p>
              )}
            </div>
            <div className="text-right">
              <p className="font-bold text-gray-800">
                {option.price?.toLocaleString()}원
              </p>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}