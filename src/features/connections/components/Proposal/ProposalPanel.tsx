import { notify } from "@/common/lib/notify"
import SuspendedTooltip from "@/common/components/Suspension/SuspendedTooltip"
import { formatDateOnly } from "@/common/utils/formatDate"
import { Button } from "@/components/ui/button"
import {
  ProposalFileChip,
  SMALL_BTN,
} from "@/features/connections/components/Proposal/ProposalParts"
import {
  effectiveStatus,
  periodLongText,
  PROPOSAL_STATUS_TEXT,
  replyDueText,
  sourceShort,
  sourceText,
} from "@/features/connections/components/Proposal/proposalView"
import type { ReceivedProposal } from "@/features/connections/services/proposalService"
import { formatMonthDay } from "@/features/connections/utils/format"
import Btn from "@/features/contracts/components/shared/Btn"
import { cn } from "@/lib/utils"
import { X } from "lucide-react"

function statusTone(proposal: ReceivedProposal) {
  const status = effectiveStatus(proposal)
  if (status === "ACCEPTED") return "font-semibold text-sz-success-text"
  if (status === "PENDING") return "text-sz-n-700"
  return "text-sz-n-500"
}

function Kv(props: { label: string; children: string; tone?: string }) {
  return (
    <div className="flex gap-2.5 border-t border-sz-n-100 py-[7px] text-[12px]">
      <span className="w-16 shrink-0 text-sz-n-500">{props.label}</span>
      <b
        className={cn(
          "min-w-0 flex-1 truncate font-medium text-sz-n-900",
          props.tone
        )}
        title={props.children}
      >
        {props.children}
      </b>
    </div>
  )
}

/**
 * S15 · S15a — 대화방 오른쪽 400px 「받은 제안서」 패널. 위 = 이 브랜드에게 받은 제안서 목록(최신이 맨 위 · 오른쪽 상태 글자),
 * 아래 = 고른 제안서 요약 · [문서로 보기] · [PDF 내려받기] · 첨부 파일 · 답하기 전이면 [거절] [수락].
 * 내용은 받은 때 사본이다. 헤더 [제안서]를 다시 누르거나 ✕로 닫힌다.
 */
export default function ProposalPanel(props: {
  proposals: Array<ReceivedProposal>
  selectedId: number
  onSelect: (proposalId: number) => void
  onClose: () => void
  onOpenDocument: (proposal: ReceivedProposal) => void
  onReject: (proposal: ReceivedProposal) => void
  onAccept: (proposal: ReceivedProposal) => void
  isSuspended: boolean
}) {
  const {
    proposals,
    selectedId,
    onSelect,
    onClose,
    onOpenDocument,
    onReject,
    onAccept,
    isSuspended,
  } = props
  const selected =
    proposals.find(proposal => proposal.proposalId === selectedId) ??
    proposals[0]
  if (!selected) return null

  const status = effectiveStatus(selected)
  const statusLine =
    status === "PENDING"
      ? `${PROPOSAL_STATUS_TEXT.PENDING} · ${replyDueText(selected.replyDueAt)}`
      : selected.respondedAt &&
          (status === "ACCEPTED" || status === "REJECTED")
        ? `${PROPOSAL_STATUS_TEXT[status]} · ${formatMonthDay(selected.respondedAt)}`
        : PROPOSAL_STATUS_TEXT[status]

  return (
    <aside className="absolute top-16 right-0 bottom-[65px] z-[5] flex w-[400px] flex-col border-b border-l border-sz-n-200 bg-white shadow-[-8px_0_24px_rgba(26,27,31,0.06)]">
      <div className="flex items-center gap-1.5 border-b border-sz-n-200 py-3 pr-3 pl-4">
        <b className="text-[13px] font-semibold text-sz-n-900">받은 제안서</b>
        <span className="text-[12px] text-sz-n-500">{proposals.length}</span>
        <button
          type="button"
          aria-label="닫기"
          onClick={onClose}
          className="ml-auto flex size-7 items-center justify-center rounded-[6px] text-sz-n-500 hover:bg-sz-n-100"
        >
          <X className="size-3.5" aria-hidden />
        </button>
      </div>

      <div className="border-b border-sz-n-200">
        {proposals.map((proposal, index) => {
          const isOn = proposal.proposalId === selected.proposalId
          return (
            <button
              key={proposal.proposalId}
              type="button"
              onClick={() => onSelect(proposal.proposalId)}
              className={cn(
                "flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-[12px]",
                index > 0 && "border-t border-sz-n-100",
                isOn ? "bg-sz-n-50" : "hover:bg-sz-n-50"
              )}
            >
              <span
                className={cn(
                  "min-w-0 flex-1 truncate",
                  isOn ? "font-semibold text-sz-n-900" : "text-sz-n-700"
                )}
              >
                {proposal.title}
              </span>
              <span className="text-[11px] whitespace-nowrap text-sz-n-500">
                {formatMonthDay(proposal.receivedAt)} · {sourceShort(proposal)}
              </span>
              <span
                className={cn(
                  "min-w-14 text-right text-[11px] whitespace-nowrap",
                  statusTone(proposal)
                )}
              >
                {PROPOSAL_STATUS_TEXT[effectiveStatus(proposal)]}
              </span>
            </button>
          )
        })}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="text-[13px] font-semibold text-sz-n-900">
          {selected.title}
        </div>
        <div className="mt-0.5 mb-2.5 text-[11px] text-sz-n-500">
          {formatDateOnly(selected.receivedAt)} {sourceText(selected)}
        </div>
        <Kv label="상태" tone={statusTone(selected)}>
          {statusLine}
        </Kv>
        <Kv label="상품">{selected.summary.product}</Kv>
        <Kv label="공구가">{selected.summary.price}</Kv>
        <Kv label="리워드">{selected.summary.reward}</Kv>
        <Kv label="공구 기간">{periodLongText(selected)}</Kv>
        {selected.summary.sample && (
          <Kv label="샘플">{selected.summary.sample}</Kv>
        )}
        {selected.summary.shipping && (
          <Kv label="배송">{selected.summary.shipping}</Kv>
        )}
        <div className="mt-3 flex gap-1.5">
          <Btn
            variant="secondary"
            className={SMALL_BTN}
            onClick={() => onOpenDocument(selected)}
          >
            문서로 보기
          </Btn>
          <Btn
            variant="secondary"
            className={SMALL_BTN}
            onClick={() =>
              notify.info("PDF는 아직 준비 중이에요", {
                message: "제안서 PDF는 서버가 준비되면 내려받을 수 있어요",
              })
            }
          >
            PDF 내려받기
          </Btn>
        </div>

        <div
          className={cn(
            "mt-[18px] text-[12px]",
            selected.files.length > 0
              ? "font-semibold text-sz-n-900"
              : "text-sz-n-500"
          )}
        >
          {selected.files.length > 0
            ? `첨부 파일 ${selected.files.length}`
            : "첨부 파일 없음"}
        </div>
        {selected.files.length > 0 && (
          <div className="mt-2 flex flex-col gap-2">
            {selected.files.map(file => (
              <ProposalFileChip key={file.fileId} file={file} />
            ))}
          </div>
        )}

        {status === "PENDING" && (
          <div className="mt-4 flex gap-1.5 border-t border-sz-n-200 pt-3.5">
            <Btn
              variant="secondary"
              className="flex-1"
              onClick={() => onReject(selected)}
            >
              거절
            </Btn>
            <SuspendedTooltip active={isSuspended} className="flex flex-1">
              <Button
                type="button"
                className="flex-1"
                disabled={isSuspended}
                onClick={() => onAccept(selected)}
              >
                수락
              </Button>
            </SuspendedTooltip>
          </div>
        )}
        <p className="mt-3.5 text-[11px] leading-normal text-sz-n-500">
          받은 때 그대로예요. 브랜드가 제안서를 고쳐도 바뀌지 않아요.
        </p>
      </div>
    </aside>
  )
}
