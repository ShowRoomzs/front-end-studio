import { SysLine } from "@/features/connections/components/IssueThread/SystemCard"
import {
  ProposalBox,
  ProposalFileChip,
  ProposalFooter,
} from "@/features/connections/components/Proposal/ProposalParts"
import type {
  ProposalFile,
  ReceivedProposal,
} from "@/features/connections/services/proposalService"
import {
  formatMessageTime,
  formatMonthDay,
} from "@/features/connections/utils/format"
import { cn } from "@/lib/utils"

/** 수락한 연결 요청 첫 카드(서버 CONNECTION_REQUEST_ACCEPTED 카드 · `card.connectionRequest`) */
export interface RequestFirstCardData {
  requestedAt: string
  connectedAt: string
  message: string | null
  /** 붙어 온 제안서 — 없으면 null */
  proposal: ReceivedProposal | null
  files: Array<ProposalFile>
}

interface ProposalActions {
  isSuspended: boolean
  selectedId: number | null
  onView: (proposal: ReceivedProposal) => void
  onReject: (proposal: ReceivedProposal) => void
  onAccept: (proposal: ReceivedProposal) => void
}

/**
 * S14 — 수락한 연결 요청은 대화 맨 위 첫 카드로 남는다(500px · 가운데) — 브랜드 메시지 · 제안서 · 첨부(파트너센터 04 A12와 같은 규칙).
 * 붙어 온 제안서가 있으면 카드 아래 줄에서 회신 기한까지 [거절] [수락]. 카드 아래 회색 한 줄 「MM.DD 연결 요청을 수락했어요」.
 */
export function RequestFirstCard(
  props: ProposalActions & {
    card: RequestFirstCardData
  }
) {
  const { card, isSuspended, selectedId, onView, onReject, onAccept } = props
  const proposal = card.proposal
  return (
    <>
      <div
        className={cn(
          "w-[500px] max-w-full self-center rounded-[8px] border border-sz-n-200 bg-white px-4 pt-3.5 text-left",
          proposal ? "pb-0" : "pb-3.5",
          proposal &&
            selectedId === proposal.sendId &&
            "border-sz-accent-500 shadow-[0_0_0_1px_var(--color-sz-accent-500)]"
        )}
      >
        <div className="flex items-center justify-between gap-2.5 text-[12px]">
          <b className="font-semibold text-sz-n-900">연결 요청</b>
          <span className="text-[11px] whitespace-nowrap text-sz-n-500">
            {formatMonthDay(card.requestedAt)} 받음 ·{" "}
            {formatMonthDay(card.connectedAt)} 연결
          </span>
        </div>
        {card.message && (
          <p className="mt-2 text-[13px] leading-[1.6] break-words whitespace-pre-wrap text-sz-n-900">
            {card.message}
          </p>
        )}
        {proposal && (
          <ProposalBox
            proposal={proposal}
            variant="first"
            onView={() => onView(proposal)}
          />
        )}
        {card.files.length > 0 && (
          <div className="mt-2 flex gap-2">
            {card.files.map(file => (
              <ProposalFileChip
                key={file.attachmentId}
                file={file}
                small
                className="flex-1"
              />
            ))}
          </div>
        )}
        {proposal && (
          <ProposalFooter
            proposal={proposal}
            isSuspended={isSuspended}
            onReject={() => onReject(proposal)}
            onAccept={() => onAccept(proposal)}
            className="-mx-4 mt-3"
          />
        )}
      </div>
      <SysLine>
        {formatMonthDay(card.connectedAt)} 연결 요청을 수락했어요
      </SysLine>
    </>
  )
}

/**
 * S14 아래 · S15a — 연결된 뒤 대화로 받은 제안서(서버 PROPOSAL_SENT 카드). 브랜드 쪽(왼쪽) 360px 제안서 카드 + 아래 줄 상태.
 * [제안서 보기]로 패널에서 고른 카드는 인디고 테두리.
 */
export function ThreadProposalCard(
  props: ProposalActions & {
    proposal: ReceivedProposal
    /** 바로 앞 말풍선과 한 묶음 — 이름을 다시 쓰지 않고 붙인다(시안 S14 `.rqc-in`) */
    grouped?: boolean
  }
) {
  const { proposal, isSuspended, selectedId, onView, onReject, onAccept } =
    props
  const { grouped = false } = props
  return (
    <div className={cn("max-w-[56%] min-w-0 self-start", grouped && "-mt-2.5")}>
      {!grouped && (
        <div className="mb-1 text-[11px] text-sz-n-500">
          {proposal.brandName}
        </div>
      )}
      <div className="flex items-end gap-1.5">
        <div className="min-w-0">
          <div
            className={cn(
              "w-[360px] max-w-full rounded-[8px] border border-sz-n-200 bg-white text-left",
              selectedId === proposal.sendId &&
                "border-sz-accent-500 shadow-[0_0_0_1px_var(--color-sz-accent-500)]"
            )}
          >
            <ProposalBox
              proposal={proposal}
              variant="inCard"
              onView={() => onView(proposal)}
            />
            <ProposalFooter
              proposal={proposal}
              isSuspended={isSuspended}
              onReject={() => onReject(proposal)}
              onAccept={() => onAccept(proposal)}
            />
          </div>
        </div>
        <span className="shrink-0 text-[11px] whitespace-nowrap text-sz-n-400">
          {formatMessageTime(proposal.receivedAt)}
        </span>
      </div>
    </div>
  )
}
