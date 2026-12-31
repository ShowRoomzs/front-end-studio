import type { ReactNode } from "react"

import BrandAvatar from "@/common/components/BrandAvatar/BrandAvatar"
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
  footerClassName,
  flush = false,
  overlay,
}: {
  children: ReactNode
  /** 아래 고정 버튼 줄 */
  footer?: ReactNode
  footerClassName?: string
  /** I1 제안서처럼 본문 여백 없이 섹션이 가장자리까지 닿을 때 */
  flush?: boolean
  /** 바텀 시트처럼 화면 위에 얹는 것 */
  overlay?: ReactNode
}) {
  return (
    <div className="flex min-h-dvh justify-center bg-white [line-height:normal] text-sz-n-900">
      <div className="flex min-h-dvh w-full max-w-[480px] flex-col">
        <main className={cn("flex-1", !flush && "px-6 pt-2 pb-2.5")}>
          {children}
        </main>
        {footer && (
          <footer
            className={cn(
              "sticky bottom-0 z-10 border-t border-sz-n-100 bg-white px-6 pt-3 pb-[calc(14px+env(safe-area-inset-bottom))]",
              footerClassName
            )}
          >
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
 */
export function InviteTopBar() {
  return (
    <div className="flex h-11 shrink-0 items-center gap-2">
      <Wordmark width={112} height={12} />
      <span className="border-l border-sz-n-300 pl-2 text-[12px] text-sz-n-500">
        쇼룸 스튜디오
      </span>
    </div>
  )
}

/** 시안 `.bnr` — I2 ~ I4 · I6 위 초대 띠 */
export function InviteBanner({
  brandName,
  brandImageUrl,
  productSummary,
  className,
}: {
  brandName: string
  brandImageUrl: string | null
  /** 둘째 줄 「수분 크림 60ml 외 2종」 */
  productSummary: string
  className?: string
}) {
  return (
    <div
      className={cn(
        "mt-1.5 mb-4 flex items-center gap-2.5 rounded-[10px] border border-sz-n-200 bg-sz-n-50 px-3 py-2.5 text-left",
        className
      )}
    >
      <BrandAvatar imageUrl={brandImageUrl} className="size-9" />
      <div className="min-w-0">
        <b className="block truncate text-[13px] font-semibold text-sz-n-900">
          {brandName}의 공구 제안
        </b>
        <span className="mt-px block truncate text-[12px] text-sz-n-600">
          {productSummary}
        </span>
      </div>
    </div>
  )
}

/** 시안 `.done` — 56px 회색 원 + 체크(거절은 ✕) */
export function DoneMark({ kind = "done" }: { kind?: "done" | "declined" }) {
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
        <path
          d={
            kind === "done" ? "M5 12.5l4.5 4.5L19 7.5" : "M7 7l10 10M17 7L7 17"
          }
        />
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

/**
 * 시안 `.dim` · `.sheet` — 아래에서 올라오는 창. `onDismiss`가 없으면 안의 버튼으로만 닫힌다.
 */
export function InviteSheet(props: {
  title: string
  onDismiss?: () => void
  children: ReactNode
}) {
  const { title, onDismiss, children } = props
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div
        aria-hidden
        onClick={onDismiss}
        className="absolute inset-0 bg-[rgba(26,27,31,0.45)]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onKeyDown={event => {
          if (event.key === "Escape") onDismiss?.()
        }}
        className="relative w-full max-w-[480px] rounded-t-[20px] bg-white px-6 pt-2.5 pb-[calc(24px+env(safe-area-inset-bottom))] [line-height:normal] text-sz-n-900"
      >
        <div className="mx-auto mb-3.5 h-[5px] w-9 rounded-[3px] bg-sz-n-300" />
        <h3 className="mb-1.5 text-[19px] font-bold">{title}</h3>
        {children}
      </div>
    </div>
  )
}
