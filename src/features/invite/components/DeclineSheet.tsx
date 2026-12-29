import { useEffect } from "react"

import { inviteButtonClass } from "@/features/invite/styles"

/**
 * I6 [관심 없어요] 확인 — 바텀 시트. 이유는 묻지 않는다(스튜디오 안 거절과 같게).
 * 덮개 rgba(26,27,31,.45) · 위 모서리 20px · 손잡이 36×5 — 시안 `.dim` · `.sheet` 값.
 */
export function DeclineSheet({
  brandName,
  sending,
  error,
  onCancel,
  onConfirm,
}: {
  brandName: string
  sending: boolean
  error: string | null
  onCancel: () => void
  onConfirm: () => void
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !sending) onCancel()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onCancel, sending])

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div
        aria-hidden
        className="absolute inset-0 bg-[rgba(26,27,31,0.45)]"
        onClick={sending ? undefined : onCancel}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="invite-decline-title"
        className="relative w-full max-w-[480px] rounded-t-[20px] bg-white px-6 pt-2.5 pb-[calc(24px+env(safe-area-inset-bottom))]"
      >
        <div className="mx-auto mb-3.5 h-[5px] w-9 rounded-[3px] bg-sz-n-300" />
        <h3
          id="invite-decline-title"
          className="mb-1.5 text-[19px] font-bold text-sz-n-900"
        >
          관심 없다고 알릴까요?
        </h3>
        <p className="mb-3.5 text-[14px] leading-[1.6] text-sz-n-600">
          {brandName}에 거절로 전해져요. 보낸 뒤에는 되돌릴 수 없어요.
        </p>
        {error && (
          <p role="alert" className="mb-3 text-[12px] text-sz-danger-text">
            {error}
          </p>
        )}
        <div className="grid grid-cols-[1fr_1.4fr] items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={sending}
            className={inviteButtonClass("line")}
          >
            닫기
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={sending}
            className={inviteButtonClass("primary")}
          >
            {sending && (
              <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/35 border-t-white" />
            )}
            보내기
          </button>
        </div>
      </div>
    </div>
  )
}
