import { cn } from "@/lib/utils"

/**
 * 신청(01b) · 온보딩(02)의 폼 컨트롤 — 시안 값 그대로 입력 44px · 버튼 46px · 모서리 8px · 14px(12.29 결정 7-66).
 */

/** 제안 링크(01m) — 48px · 16px(15px이면 아이폰이 화면을 확대한다) */
const MOBILE_BOX =
  "group-data-mobile/auth:h-12 group-data-mobile/auth:rounded-[10px] group-data-mobile/auth:text-[16px]"

/** 시안 `.inp` — 폼 컨트롤 공통 스타일 */
export const authInputClass = (hasError?: boolean, extra?: string) =>
  cn(
    "h-11 w-full rounded-[8px] border bg-white px-3.5 text-[14px] text-sz-n-900 outline-none",
    "placeholder:text-sz-n-400 transition-[color,box-shadow,border-color]",
    "disabled:cursor-not-allowed disabled:border-sz-n-200 disabled:bg-sz-n-100 disabled:text-sz-n-400",
    MOBILE_BOX,
    hasError
      ? "border-sz-danger-text focus:border-sz-danger-text focus:ring-[3px] focus:ring-sz-danger-bg"
      : "border-sz-n-300 hover:enabled:border-sz-n-400 focus:border-sz-accent-500 focus:ring-[3px] focus:ring-sz-accent-50",
    extra
  )

/**
 * 시안 `select.inp` — 셀렉트 화살표.
 *
 * 브라우저 기본 화살표는 OS·브라우저마다 위치와 모양이 달라 시안과 어긋난다(가장자리에
 * 바짝 붙어 그려진다). 시안은 화살표를 직접 그려 **오른쪽에서 12px** 안쪽에 두므로,
 * `appearance-none`으로 기본 화살표를 지우고 이 배경을 대신 깐다.
 *
 * Tailwind 임의값으로는 데이터 URI가 파싱되지 않아 인라인 스타일로 넣는다.
 * 함께 쓸 클래스: `authInputClass(hasError, "appearance-none pr-8")`
 */
export const SELECT_CHEVRON_STYLE = {
  backgroundImage:
    "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='10' height='6'><path d='M0 0L5 6L10 0Z' fill='%237B7F89'/></svg>\")",
  backgroundRepeat: "no-repeat",
  backgroundPosition: "right 12px center",
} as const

/** 시안 `.inp.ro` — 읽기 전용 표시용(플랫폼 고정·쇼룸 주소·예금주 등). input이 아니라 div로 렌더한다. */
export const authReadonlyBoxClass = () =>
  cn(
    "flex h-11 w-full items-center justify-between rounded-[8px] border border-sz-n-200",
    "bg-sz-n-50 px-3.5 text-[14px] text-sz-n-600",
    MOBILE_BOX
  )

/** 큰 버튼 — 주(`--sz-auth-action` = 인디고) / DS `.btn-secondary` 색 · 46px */
export const authButtonClass = (variant: "primary" | "line", extra?: string) =>
  cn(
    "flex h-[46px] items-center justify-center gap-2 rounded-[8px] border text-[14px] font-semibold transition-colors",
    variant === "primary"
      ? cn(
          "border-sz-auth-action bg-sz-auth-action text-white",
          "hover:enabled:border-sz-auth-action-hover hover:enabled:bg-sz-auth-action-hover",
          "disabled:cursor-not-allowed disabled:border-sz-n-200 disabled:bg-sz-n-100 disabled:text-sz-n-400"
        )
      : cn(
          "border-sz-n-300 bg-white text-sz-n-900",
          "hover:enabled:bg-sz-n-100",
          "disabled:cursor-not-allowed disabled:opacity-60"
        ),
    extra
  )
