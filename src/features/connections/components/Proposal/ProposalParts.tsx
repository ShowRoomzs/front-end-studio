import SuspendedTooltip from "@/common/components/Suspension/SuspendedTooltip"
import {
  cardSubText,
  effectiveStatus,
  pendingText,
  resolvedText,
} from "@/features/connections/components/Proposal/proposalView"
import type {
  ProposalFile,
  ReceivedProposal,
} from "@/features/connections/services/proposalService"
import { getAttachmentIcon } from "@/features/connections/utils/attachmentIcon"
import { downloadRequestAttachment } from "@/features/connections/utils/download"
import {
  formatBytes,
  formatMonthDay,
} from "@/features/connections/utils/format"
import { Button } from "@/components/ui/button"
import Btn from "@/features/contracts/components/shared/Btn"
import { cn } from "@/lib/utils"

/** 시안 `.btn-sm` — 28px · 좌우 10px · 11px */
export const SMALL_BTN = "h-7 px-2.5 text-[11px]"

/**
 * 제안서 · 연결 요청 첨부 파일(시안 `.file-chip` · 누르면 내려받기).
 * 첨부는 연결 요청에 붙어 온 것이다 — `GET /v1/creator/connection-requests/attachments/{id}/download`로 매번 새로 서명받는다.
 */
export function ProposalFileChip(props: {
  file: ProposalFile
  className?: string
}) {
  const { file, className } = props
  const icon = getAttachmentIcon(file.extension || file.name)
  return (
    <button
      type="button"
      onClick={() => void downloadRequestAttachment(file.attachmentId)}
      className={cn(
        "flex min-w-0 items-center gap-2.5 rounded-[6px] border border-sz-n-200 bg-white px-2.5 py-2 text-left hover:bg-sz-n-50",
        className
      )}
    >
      <span
        className={cn(
          "flex size-7 shrink-0 items-center justify-center rounded-[6px] text-[7px] font-bold text-white",
          icon.colorClass
        )}
      >
        {icon.label}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[12px] font-semibold text-sz-n-900">
          {file.name}
        </span>
        <span className="mt-0.5 block text-[11px] text-sz-n-500">
          {formatBytes(file.sizeBytes)}
        </span>
      </span>
    </button>
  )
}

/** 시안 `.rqc-p` — 「제안서」 · 제목 · 「상품 N개 · 공구 …」 + [제안서 보기] */
export function ProposalBox(props: {
  proposal: ReceivedProposal
  onView: () => void
  /** 카드 안(테두리 없는 흰 바탕) · 요청함(흰 바탕 + 테두리) · 첫 카드(회색 바탕 + 테두리) */
  variant: "first" | "inCard" | "request"
}) {
  const { proposal, onView, variant } = props
  return (
    <div
      className={cn(
        "flex items-center gap-3",
        variant === "inCard"
          ? "px-3.5 py-3"
          : "rounded-[6px] border border-sz-n-200 px-3 py-2.5",
        variant === "first" && "mt-3 bg-sz-n-50",
        variant === "request" && "bg-white"
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="flex justify-between gap-2 text-[11px] text-sz-n-500">
          <span>제안서</span>
          {proposal.modifiedAt && (
            <span className="tabular-nums">
              {formatMonthDay(proposal.modifiedAt)} 수정
            </span>
          )}
        </div>
        <div className="mt-0.5 truncate text-[12px] font-semibold text-sz-n-900">
          {proposal.title}
        </div>
        <div className="mt-px truncate text-[11px] text-sz-n-600">
          {cardSubText(proposal)}
        </div>
      </div>
      <Btn
        variant="secondary"
        className={cn(SMALL_BTN, "shrink-0")}
        onClick={onView}
      >
        제안서 보기
      </Btn>
    </div>
  )
}

/**
 * 카드 아래 줄(시안 `.rqc-a`) — 답하기 전 「MM.DD까지 답해 주세요」 + [거절] [수락] · 수락 뒤 초록 바탕 「MM.DD에 수락했어요」 ·
 * 거절 · 기한 지남 · 거둬들임은 회색 글자만(S14 · S18 · S18a).
 */
export function ProposalFooter(props: {
  proposal: ReceivedProposal
  isSuspended: boolean
  onReject: () => void
  onAccept: () => void
  className?: string
}) {
  const { proposal, isSuspended, onReject, onAccept, className } = props
  const status = effectiveStatus(proposal)

  if (status === "PENDING" && !proposal.canRespond) {
    return (
      <div
        className={cn(
          "flex items-center border-t border-sz-n-200 px-3.5 py-2.5",
          className
        )}
      >
        <span className="flex-1 text-[12px] text-sz-n-600">
          {pendingText(proposal)}
        </span>
      </div>
    )
  }

  if (status === "PENDING") {
    return (
      <div
        className={cn(
          "flex items-center gap-1.5 border-t border-sz-n-200 px-3.5 py-2.5",
          className
        )}
      >
        <span className="flex-1 text-[12px] text-sz-n-600">
          {pendingText(proposal)}
        </span>
        <Btn variant="secondary" className={SMALL_BTN} onClick={onReject}>
          거절
        </Btn>
        <SuspendedTooltip active={isSuspended}>
          <Button
            type="button"
            className={SMALL_BTN}
            disabled={isSuspended}
            onClick={onAccept}
          >
            수락
          </Button>
        </SuspendedTooltip>
      </div>
    )
  }

  const accepted = status === "ACCEPTED"
  return (
    <div
      className={cn(
        "flex items-center px-3.5 py-2",
        accepted
          ? "rounded-b-[8px] bg-sz-success-bg"
          : "border-t border-sz-n-200",
        className
      )}
    >
      <span
        className={cn(
          "flex-1 text-[12px]",
          accepted ? "font-semibold text-sz-success-text" : "text-sz-n-600"
        )}
      >
        {resolvedText(proposal)}
      </span>
    </div>
  )
}
