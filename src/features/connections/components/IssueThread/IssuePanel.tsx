import {
  DueBadge,
  PanelActions,
  PanelFine,
  PanelStatus,
  PanelSteps,
  type PanelStepState,
} from "@/common/components/DetailLayout/DetailLayout"
import { parseServerDateTime } from "@/common/utils/formatDate"
import { Button } from "@/components/ui/button"
import {
  canWithdrawOf,
  COUNTERPART_LABEL,
  proposalTitle,
} from "@/features/connections/components/IssueThread/issueView"
import type { AdjustmentResponse } from "@/features/connections/components/IssueThread/SystemCard"
import { VIEWER_PARTY } from "@/features/connections/constants/params"
import type { AdjustmentView } from "@/features/connections/services/adjustmentService"
import { formatWon } from "@/features/connections/utils/format"
import type { ReactNode } from "react"

/** 「+14,472원」 · 「−15,585원」(시안 `.rp2 .row`) */
const signedWon = (delta: number) =>
  delta === 0
    ? "변동 없음"
    : `${delta > 0 ? "+" : "−"}${formatWon(Math.abs(delta))}`

const md = (date: string | null) =>
  date ? parseServerDateTime(date).format("MM.DD") : "—"

function AmountRow(props: { label: ReactNode; value: ReactNode }) {
  return (
    <div className="flex justify-between py-1 text-[12px]">
      <span className="text-sz-n-600">{props.label}</span>
      <b className="font-medium text-sz-n-900 tabular-nums">{props.value}</b>
    </div>
  )
}

interface IssuePanelProps {
  view: AdjustmentView
  /** 정산 생성 시각 — 정산 상세(`timeline.createdAt`)에서 읽는다. 아직 못 읽었으면 null */
  settlementCreatedAt: string | null
  /** 합의 기한 D-1 안내를 보낸 시각 — 대화의 안내 줄에서 읽는다. 보내지 않았으면 null */
  deadlineNoticedAt: string | null
  isResponding: boolean
  onRespond: (response: AdjustmentResponse, proposalId: number) => void
  onOpenSettlement: () => void
}

/**
 * 이슈 스레드 오른쪽 패널(시안 05 rev.4 ③ `.rp2` · 300px) — 10 정산 D2와 같은 모양.
 * 상태 문장(D-N) · 금액 · 사유 · 진행 단계(조정 요청 → 협의 → 확정) · 버튼 · 이력.
 *
 * 응답 버튼은 이 패널에만 있다 — 내 차례 = [{금액}에 동의] · [다른 금액 제안], 내가 요청 = [요청 철회],
 * 종결 = [정산 상세 보기]. 「반대」는 금액 · 보류 · 기한 결과가 무응답과 같아 뺐다(rev.4 ④ — 동의하지 않으면 대화로).
 * 버튼 권한 · 차례는 전부 서버 값이다.
 */
export default function IssuePanel(props: IssuePanelProps) {
  const {
    view,
    settlementCreatedAt,
    deadlineNoticedAt,
    isResponding,
    onRespond,
    onOpenSettlement,
  } = props
  const latest = view.latestProposal
  const original = view.originalRewardAmount
  const isOpen = view.status === "OPEN"
  const previous = view.proposals.find(
    proposal => proposal.seq === latest.seq - 1
  )
  const accepted = view.proposals.find(
    proposal => proposal.status === "ACCEPTED"
  )
  const final = view.finalRewardAmount ?? view.agreedRewardAmount ?? original
  const deadline = md(view.deadlineAt)
  const lastProposalAt =
    view.proposals[view.proposals.length - 1]?.proposedAt ?? view.openedAt

  // ── 상태 문장 ──
  let status: { due: ReactNode; title: string; sub: string }
  if (view.status === "AGREED") {
    status = {
      due: <DueBadge tone="success">완료</DueBadge>,
      title: "합의가 완료됐어요",
      sub:
        accepted && accepted.proposerType !== VIEWER_PARTY
          ? `${md(view.closedAt)} ${proposalTitle(accepted)}에 동의 · 정산 관리에 바로 반영됐어요`
          : `${md(view.closedAt)} ${COUNTERPART_LABEL}가 내 ${accepted?.seq === 1 ? "요청" : "제안"}에 동의 · 정산 관리에 바로 반영됐어요`,
    }
  } else if (view.status === "EXPIRED") {
    status = {
      due: <DueBadge tone="neutral">종료</DueBadge>,
      title: "기한이 지나 원래 금액으로 확정됐어요",
      sub: `${deadline}까지 합의가 없어 계약 금액 그대로예요`,
    }
  } else if (view.status === "WITHDRAWN") {
    status = {
      due: <DueBadge tone="neutral">종료</DueBadge>,
      title: "요청이 철회돼 원래 금액으로 확정됐어요",
      sub: `${md(view.closedAt)} ${view.requesterType === VIEWER_PARTY ? "내가" : `${COUNTERPART_LABEL}가`} 요청을 철회 · 정산 관리에 바로 반영됐어요`,
    }
  } else {
    const days = view.remainingBusinessDays
    const isMyTurn = view.turn === "MY_TURN"
    status = {
      due:
        days !== null ? (
          <DueBadge
            tone={isMyTurn ? (days <= 1 ? "danger" : "warning") : "info"}
          >
            D-{days}
          </DueBadge>
        ) : undefined,
      title: isMyTurn
        ? `${proposalTitle(latest)}에 답해 주세요`
        : view.turn === "THEIR_TURN"
          ? `${COUNTERPART_LABEL} 응답을 기다리고 있어요`
          : "협의 중이에요",
      sub: `${deadline}까지 합의가 없으면 원래 금액으로 확정돼요`,
    }
  }

  // ── 진행 단계 ──
  const closedMeta =
    view.status === "EXPIRED"
      ? `${deadline} 만료`
      : view.status === "WITHDRAWN"
        ? `${md(view.closedAt)} 철회`
        : md(lastProposalAt)
  const steps: { label: string; meta: string; state: PanelStepState }[] = [
    { label: "조정 요청", meta: md(view.openedAt), state: "done" },
    {
      label: "협의",
      meta: isOpen ? `${deadline}까지` : closedMeta,
      state: isOpen ? "current" : "done",
    },
    {
      label: "확정",
      meta: isOpen ? "—" : md(view.closedAt),
      state: isOpen ? "todo" : "done",
    },
  ]

  // ── 이력(최신이 위) ──
  const history: { label: string; at: string }[] = [
    ...view.proposals.map(proposal => ({
      label:
        proposal.seq === 1
          ? `${proposal.proposerType === VIEWER_PARTY ? "내" : COUNTERPART_LABEL} 조정 요청 ${formatWon(proposal.rewardAmount)}`
          : `${proposalTitle(proposal)} ${formatWon(proposal.rewardAmount)}`,
      at: proposal.proposedAt,
    })),
  ]
  if (view.closedAt && view.status !== "OPEN") {
    history.push({
      label:
        view.status === "AGREED"
          ? `합의 완료 · ${formatWon(final)}`
          : view.status === "EXPIRED"
            ? "기한 만료 · 원래 금액 확정"
            : "요청 철회 · 원래 금액 확정",
      at: view.closedAt,
    })
  }
  if (deadlineNoticedAt) {
    history.push({ label: "합의 기한 D-1 안내", at: deadlineNoticedAt })
  }
  // 협의 중(시안 05 T1 · T1a · T2)에만 정산 생성까지 적는다 — 종결 뒤(T3 · T4)에는 요청부터다
  if (isOpen && settlementCreatedAt) {
    history.push({ label: "정산 생성", at: settlementCreatedAt })
  }
  history.sort(
    (a, b) =>
      parseServerDateTime(b.at).valueOf() - parseServerDateTime(a.at).valueOf()
  )

  const { canAccept, canCounter } = view.permissions
  const withdrawable = isOpen && canWithdrawOf(view)
  const canAnswer = isOpen && (canAccept || canCounter)

  return (
    <aside
      aria-label="정산 조정 상태"
      className="flex w-[300px] shrink-0 flex-col overflow-y-auto border-l border-sz-n-200 bg-white p-[18px]"
    >
      <PanelStatus due={status.due} title={status.title} sub={status.sub} />

      <div className="mt-3.5 border-t border-sz-n-100 pt-3">
        <div className="text-[11px] text-sz-n-500">
          {isOpen ? `${proposalTitle(latest)} · 리워드` : "확정 리워드"}
        </div>
        <div className="mt-0.5 mb-1.5 text-[22px] font-bold text-sz-n-900 tabular-nums">
          {formatWon(isOpen ? latest.rewardAmount : final)}
        </div>
        {view.status !== "EXPIRED" && view.status !== "WITHDRAWN" && (
          <AmountRow label="원래 리워드" value={formatWon(original)} />
        )}
        {isOpen && previous && (
          <AmountRow
            label={proposalTitle(previous)}
            value={formatWon(previous.rewardAmount)}
          />
        )}
        {isOpen && !previous && latest.deltaAmount !== 0 && (
          <AmountRow
            label={latest.deltaAmount > 0 ? "증액" : "감액"}
            value={signedWon(latest.deltaAmount)}
          />
        )}
        {view.status === "AGREED" && (
          <AmountRow label="변경" value={signedWon(final - original)} />
        )}
        {!isOpen && view.status !== "AGREED" && (
          <AmountRow
            label={proposalTitle(latest)}
            value={`${formatWon(latest.rewardAmount)} · 미반영`}
          />
        )}
      </div>

      {isOpen && latest.reason && (
        <div className="mt-2.5 rounded-[6px] bg-sz-n-50 px-3 py-2.5 text-[12px] leading-[1.6] text-sz-n-900">
          <span className="mb-0.5 block text-[11px] text-sz-n-500">사유</span>
          {latest.reason}
        </div>
      )}

      <PanelSteps steps={steps} />

      {canAnswer && (
        <>
          <PanelActions>
            {canAccept && (
              <Button
                type="button"
                className="h-[34px] w-full"
                disabled={isResponding}
                onClick={() => onRespond("ACCEPT", latest.proposalId)}
              >
                {formatWon(latest.rewardAmount)}에 동의
              </Button>
            )}
            {canCounter && (
              <Button
                type="button"
                variant="outline"
                className="h-[34px] w-full"
                disabled={isResponding}
                onClick={() => onRespond("COUNTER", latest.proposalId)}
              >
                다른 금액 제안
              </Button>
            )}
          </PanelActions>
          <PanelFine>
            동의하면 금액이 바로 바뀌고 보류가 풀려요 · 동의하지 않으면 대화로
            의견을 남겨 주세요
          </PanelFine>
        </>
      )}

      {withdrawable && (
        <>
          <PanelActions>
            <Button
              type="button"
              variant="outline"
              className="h-[34px] w-full"
              disabled={isResponding}
              onClick={() => onRespond("WITHDRAW", latest.proposalId)}
            >
              요청 철회
            </Button>
          </PanelActions>
          <PanelFine>
            철회하면 원래 금액으로 바로 확정되고 보류가 풀려요
          </PanelFine>
        </>
      )}

      {!isOpen && (
        <PanelActions>
          <Button
            type="button"
            variant="outline"
            className="h-[34px] w-full"
            onClick={onOpenSettlement}
          >
            정산 상세 보기
          </Button>
        </PanelActions>
      )}

      {history.length > 0 && (
        <>
          <div className="pt-4 pb-2 text-[11px] font-semibold tracking-[.2px] text-sz-n-500">
            이력
          </div>
          <ul className="m-0 mt-2 list-none p-0">
            {history.map((item, index) => (
              <li
                key={index}
                className="flex justify-between gap-3 border-b border-sz-n-100 py-1.5 text-[12px] last:border-b-0"
              >
                <b className="font-medium text-sz-n-900">{item.label}</b>
                <span className="shrink-0 text-sz-n-500 tabular-nums">
                  {md(item.at)}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </aside>
  )
}
