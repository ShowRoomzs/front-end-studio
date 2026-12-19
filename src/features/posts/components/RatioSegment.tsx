import {
  ASPECT_CHOICES,
  type AspectChoice,
} from "@/features/posts/utils/aspectRatio"
import { cn } from "@/lib/utils"

/**
 * 사진 비율 버튼(시안 08 `.rseg` · S3 · S9) — 원본 · 1:1 · 4:5 · 16:9.
 * 회색 바탕 안에 고른 버튼만 흰 면 + 그림자. 노출 중지 화면은 비활성으로 보여만 준다.
 */
export default function RatioSegment(props: {
  value: AspectChoice
  onChange?: (value: AspectChoice) => void
  disabled?: boolean
}) {
  const { value, onChange, disabled } = props

  return (
    <div
      role="radiogroup"
      aria-label="사진 비율"
      className="inline-flex gap-0.5 rounded-[6px] bg-sz-n-100 p-0.5"
    >
      {ASPECT_CHOICES.map(choice => {
        const isOn = choice.value === value
        return (
          <button
            key={choice.value}
            type="button"
            role="radio"
            aria-checked={isOn}
            disabled={disabled}
            onClick={() => onChange?.(choice.value)}
            className={cn(
              "rounded-[5px] border-0 px-3 py-1 text-[12px] tabular-nums",
              isOn
                ? "bg-white font-semibold text-sz-n-900 shadow-[0_1px_2px_rgba(26,27,31,0.12)]"
                : "bg-transparent text-sz-n-600",
              disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"
            )}
          >
            {choice.label}
          </button>
        )
      })}
    </div>
  )
}
