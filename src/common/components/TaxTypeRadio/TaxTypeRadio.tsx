import {
  TAX_TYPE_EVIDENCE_NOTE,
  TAX_TYPE_HELP,
  TAX_TYPE_HELP_ONBOARDING,
  TAX_TYPE_LABEL,
  TAX_TYPES,
  type TaxType,
} from "@/common/constants/taxType"
import { cn } from "@/lib/utils"

/**
 * 과세유형 라디오 — 세로 3줄 + 아래 회색 한 줄(홈택스 확인 안내).
 *
 * - `variant="auth"` — 02 온보딩(시안 `.radio-row.tax-row` · `.rad`): 44px 줄 · 선택 = 인디고(12.29 결정 7-66).
 *   선택별 세금계산서 ↔ 현금영수증 안내는 아래 NoticeBox가 맡는다.
 * - `variant="card"` — 12 기본정보 모달(시안 `.radio-g` · `.radio-i`): 카드형 · 선택 = 인디고 · 줄마다 증빙 한 줄.
 *
 * 값 · 라벨은 `@/common/constants/taxType`. 면세사업자는 선택지에 없다(12.10 대표 결정).
 */
export default function TaxTypeRadio(props: {
  value: TaxType | null
  onChange: (value: TaxType) => void
  variant?: "auth" | "card"
  name?: string
  disabled?: boolean
  /** 고를 수 없는 값(예: 지금 유형 · 변경 모달) */
  disabledValues?: ReadonlyArray<TaxType>
  /** 아래 회색 한 줄 — 없으면 모양에 맞는 기본 글 */
  help?: string
  className?: string
}) {
  const {
    value,
    onChange,
    variant = "auth",
    name = "taxType",
    disabled = false,
    disabledValues = [],
    help,
    className,
  } = props
  const isCard = variant === "card"

  return (
    <div className={className}>
      <div
        role="radiogroup"
        aria-label="과세유형"
        className={cn("flex flex-col", isCard ? "gap-[7px]" : "gap-2")}
      >
        {TAX_TYPES.map(option => {
          const selected = option === value
          const off = disabled || disabledValues.includes(option)
          return (
            <label
              key={option}
              className={cn(
                "flex cursor-pointer gap-2 border",
                isCard
                  ? "items-start gap-[9px] rounded-[6px] px-3 py-2.5"
                  : "min-h-11 items-center rounded-[8px] px-3.5 text-[14px]",
                isCard
                  ? selected
                    ? "border-sz-accent-500 bg-sz-accent-50"
                    : "border-sz-n-200"
                  : selected
                    ? "border-sz-auth-action bg-sz-accent-50 font-medium text-sz-n-900"
                    : "border-sz-n-300 text-sz-n-700",
                off && "cursor-not-allowed opacity-60"
              )}
            >
              <input
                type="radio"
                name={name}
                value={option}
                checked={selected}
                disabled={off}
                onChange={() => onChange(option)}
                className="peer sr-only"
              />
              <span
                aria-hidden
                className={cn(
                  "relative h-[15px] w-[15px] shrink-0 rounded-full border-[1.5px] bg-white peer-focus-visible:ring-2 peer-focus-visible:ring-sz-accent-100",
                  isCard && "mt-px",
                  selected
                    ? isCard
                      ? "border-sz-accent-500"
                      : "border-sz-auth-action"
                    : "border-sz-n-300"
                )}
              >
                {selected && (
                  <span
                    className={cn(
                      "absolute rounded-full",
                      isCard
                        ? "inset-[2.5px] bg-sz-accent-500"
                        : "inset-[3px] bg-sz-auth-action"
                    )}
                  />
                )}
              </span>
              {isCard ? (
                <span
                  className={cn(
                    "text-[12px] text-sz-n-900",
                    selected && "font-medium"
                  )}
                >
                  {TAX_TYPE_LABEL[option]}
                  <span className="mt-0.5 block text-[11px] font-normal leading-[1.6] text-sz-n-500">
                    {TAX_TYPE_EVIDENCE_NOTE[option]}
                  </span>
                </span>
              ) : (
                TAX_TYPE_LABEL[option]
              )}
            </label>
          )
        })}
      </div>
      <p
        className={cn(
          "mt-1.5 text-sz-n-500",
          isCard ? "text-[11px]" : "text-[12px] leading-[1.6] break-keep"
        )}
      >
        {help ?? (isCard ? TAX_TYPE_HELP : TAX_TYPE_HELP_ONBOARDING)}
      </p>
    </div>
  )
}
