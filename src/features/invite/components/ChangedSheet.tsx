import {
  PROPOSAL_CHANGED_TEXT,
  PROPOSAL_CHANGED_TITLE,
} from "@/common/utils/proposalUpdate"
import { inviteButtonClass } from "@/features/invite/styles"

/**
 * I1e 수락하려는 사이 제안 내용이 바뀐 때 — 바텀 시트. 수락하지 않았고, [새 내용 보기]로만 닫힌다.
 * 덮개 · 모서리 · 손잡이는 `DeclineSheet`와 같은 시안 `.dim` · `.sheet` 값.
 */
export function ChangedSheet({
  loading,
  onView,
}: {
  loading: boolean
  onView: () => void
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div aria-hidden className="absolute inset-0 bg-[rgba(26,27,31,0.45)]" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="invite-changed-title"
        className="relative w-full max-w-[480px] rounded-t-[20px] bg-white px-6 pt-2.5 pb-[calc(24px+env(safe-area-inset-bottom))]"
      >
        <div className="mx-auto mb-3.5 h-[5px] w-9 rounded-[3px] bg-sz-n-300" />
        <h3
          id="invite-changed-title"
          className="mb-1.5 text-[19px] font-bold text-sz-n-900"
        >
          {PROPOSAL_CHANGED_TITLE}
        </h3>
        <p className="mb-3.5 text-[14px] leading-[1.6] text-sz-n-600">
          {PROPOSAL_CHANGED_TEXT}
        </p>
        <button
          type="button"
          autoFocus
          onClick={onView}
          disabled={loading}
          className={inviteButtonClass("primary")}
        >
          새 내용 보기
        </button>
      </div>
    </div>
  )
}
