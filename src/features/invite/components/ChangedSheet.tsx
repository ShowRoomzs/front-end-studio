import {
  PROPOSAL_CHANGED_TEXT,
  PROPOSAL_CHANGED_TITLE,
} from "@/common/utils/proposalUpdate"
import { AlertModal, ModalButton } from "@/features/auth/components/AlertModal"

/** I1e 수락하려는 사이 제안 내용이 바뀐 때 — 수락하지 않았고, [새 내용 보기]로만 닫힌다 */
export function ChangedSheet({ onView }: { onView: () => void }) {
  return (
    <AlertModal
      sheet
      title={PROPOSAL_CHANGED_TITLE}
      actions={
        <ModalButton variant="primary" onClick={onView}>
          새 내용 보기
        </ModalButton>
      }
    >
      {PROPOSAL_CHANGED_TEXT}
    </AlertModal>
  )
}
