import { cn } from "@/lib/utils"

/**
 * 01m 모바일 큰 버튼 — 시안 `.btn` 52px · radius 12px · 16px/600.
 *
 * 데스크톱 DS의 38px 큰 컨트롤 대신 시안 값을 쓴다 — 01m은 393×852 모바일 웹 전용 화면이고
 * DS v1.4에는 모바일 크기가 없다. 색은 DS 규칙을 따른다:
 * - black = 가입 화면의 주 버튼(I1 · I4 · I6 — DS 「검정 주 액션은 로그인 · 가입 · 온보딩에만」)
 * - accent = 스튜디오 안으로 들어간 뒤의 주 버튼(I5 · I5a — 시안 「여기부터는 스튜디오 안이라 인디고」)
 * - line = 보조(테두리)
 */
export const inviteButtonClass = (
  variant: "black" | "accent" | "line",
  extra?: string
) =>
  cn(
    "flex h-[52px] w-full items-center justify-center gap-2 rounded-[12px] border text-[16px] font-semibold transition-colors",
    "disabled:cursor-not-allowed",
    variant === "black" &&
      cn(
        "border-sz-auth-action bg-sz-auth-action text-white",
        "hover:enabled:border-sz-auth-action-hover hover:enabled:bg-sz-auth-action-hover",
        "disabled:border-sz-n-100 disabled:bg-sz-n-100 disabled:text-sz-n-400"
      ),
    variant === "accent" &&
      cn(
        "border-sz-accent-500 bg-sz-accent-500 text-white",
        "hover:enabled:border-sz-accent-600 hover:enabled:bg-sz-accent-600",
        "disabled:border-sz-n-100 disabled:bg-sz-n-100 disabled:text-sz-n-400"
      ),
    variant === "line" &&
      "border-sz-n-300 bg-white text-sz-n-900 hover:enabled:bg-sz-n-50 disabled:opacity-60",
    extra
  )

/** 시안 `.fine` — 버튼 · 카드 아래 작은 안내(단어 단위 줄바꿈, v0.3) */
export const inviteFineClass =
  "mt-2.5 text-[12px] leading-[1.6] break-keep text-sz-n-500"

/** 시안 `.lead` */
export const inviteLeadClass =
  "mb-[18px] text-[14px] leading-[1.6] text-sz-n-600"

/** 시안 `h2` — 결과 화면 제목(20px) */
export const inviteTitleClass =
  "mt-3.5 mb-2 text-[20px] leading-[1.38] font-bold tracking-[-0.4px] text-sz-n-900"
