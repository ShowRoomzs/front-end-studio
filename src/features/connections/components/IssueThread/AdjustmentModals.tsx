import {
  ModalLabel,
  ModalShell,
} from "@/common/components/ModalShell/ModalShell"
import {
  COUNTERPART_LABEL,
  proposalNoun,
} from "@/features/connections/components/IssueThread/issueView"
import type {
  AdjustmentProposal,
  AdjustmentView,
} from "@/features/connections/services/adjustmentService"
import { formatMonthDay, formatWon } from "@/features/connections/utils/format"
import Btn from "@/features/contracts/components/shared/Btn"
import { INPUT_CLASS } from "@/features/contracts/components/shared/styles"
import { cn } from "@/lib/utils"
import { useState, type ReactNode } from "react"

/** 원 단위 입력 — 12자리(9천억)면 정산 금액으로 충분하다 */
const MAX_DIGITS = 12
const REASON_MAX = 1000

/** 시안 `.mdl-tgt` — 무엇에 대한 결정인지 먼저 보여 주는 회색 상자 */
function Target(props: { children: ReactNode }) {
  return (
    <div className="rounded-[6px] bg-sz-n-50 px-3 py-2.5 text-[12px] leading-[1.6] text-sz-n-700 [&_b]:text-sz-n-900">
      {props.children}
    </div>
  )
}

/** 시안 `.mli` — 결과를 한 줄씩 */
function Results(props: { children: ReactNode }) {
  return (
    <ul className="mt-3 mb-0 list-disc pl-[18px] text-[12px] leading-[1.8] text-sz-n-700 [&_b]:text-sz-n-900">
      {props.children}
    </ul>
  )
}

/**
 * 시안 C1 — 다른 금액 제안. 내면 **새 요청**이 되어 처음 요청한 쪽이 답한다.
 * 범위(리워드 0 이상 · 브랜드 수취액 이내)를 벗어나면 에러 문구 없이 버튼 비활성 — 상한 숫자는 보이지 않는다
 * (시안 05 rev.4 ⑥ · 10 C1과 같음). 사유는 선택.
 */
export function CounterModal(props: {
  view: AdjustmentView
  proposal: AdjustmentProposal
  isPending: boolean
  onClose: () => void
  onSubmit: (rewardAmount: number, reason: string) => void
}) {
  const { view, proposal, isPending, onClose, onSubmit } = props
  const [digits, setDigits] = useState("")
  const [reason, setReason] = useState("")

  const amount = digits === "" ? null : Number(digits)
  // 지금 걸린 요청과 같은 금액이면 제안이 아니라 동의다
  const canSubmit =
    amount !== null &&
    amount >= 0 &&
    amount <= view.maxRewardAmount &&
    amount !== proposal.rewardAmount &&
    !isPending

  return (
    <ModalShell
      isOpen
      title="다른 금액을 제안할까요?"
      width={460}
      onClose={onClose}
      bodyClassName="p-5"
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>
            닫기
          </Btn>
          <Btn
            variant="primary"
            disabled={!canSubmit}
            isLoading={isPending}
            onClick={() => amount !== null && onSubmit(amount, reason.trim())}
          >
            다른 금액 제안
          </Btn>
        </>
      }
    >
      <Target>
        {view.groupBuy.title} · 원래 리워드{" "}
        <b>{formatWon(view.originalRewardAmount)}</b> · {COUNTERPART_LABEL}{" "}
        {proposalNoun(proposal.seq)} <b>{formatWon(proposal.rewardAmount)}</b> ·
        합의 기한 <b>{formatMonthDay(view.deadlineAt)}</b>
      </Target>
      <div className="h-3.5" aria-hidden />
      <ModalLabel required>제안할 리워드 금액</ModalLabel>
      {/* 「원」은 글자만 — 10 C1 조정 요청 창과 같은 칸 */}
      <div className="relative">
        <input
          aria-label="제안할 리워드 금액"
          inputMode="numeric"
          autoFocus
          className={cn(
            INPUT_CLASS,
            "h-9 w-full pr-[21px] text-right tabular-nums"
          )}
          value={amount === null ? "" : amount.toLocaleString("ko-KR")}
          onChange={event =>
            setDigits(
              event.target.value
                .replace(/\D/g, "")
                .replace(/^0+(?=\d)/, "")
                .slice(0, MAX_DIGITS)
            )
          }
        />
        {amount !== null && (
          <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[13px] text-sz-n-900">
            원
          </span>
        )}
      </div>
      <div className="mt-3.5">
        <ModalLabel>
          사유 <span className="font-normal text-sz-n-400">(선택)</span>
        </ModalLabel>
        <textarea
          aria-label="사유"
          className="block min-h-[72px] w-full resize-none rounded-[6px] border border-sz-n-300 bg-white px-2.5 py-2 text-[13px] leading-[1.6] text-sz-n-900 outline-none placeholder:text-sz-n-400 focus:border-sz-accent-500 focus:ring-[3px] focus:ring-sz-accent-50"
          placeholder="제안 금액의 근거를 적어주세요."
          maxLength={REASON_MAX}
          value={reason}
          onChange={event => setReason(event.target.value)}
        />
      </div>
      <p className="mt-2.5 mb-0 text-[11px] text-sz-n-500">
        제안하면 {COUNTERPART_LABEL}가 답할 차례가 돼요 · 합의 기한은 늘어나지
        않아요
      </p>
    </ModalShell>
  )
}

/**
 * 시안 C2 — 동의. 되돌릴 수 없다 — 동의 순간 정산 금액 변경 + 보류 해제 + 종결이
 * 동시에 일어난다(운영자 승인 없음). 입력 없음.
 */
export function AcceptModal(props: {
  view: AdjustmentView
  proposal: AdjustmentProposal
  isPending: boolean
  onClose: () => void
  onSubmit: () => void
}) {
  const { view, proposal, isPending, onClose, onSubmit } = props
  return (
    <ModalShell
      isOpen
      title="이 금액에 동의할까요?"
      width={460}
      onClose={onClose}
      bodyClassName="p-5"
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>
            닫기
          </Btn>
          <Btn
            variant="primary"
            disabled={isPending}
            isLoading={isPending}
            onClick={onSubmit}
          >
            동의
          </Btn>
        </>
      }
    >
      <Target>
        {view.groupBuy.title} · 원래 리워드{" "}
        <b>{formatWon(view.originalRewardAmount)}</b> → {COUNTERPART_LABEL}{" "}
        {proposalNoun(proposal.seq)} <b>{formatWon(proposal.rewardAmount)}</b>
      </Target>
      <Results>
        <li>
          동의하면 <b>되돌릴 수 없어요</b>
        </li>
        <li>
          내 리워드가{" "}
          <b>
            {formatWon(view.originalRewardAmount)} →{" "}
            {formatWon(proposal.rewardAmount)}
          </b>
          으로 바뀌고 보류가 풀려요
        </li>
        <li>이슈가 바로 종료되고 같은 사안으로 다시 요청할 수 없어요</li>
      </Results>
    </ModalShell>
  )
}

/**
 * 시안 C4 — 요청 철회(기-14). 요청한 쪽만 · 상대 응답 전에만 할 수 있다. 입력 없음(확인만).
 * 결과를 먼저 말한다 — 원래 금액으로 바로 확정 · 보류 해제 · 종결 · 같은 사안 재요청 불가.
 * 내가 낸 요청을 거두는 것이라 위험색을 쓰지 않는다.
 */
export function WithdrawModal(props: {
  view: AdjustmentView
  proposal: AdjustmentProposal
  isPending: boolean
  onClose: () => void
  onSubmit: () => void
}) {
  const { view, proposal, isPending, onClose, onSubmit } = props
  return (
    <ModalShell
      isOpen
      title="조정 요청을 철회할까요?"
      width={460}
      onClose={onClose}
      bodyClassName="p-5"
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>
            닫기
          </Btn>
          <Btn
            variant="primary"
            disabled={isPending}
            isLoading={isPending}
            onClick={onSubmit}
          >
            요청 철회
          </Btn>
        </>
      }
    >
      <Target>
        {view.groupBuy.title} · {view.counterpart.name}
        <br />
        원래 리워드 <b>{formatWon(view.originalRewardAmount)}</b> · 내{" "}
        {proposalNoun(proposal.seq)} <b>{formatWon(proposal.rewardAmount)}</b>
      </Target>
      <Results>
        <li>
          원래 금액 <b>{formatWon(view.originalRewardAmount)}</b>으로 바로
          확정돼요
        </li>
        <li>정산 보류가 풀리고 이슈가 종료돼요</li>
        <li>같은 사안으로 다시 조정을 요청할 수 없어요</li>
      </Results>
    </ModalShell>
  )
}
