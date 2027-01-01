import { DS_SELECT_CHEVRON_STYLE } from "@/common/styles/formControls"
import { cn } from "@/lib/utils"

/*
  시안 ui-studio-06-account의 `.btn` · `.inp` 규격.
  크기는 1231 시안 12 값 — 모달 아래 버튼 32px(기본) · 카드 안 버튼 28px(`sm`) · 입력 36px.
*/

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger"

const BUTTON_VARIANT: Record<ButtonVariant, string> = {
  primary: "bg-sz-accent-500 text-white hover:enabled:bg-sz-accent-600",
  secondary:
    "border border-sz-n-300 bg-white text-sz-n-900 hover:enabled:bg-sz-n-100",
  ghost: "bg-transparent text-sz-n-600 hover:enabled:bg-sz-n-100",
  danger: "bg-sz-danger-text text-white hover:enabled:bg-[#8f2828]",
}

/** 버튼 — `md` 32px · 12px(모달 아래) · `sm` 28px · 11px(시안 `.btn-sm` · 카드 안). 비활성은 회색 상자 */
export function buttonClass(
  variant: ButtonVariant,
  extra?: string,
  size: "md" | "sm" = "md"
) {
  return cn(
    "inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-[6px] font-medium",
    "disabled:cursor-not-allowed disabled:border disabled:border-sz-n-200 disabled:bg-sz-n-100 disabled:text-sz-n-400",
    size === "sm" ? "h-7 px-2.5 text-[11px]" : "h-8 px-3.5 text-[12px]",
    BUTTON_VARIANT[variant],
    extra
  )
}

/** 시안 12 `.inp` — 36px · 패딩 0/12 · 오류면 위험색 테두리 */
export function inputClass(hasError?: boolean, extra?: string) {
  return cn(
    "h-9 w-full rounded-[6px] border bg-white px-3 py-1.5 text-[13px] text-sz-n-900 outline-none placeholder:text-sz-n-400",
    hasError
      ? "border-sz-danger-text"
      : "border-sz-n-300 focus:border-sz-accent-500 focus:ring-[3px] focus:ring-sz-accent-50",
    extra
  )
}

/** 시안 `.inp.sel` 화살표 */
export const SELECT_CHEVRON_STYLE = DS_SELECT_CHEVRON_STYLE
