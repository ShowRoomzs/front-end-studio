import type { ReactNode } from "react"

import { cn } from "@/lib/utils"
import { Wordmark } from "@/common/components/Auth/Wordmark"

/**
 * 01m 모바일 틀 — 시안 `.view` = 내려 보는 본문 + 아래 고정 버튼 줄(`.foot`).
 *
 * 393px 기준이지만 폭을 고정하지 않고 휴대폰 폭에 맞춘다. PC로 열면 480px로 가운데 둔다.
 */
export function InviteShell({
  children,
  footer,
  flush = false,
  overlay,
}: {
  children: ReactNode
  /** 아래 고정 버튼 줄 */
  footer?: ReactNode
  /** I1 제안서처럼 본문 여백 없이 섹션이 가장자리까지 닿을 때 */
  flush?: boolean
  /** 바텀 시트처럼 화면 위에 얹는 것 */
  overlay?: ReactNode
}) {
  return (
    <div className="flex min-h-dvh justify-center bg-white text-sz-n-900">
      <div className="flex min-h-dvh w-full max-w-[480px] flex-col">
        <main
          className={cn("flex flex-1 flex-col", !flush && "px-6 pt-2 pb-2.5")}
        >
          {children}
        </main>
        {footer && (
          <footer className="sticky bottom-0 z-10 border-t border-sz-n-100 bg-white px-6 pt-3 pb-[calc(14px+env(safe-area-inset-bottom))]">
            {footer}
          </footer>
        )}
      </div>
      {overlay}
    </div>
  )
}

/**
 * 시안 `.top` — 워드마크 112×12 + 세로선 + 「쇼룸 스튜디오」.
 * I2 로그인은 01 로그인처럼 로즈레드, 스튜디오 안 결과 화면(I5 · I5a · I7)은 검정.
 */
export function InviteTopBar({ tone = "dark" }: { tone?: "dark" | "studio" }) {
  return (
    <div className="flex h-11 shrink-0 items-center gap-2">
      <Wordmark width={112} height={12} tone={tone} />
      <span className="border-l border-sz-n-300 pl-2 text-[12px] text-sz-n-500">
        쇼룸 스튜디오
      </span>
    </div>
  )
}

/**
 * 브랜드 프로필 이미지 — 없으면 회색 원 + 가게 모양 선 그림(Y-16 · Z-1).
 */
export function BrandAvatar({
  src,
  size,
  className,
}: {
  src: string | null
  size: number
  className?: string
}) {
  if (src) {
    return (
      <img
        src={src}
        alt=""
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className={cn(
          "shrink-0 rounded-full border border-sz-n-200 object-cover",
          className
        )}
      />
    )
  }
  return (
    <span
      aria-hidden
      style={{ width: size, height: size }}
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full border border-sz-n-200 bg-sz-n-100 text-sz-n-400",
        className
      )}
    >
      <svg
        viewBox="0 0 24 24"
        width={Math.round(size * 0.5)}
        height={Math.round(size * 0.5)}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 9.5 5.5 4h13L20 9.5" />
        <path d="M4 9.5a2.67 2.67 0 0 0 5.33 0 2.67 2.67 0 0 0 5.34 0 2.67 2.67 0 0 0 5.33 0" />
        <path d="M5.5 12v8h13v-8" />
        <path d="M10 20v-4.5h4V20" />
      </svg>
    </span>
  )
}

/** 시안 `.bnr` — I2 · I3 · I4 위 초대 띠 */
export function InviteBanner({
  brandName,
  brandImageUrl,
  className,
}: {
  brandName: string
  brandImageUrl: string | null
  className?: string
}) {
  return (
    <div
      className={cn(
        "mt-1.5 mb-4 flex items-center gap-2.5 rounded-[10px] border border-sz-n-200 bg-sz-n-50 px-3 py-2.5 text-left",
        className
      )}
    >
      <BrandAvatar src={brandImageUrl} size={36} />
      <div className="min-w-0">
        <b className="block truncate text-[13px] font-semibold text-sz-n-900">
          {brandName}의 공구 제안
        </b>
        <span className="mt-px block text-[12px] text-sz-n-600">
          신청을 마치면 요청함에 들어가 있어요
        </span>
      </div>
    </div>
  )
}

/** 시안 `.done` — 56px 회색 원 + 체크 */
export function DoneMark() {
  return (
    <div className="mx-auto mt-11 mb-1 flex h-14 w-14 items-center justify-center rounded-full bg-sz-n-100">
      <svg
        width="26"
        height="26"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-sz-n-900"
        aria-hidden
      >
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    </div>
  )
}

/** 시안 `.card` + `.kv` — 제안서 · 회신 기한 두 줄 */
export function InviteSummaryCard({
  head,
  rows,
  className,
}: {
  head?: ReactNode
  rows: Array<{ label: string; value: string }>
  className?: string
}) {
  return (
    <div
      className={cn(
        "mb-2.5 rounded-[12px] border border-sz-n-200 px-4 py-3",
        className
      )}
    >
      {head}
      <dl className="grid grid-cols-[72px_1fr] gap-x-2.5 gap-y-[7px] text-[13px]">
        {rows.map(row => (
          <div key={row.label} className="contents">
            <dt className="text-sz-n-500">{row.label}</dt>
            <dd className="font-medium text-sz-n-900">{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
