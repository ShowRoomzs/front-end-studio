import {
  PROPOSAL_CHANGED_TEXT,
  PROPOSAL_CHANGED_TITLE,
} from "@/common/utils/proposalUpdate"
import { InviteSheet } from "@/features/invite/components/InviteShell"
import { inviteButtonClass } from "@/features/invite/styles"

/** I1e 수락하려는 사이 제안 내용이 바뀐 때 — 수락하지 않았고, [새 내용 보기]로만 닫힌다 */
export function ChangedSheet({
  loading,
  onView,
}: {
  loading: boolean
  onView: () => void
}) {
  return (
    <InviteSheet title={PROPOSAL_CHANGED_TITLE}>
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
    </InviteSheet>
  )
}
