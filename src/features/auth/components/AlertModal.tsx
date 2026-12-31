import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/**
 * 알림 창 — 시안 01 `.modal-alert` · 01b `.mdl`(12.29 결정 7-66).
 * 400px · 모서리 16 · 왼쪽 맞춤 · 제목 18 · 설명 14 · 버튼 44px이 너비에 가득. 아이콘과 ✕는 두지 않는다.
 *
 * 로그인 결과(심사 중 · 반려 · 신청 이력 없음 등)와 신청 단계의 안내는 전부 별도 페이지가 아니라
 * 기본 화면 위에 얹히는 창이다(기능요구사항 §7-1). 라우팅을 만들지 말 것.
 *
 * `sheet` — 제안 초대(01m)의 휴대폰 화면에서는 같은 내용을 아래에서 올라오는 창으로 보여 준다(시안 `.sheet`).
 */
export function AlertModal({
  title,
  children,
  actions,
  sheet = false,
}: {
  title: string
  children: ReactNode
  actions: ReactNode
  sheet?: boolean
}) {
  if (sheet) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="fixed inset-0 z-50 flex items-end justify-center bg-[rgba(26,27,31,0.45)]"
      >
        <div className="w-full max-w-[480px] rounded-t-[20px] bg-white px-6 pt-2.5 pb-[calc(24px+env(safe-area-inset-bottom))]">
          <div className="mx-auto mb-3.5 h-[5px] w-9 rounded-[3px] bg-sz-n-300" />
          <h2 className="mb-1.5 text-[19px] font-bold text-sz-n-900">
            {title}
          </h2>
          <div className="mb-3.5 text-[14px] leading-[1.6] break-keep text-sz-n-600">
            {children}
          </div>
          <div className="flex gap-2 [&>button]:h-[52px] [&>button+button]:flex-[1.4] [&>button]:rounded-[12px] [&>button]:text-[16px]">
            {actions}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(26,27,31,0.45)] px-4"
    >
      <div
        className="w-[400px] max-w-full rounded-[16px] bg-white px-6 pt-7 pb-6 text-left"
        style={{ boxShadow: "var(--sz-shadow-popover)" }}
      >
        <h2 className="mb-2 text-[18px] leading-[1.4] font-bold tracking-[-0.2px] text-sz-n-900">
          {title}
        </h2>
        <div className="text-[14px] leading-[1.65] break-keep text-sz-n-600">
          {children}
        </div>
        <div className="mt-6 flex gap-2">{actions}</div>
      </div>
    </div>
  )
}

/** 창 버튼 — 시안 `.mdl-f .btn` 44px · 14px/600 · 개수와 상관없이 너비에 가득 */
export function ModalButton({
  variant,
  onClick,
  children,
}: {
  variant: "primary" | "line"
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex h-11 flex-1 cursor-pointer items-center justify-center rounded-[8px] border px-3.5 text-[14px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sz-accent-500",
        variant === "primary"
          ? "border-sz-auth-action bg-sz-auth-action text-white hover:border-sz-auth-action-hover hover:bg-sz-auth-action-hover"
          : "border-sz-n-300 bg-white text-sz-n-900 hover:bg-sz-n-100"
      )}
    >
      {children}
    </button>
  )
}
