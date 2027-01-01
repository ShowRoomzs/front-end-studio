import { ModalShell } from "@/common/components/ModalShell/ModalShell"
import { SALE_METHOD_LABEL } from "@/common/utils/proposalContent"
import {
  PROPOSAL_CHANGED_TEXT,
  PROPOSAL_CHANGED_TITLE,
} from "@/common/utils/proposalUpdate"
import { EXTERNAL_LINK_TERMS } from "@/features/connections/components/Proposal/proposalView"
import type { ReceivedProposal } from "@/features/connections/services/proposalService"
import { formatMonthDay } from "@/features/connections/utils/format"
import Btn from "@/features/contracts/components/shared/Btn"
import { BTN_BASE } from "@/features/contracts/components/shared/styles"
import { cn } from "@/lib/utils"
import { Check } from "lucide-react"
import { useState, type ReactNode } from "react"

/** 시안 04 `.btn-danger`(이 화면) — 흰 바탕 · 위험색 글자 · 옅은 빨강 테두리 */
const BTN_DANGER_OUTLINE = `${BTN_BASE} border border-[#E9C9C9] bg-white text-sz-danger-text hover:bg-sz-danger-bg`

/** 받침이 있으면 앞, 없으면 뒤 — 「데일리코스와」 · 「퓨어랩과」 · 「…제안을」 */
function josa(word: string, withFinal: string, withoutFinal: string) {
  const code = word.charCodeAt(word.length - 1)
  const hasFinal = code >= 0xac00 && code <= 0xd7a3 && (code - 0xac00) % 28 > 0
  return `${word}${hasFinal ? withFinal : withoutFinal}`
}

/** 시안 `.modal-b` 본문 — 12px · 줄간 1.7 · n-700 · 굵은 글자 n-900 */
function Body(props: { children: ReactNode }) {
  return (
    <div className="text-[12px] leading-[1.7] break-keep text-sz-n-700 [&_b]:font-semibold [&_b]:text-sz-n-900">
      {props.children}
    </div>
  )
}

/** 시안 `.mq` — 핵심 조건 3줄(상품 · 희망 공구 기간 · 리워드) */
function KeyTerms(props: { proposal: ReceivedProposal }) {
  const { proposal } = props
  const rows = [
    ["상품", proposal.summary.product],
    ["희망 공구 기간", proposal.period ?? "—"],
    ["리워드", proposal.summary.reward],
    ...(proposal.saleMethod === "EXTERNAL_LINK"
      ? [["판매 방식", SALE_METHOD_LABEL.EXTERNAL_LINK]]
      : []),
  ]
  return (
    <div className="my-3 rounded-[6px] border border-sz-n-200 bg-sz-n-50 px-3 py-2.5">
      {rows.map(([label, value]) => (
        <div key={label} className="flex gap-2.5 leading-[1.9]">
          <span className="w-[84px] shrink-0 text-sz-n-500">{label}</span>
          <b className="font-medium text-sz-n-900">{value}</b>
        </div>
      ))}
    </div>
  )
}

/** 수락한 다음 — 공구 전용 링크 제안(S16a)은 SHOWROOMZ에서 계약하지 않는다 */
const afterAcceptText = (proposal: ReceivedProposal) =>
  proposal.saleMethod === "EXTERNAL_LINK"
    ? EXTERNAL_LINK_TERMS
    : "수락은 계약이 아니에요. 최종 조건은 브랜드가 보내는 계약서에서 확인하고 서명해요."

/**
 * S12b · S12c — 제안서가 붙은 연결 요청의 수락 확인 창. 기본은 연결만 수락하고, 체크를 켜면 붙어 온 제안서도 함께 수락한다
 * (핵심 조건 3줄 · 「수락은 계약이 아니에요 …」가 펼쳐지고 버튼 글이 [함께 수락하기]로). 제안서 없는 요청은 이 창 없이 바로 수락한다(S12a).
 */
export function AcceptRequestModal(props: {
  brandName: string
  proposal: ReceivedProposal
  isPending: boolean
  onClose: () => void
  onSubmit: (acceptProposal: boolean) => void
}) {
  const { brandName, proposal, isPending, onClose, onSubmit } = props
  const [withProposal, setWithProposal] = useState(false)

  return (
    <ModalShell
      isOpen
      title="연결 요청을 수락할까요?"
      width={440}
      onClose={onClose}
      bodyClassName="p-5"
      footer={
        <>
          <Btn variant="secondary" onClick={onClose}>
            닫기
          </Btn>
          <Btn
            variant="primary"
            isLoading={isPending}
            onClick={() => onSubmit(withProposal)}
          >
            {withProposal ? "함께 수락하기" : "수락하기"}
          </Btn>
        </>
      }
    >
      <Body>
        {josa(brandName, "과", "와")} 대화가 열려요. 붙어 온 제안서는 대화 맨 위
        카드에서 따로 답할 수 있어요.
      </Body>
      <button
        type="button"
        role="checkbox"
        aria-checked={withProposal}
        onClick={() => setWithProposal(current => !current)}
        className={cn(
          "mt-3.5 flex w-full cursor-pointer items-start gap-2.5 rounded-[6px] border p-3 text-left text-[12px]",
          withProposal
            ? "border-sz-accent-500 bg-sz-accent-50"
            : "border-sz-n-200 bg-white"
        )}
      >
        <span
          className={cn(
            "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-[4px] border-[1.5px] text-white",
            withProposal
              ? "border-sz-accent-500 bg-sz-accent-500"
              : "border-sz-n-400 bg-white"
          )}
        >
          {withProposal && <Check className="size-3" strokeWidth={3} />}
        </span>
        <span className="flex flex-col gap-0.5">
          <b className="font-semibold text-sz-n-900">
            붙어 온 제안서도 함께 수락해요
          </b>
          <small className="text-[11px] leading-normal text-sz-n-500">
            {proposal.title} · 안 고르면 대화에서{" "}
            {proposal.replyDueAt
              ? `${formatMonthDay(proposal.replyDueAt)}까지 `
              : "마감 전까지 "}
            답해요
          </small>
        </span>
      </button>
      {withProposal && (
        <>
          <div className="text-[12px]">
            <KeyTerms proposal={proposal} />
          </div>
          <p className="text-[11px] leading-[1.6] text-sz-n-600">
            {afterAcceptText(proposal)} 수락한 뒤에는 되돌릴 수 없어요.
          </p>
        </>
      )}
    </ModalShell>
  )
}

/**
 * S12d — 연결 요청 거절 확인 창(대화방 제안 거절 S17과 다른 창). 제안서가 붙은 요청이면 「붙어 온 제안서 … 도 함께 거절돼요」
 * 한 줄이 붙는다. 이유는 받지 않고, 브랜드는 바로 다시 요청할 수 있다(12.19).
 */
export function RejectRequestModal(props: {
  brandName: string
  proposal: ReceivedProposal | null
  isPending: boolean
  onClose: () => void
  onSubmit: () => void
}) {
  const { brandName, proposal, isPending, onClose, onSubmit } = props
  return (
    <ModalShell
      isOpen
      title="연결 요청을 거절할까요?"
      width={440}
      onClose={onClose}
      bodyClassName="p-5"
      footer={
        <>
          <Btn variant="secondary" onClick={onClose}>
            닫기
          </Btn>
          <button
            type="button"
            className={BTN_DANGER_OUTLINE}
            disabled={isPending}
            onClick={onSubmit}
          >
            거절하기
          </button>
        </>
      }
    >
      <Body>
        <b>{brandName}</b>의 연결 요청을 거절해요.{" "}
        {proposal && (
          <>
            붙어 온 제안서 <b>{proposal.title}</b>도 함께 거절돼요.
          </>
        )}
        <p className="mt-2.5 text-sz-n-600">
          거절하면 브랜드에 알려져요. 브랜드가 다시 요청하기 전에는 되돌릴 수
          없어요.
        </p>
      </Body>
    </ModalShell>
  )
}

/** S16 — 대화방 제안 수락 확인 창(핵심 조건 3줄 · 되돌릴 수 없음 · 수락은 계약이 아님) */
export function AcceptProposalModal(props: {
  proposal: ReceivedProposal
  isPending: boolean
  onClose: () => void
  onSubmit: () => void
}) {
  const { proposal, isPending, onClose, onSubmit } = props
  return (
    <ModalShell
      isOpen
      title="제안을 수락할까요?"
      width={440}
      onClose={onClose}
      bodyClassName="p-5"
      footer={
        <>
          <Btn variant="secondary" onClick={onClose}>
            닫기
          </Btn>
          <Btn variant="primary" isLoading={isPending} onClick={onSubmit}>
            수락하기
          </Btn>
        </>
      }
    >
      <Body>
        <b>{proposal.title}</b>
        {josa(proposal.title, "을", "를").slice(
          proposal.title.length
        )} 수락하면 {proposal.brandName}에 알려지고, 수락한 뒤에는 되돌릴 수
        없어요.
        <KeyTerms proposal={proposal} />
        {afterAcceptText(proposal)}
      </Body>
    </ModalShell>
  )
}

/** S16b — 수락하려는 사이 제안 내용이 바뀌었을 때. 수락하지 않았고, 새 내용을 보고 다시 답한다 */
export function ProposalChangedModal(props: {
  isLoading: boolean
  onClose: () => void
  onView: () => void
}) {
  const { isLoading, onClose, onView } = props
  return (
    <ModalShell
      isOpen
      title={PROPOSAL_CHANGED_TITLE}
      width={440}
      onClose={onClose}
      bodyClassName="p-5"
      footer={
        <>
          <Btn variant="secondary" onClick={onClose}>
            닫기
          </Btn>
          <Btn variant="primary" isLoading={isLoading} onClick={onView}>
            새 내용 보기
          </Btn>
        </>
      }
    >
      <Body>{PROPOSAL_CHANGED_TEXT}</Body>
    </ModalShell>
  )
}

/** S17 — 대화방 제안 거절 확인 창. 이유는 받지 않고 대화 · 연결은 그대로다 */
export function RejectProposalModal(props: {
  proposal: ReceivedProposal
  isPending: boolean
  onClose: () => void
  onSubmit: () => void
}) {
  const { proposal, isPending, onClose, onSubmit } = props
  return (
    <ModalShell
      isOpen
      title="제안을 거절할까요?"
      width={440}
      onClose={onClose}
      bodyClassName="p-5"
      footer={
        <>
          <Btn variant="secondary" onClick={onClose}>
            닫기
          </Btn>
          <button
            type="button"
            className={BTN_DANGER_OUTLINE}
            disabled={isPending}
            onClick={onSubmit}
          >
            거절하기
          </button>
        </>
      }
    >
      <Body>
        <b>{proposal.title}</b>
        {josa(proposal.title, "을", "를").slice(
          proposal.title.length
        )} 거절하면 {proposal.brandName}에 알려지고, 거절한 뒤에는 되돌릴 수
        없어요. 대화와 연결은 그대로예요.
      </Body>
    </ModalShell>
  )
}
