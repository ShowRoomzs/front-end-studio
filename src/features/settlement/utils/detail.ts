import type { PanelStepState } from "@/common/components/DetailLayout/DetailLayout"
import type {
  SettlementConfirmReason,
  SettlementDetail,
  SettlementPayoutRow,
} from "@/features/settlement/types"
import {
  formatFullDate,
  formatMonthDay,
  formatWon,
  nextDay,
  toTime,
} from "@/features/settlement/utils/format"

/*
  정산 상세(시안 10 D1 ~ D5c · rev.5 S1) 판정 — 카드 · 패널이 같은 규칙을 쓰도록 한곳에 둔다.
*/

export const isBusiness = (detail: SettlementDetail) =>
  detail.settlement.creatorBusinessType === "BUSINESS"

/**
 * 리워드 = 부가세 포함(2026-11-10 · 서버가 정산마다 스냅샷) — 실지급액이 리워드 그대로면 부가세는 그 안에서 나뉜 것이다.
 * 그 전 정산은 리워드에 부가세를 더해 지급했다. 응답에 플래그가 없어 금액으로 가린다(비교 대상은 서버의
 * `rewardAfterClawback` — 차감 폐지 뒤로 판매 리워드와 같다).
 */
export const isVatInclusive = (detail: SettlementDetail) =>
  isBusiness(detail) &&
  detail.breakdown.creatorPayoutAmount === detail.breakdown.rewardAfterClawback

/** 원천징수율 = 소득세 + 지방소득세(서버 소수 율) */
export const withholdingRatio = (detail: SettlementDetail) =>
  detail.breakdown.withholdingIncomeRate + detail.breakdown.withholdingLocalRate

/** 내 지급 행(서버가 첫 행으로 내린다) */
export const myPayoutRow = (
  detail: SettlementDetail
): SettlementPayoutRow | null =>
  detail.payouts.rows.find(row => row.payee === "CREATOR") ?? null

/** 확인 기간이 끝나기 전(조정 요청 · 협의) — 금액이 아직 바뀔 수 있다 */
export const isBeforeConfirm = (detail: SettlementDetail) =>
  detail.settlement.status === "REVIEWING" ||
  detail.settlement.status === "ADJUSTING"

/** 공급가액 · 부가세 — 세금계산서 카드가 있으면 그 값, 없으면 분해 값 */
export function supplyAndVat(detail: SettlementDetail) {
  const invoice = detail.taxInvoice
  if (invoice) {
    return { supply: invoice.supplyAmount, vat: invoice.vatAmount }
  }
  const b = detail.breakdown
  return {
    supply: isVatInclusive(detail)
      ? b.rewardAmount - b.creatorVatAmount
      : b.rewardAmount,
    vat: b.creatorVatAmount,
  }
}

/** 확정 사유 — 패널 문장(「확인 기간 중 조정 요청이 없어 09.04에 자동 확정됐어요」) */
export function confirmSentence(detail: SettlementDetail) {
  const { confirmedAt, confirmReason } = detail.timeline
  if (!confirmedAt) return null
  const day = formatMonthDay(confirmedAt)
  switch (confirmReason) {
    case "AGREED":
      return `조정 합의로 ${day}에 확정됐어요`
    case "EXPIRED":
      return `합의 기한이 지나 원래 금액으로 ${day}에 확정됐어요`
    case "WITHDRAWN":
      return `조정 요청을 철회해 원래 금액으로 ${day}에 확정됐어요`
    default:
      return `확인 기간 중 조정 요청이 없어 ${day}에 자동 확정됐어요`
  }
}

const CONFIRM_HISTORY_LABEL: Record<SettlementConfirmReason, string> = {
  AUTO: "정산 자동 확정 · 요청 없음",
  AGREED: "조정 합의 · 정산 확정",
  EXPIRED: "합의 기한 경과 · 원래 금액 확정",
  WITHDRAWN: "조정 요청 철회 · 원래 금액 확정",
}

/**
 * 내 몫 지급 예정일 — 서버가 내 행 기준으로 날짜 또는 문장을 준다(사업자 발행 전 「발행 확인 후 + 3영업일」 등).
 * 내 행이 보류(`payoutHold`)면 날짜가 지워진다 — 지급일 문구는 서버 문장, 근거는 「원래 2026.09.09」.
 */
export function payoutDue(detail: SettlementDetail) {
  const { payoutDueDate, payoutDueNote } = detail.timeline
  const hold = detail.settlement.payoutHold
  if (!payoutDueDate && hold) {
    const basis = [
      hold.originalDueDate && `원래 ${formatFullDate(hold.originalDueDate)}`,
      hold.sanction && "브랜드 몫은 예정대로 지급",
    ]
      .filter(Boolean)
      .join(" · ")
    return { value: payoutDueNote ?? hold.scheduleLabel, basis: basis || null }
  }
  return payoutDueDate
    ? { value: formatFullDate(payoutDueDate), basis: payoutDueNote }
    : { value: payoutDueNote ?? "—", basis: null }
}

export interface HistoryEntry {
  label: string
  at: string
}

/**
 * 이력(패널 맨 아래) — 서버에 이력 API가 없어 응답의 시각 필드로 만든다(최신이 위).
 * 정산 생성 · 주문 종결 · 조정 요청 · 제안 · 확정 · 세금계산서 제출 · 반려 · 승인 · 지급 완료.
 */
export function buildHistory(detail: SettlementDetail) {
  const { timeline, adjustment, taxInvoice } = detail
  const entries: Array<HistoryEntry> = []

  if (
    formatMonthDay(timeline.ordersClosedAt) ===
    formatMonthDay(timeline.createdAt)
  ) {
    entries.push({
      label: "주문 전부 종결 · 정산 생성",
      at: timeline.createdAt,
    })
  } else {
    entries.push({ label: "주문 전부 종결", at: timeline.ordersClosedAt })
    entries.push({
      label: "정산 생성 · 확인 기간 시작",
      at: timeline.createdAt,
    })
  }

  adjustment?.proposals.forEach(proposal => {
    const who = proposal.mine ? "" : "브랜드 "
    entries.push({
      label:
        proposal.seq === 1
          ? `${who}정산 조정 요청 ${formatWon(proposal.rewardAmount)}`
          : `${proposal.mine ? "내" : "브랜드"} 제안 ${formatWon(proposal.rewardAmount)}`,
      at: proposal.proposedAt,
    })
  })

  if (timeline.confirmedAt) {
    const base = CONFIRM_HISTORY_LABEL[timeline.confirmReason ?? "AUTO"]
    entries.push({
      label: taxInvoice ? `${base} · 발행 요청` : base,
      at: timeline.confirmedAt,
    })
  }

  if (taxInvoice?.submittedAt) {
    const resubmitted =
      !!taxInvoice.rejectedAt &&
      toTime(taxInvoice.submittedAt) > toTime(taxInvoice.rejectedAt)
    entries.push({
      label: resubmitted ? "세금계산서 파일 다시 제출" : "세금계산서 파일 제출",
      at: taxInvoice.submittedAt,
    })
  }
  if (taxInvoice?.rejectedAt) {
    entries.push({
      label: "세금계산서 반려 · 운영팀",
      at: taxInvoice.rejectedAt,
    })
  }
  if (taxInvoice?.verifiedAt) {
    entries.push({ label: "세금계산서 승인", at: taxInvoice.verifiedAt })
  }
  if (timeline.paidAt) {
    entries.push({ label: "지급 완료", at: timeline.paidAt })
  }

  return entries
    .map((entry, index) => ({ ...entry, index }))
    .sort((a, b) => toTime(b.at) - toTime(a.at) || b.index - a.index)
    .map(entry => ({ label: entry.label, at: formatMonthDay(entry.at) }))
}

export interface StepEntry {
  label: string
  meta?: string
  state: PanelStepState
}

/**
 * 진행 단계(rev.5 ①) — 비사업자 = 정산 확인 → 지급 예정 → 지급 완료(조정 요청 시 「조정 협의」),
 * 사업자 = 정산 확인 → 세금계산서 제출 → 운영팀 확인 → 지급.
 */
export function buildSteps(detail: SettlementDetail): Array<StepEntry> {
  const { status } = detail.settlement
  const { timeline, adjustment, taxInvoice } = detail
  const business = isBusiness(detail)
  const reviewing = status === "REVIEWING"
  const adjusting = status === "ADJUSTING"
  const paid = status === "PAID" || !!timeline.paidAt
  const steps: Array<StepEntry> = []

  steps.push(
    reviewing
      ? {
          label: "정산 확인",
          meta: `${formatMonthDay(timeline.reviewDueAt)}까지`,
          state: "current",
        }
      : {
          label: "정산 확인",
          meta: adjustment
            ? formatMonthDay(adjustment.openedAt)
            : business && timeline.confirmedAt
              ? `${formatMonthDay(timeline.confirmedAt)} 확정`
              : timeline.confirmedAt
                ? `${formatMonthDay(timeline.createdAt)}–${formatMonthDay(timeline.confirmedAt)}`
                : undefined,
          state: "done",
        }
  )

  // 협의를 거쳤으면(종결 뒤에도) 「조정 협의」 단계를 남긴다
  if (adjustment) {
    steps.push(
      adjusting
        ? {
            label: "조정 협의",
            meta: `${formatMonthDay(adjustment.deadlineAt)}까지`,
            state: "current",
          }
        : {
            label: "조정 협의",
            meta: timeline.confirmedAt
              ? `${formatMonthDay(timeline.confirmedAt)} 확정`
              : undefined,
            state: "done",
          }
    )
  }

  if (business) {
    const card = taxInvoice?.cardStatus
    const submitState: PanelStepState =
      card === "SUBMITTED" || card === "VERIFIED"
        ? "done"
        : card === "PENDING_INPUT" || card === "REJECTED"
          ? "current"
          : "todo"
    steps.push({
      label: "세금계산서 제출",
      meta:
        card === "PENDING_INPUT"
          ? "지금"
          : card === "REJECTED"
            ? "다시 제출"
            : taxInvoice?.submittedAt
              ? formatMonthDay(taxInvoice.submittedAt)
              : "—",
      state: submitState,
    })
    steps.push({
      label: "운영팀 확인",
      meta:
        card === "SUBMITTED"
          ? "확인 중"
          : card === "VERIFIED"
            ? formatMonthDay(taxInvoice?.verifiedAt ?? null)
            : "—",
      state:
        card === "VERIFIED"
          ? "done"
          : card === "SUBMITTED"
            ? "current"
            : "todo",
    })
    steps.push({
      label: "지급",
      meta: paid
        ? formatMonthDay(timeline.paidAt)
        : card === "VERIFIED" && timeline.payoutDueDate
          ? `${formatMonthDay(timeline.payoutDueDate)} 예정`
          : "—",
      state: paid || card === "VERIFIED" ? "current" : "todo",
    })
    return steps
  }

  const scheduled = !reviewing && !adjusting && !paid
  steps.push({
    label: "지급 예정",
    meta: reviewing
      ? `${formatMonthDay(nextDay(timeline.reviewDueAt))} 확정`
      : paid && timeline.confirmedAt
        ? `${formatMonthDay(timeline.confirmedAt)} 확정`
        : scheduled && timeline.payoutDueDate
          ? formatMonthDay(timeline.payoutDueDate)
          : "—",
    state: paid ? "done" : scheduled ? "current" : "todo",
  })
  steps.push({
    label: "지급 완료",
    meta: paid ? formatMonthDay(timeline.paidAt) : "—",
    state: paid ? "current" : "todo",
  })
  return steps
}
