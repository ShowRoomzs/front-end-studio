import type { PanelStepState } from "@/common/components/DetailLayout/DetailLayout"
import { PAYOUT_SANCTION_HOLD } from "@/common/constants/suspension"
import { subjectJosa } from "@/features/performance/utils/format"
import type {
  EvidenceType,
  SettlementConfirmReason,
  SettlementDetail,
  SettlementPayoutRow,
} from "@/features/settlement/types"
import { cashReceiptDueOf } from "@/features/settlement/utils/cashReceiptDue"
import {
  addDays,
  formatFullDate,
  formatMonthDay,
  formatWon,
  nextDay,
  toTime,
} from "@/features/settlement/utils/format"

/*
  정산 상세(시안 10 D1 ~ D6c · rev.6) 판정 — 카드 · 패널이 같은 규칙을 쓰도록 한곳에 둔다.
*/

export const isBusiness = (detail: SettlementDetail) =>
  detail.settlement.creatorBusinessType === "BUSINESS"

/** 증빙 유형(12.10) — 서버가 정산마다 정한다(확정 전은 잠정값) */
export const evidenceType = (detail: SettlementDetail): EvidenceType =>
  detail.settlement.evidenceType

/** 간이과세자(세금계산서 발급 불가) — 지출증빙용 현금영수증 갈래(시안 D6 ~ D6c) */
export const isCashReceipt = (detail: SettlementDetail) =>
  evidenceType(detail) === "CASH_RECEIPT"

/** 증빙 받는 쪽(공구 브랜드) 상호 — 카드가 없거나(확정 전) 상호가 비면 정산의 브랜드명 */
export const evidenceRecipientName = (detail: SettlementDetail) =>
  (isCashReceipt(detail)
    ? detail.cashReceipt?.recipient.name
    : detail.taxInvoice?.recipient.name) ?? detail.settlement.brandName

/** 「데일리랩이」 · 「글로우랩이」 · 「뮤엘가」 — 브랜드명 + 주격 조사 */
export const withSubject = (name: string) => `${name}${subjectJosa(name)}`

/**
 * 리워드 = 부가세 포함(2026-11-10 · 서버가 정산마다 스냅샷) — 실지급액이 리워드 그대로면 부가세는 그 안에서 나뉜 것이다.
 * 그 전 정산은 리워드에 부가세를 더해 지급했다. 응답에 플래그가 없어 금액으로 가린다(정산 후 환불 차감은 폐지돼
 * 비교 대상은 판매 리워드다).
 */
export const isVatInclusive = (detail: SettlementDetail) =>
  evidenceType(detail) === "TAX_INVOICE" &&
  detail.breakdown.creatorPayoutAmount === detail.breakdown.rewardAmount

/** 원천징수율 = 소득세 + 지방소득세(서버 소수 율) */
export const withholdingRatio = (detail: SettlementDetail) =>
  detail.breakdown.withholdingIncomeRate + detail.breakdown.withholdingLocalRate

/** 원천징수 두 줄(12.10 · 시안 D1 「918,000 → 27,540 + 2,754」) — 서버가 각각 내림해 따로 저장한 값 */
export const withholdingSplit = (detail: SettlementDetail) => ({
  income: detail.breakdown.withholdingIncomeAmount,
  local: detail.breakdown.withholdingLocalAmount,
})

/** 내 지급 행(서버가 첫 행으로 내린다) */
export const myPayoutRow = (
  detail: SettlementDetail
): SettlementPayoutRow | null =>
  detail.payouts.rows.find(row => row.payee === "CREATOR") ?? null

/**
 * 내 몫 지급 실패(시안 10 L3 · D7 · Z-8) — 상태는 서비스가 내 행 기준으로 맞춰 두었다(`utils/status.ts`).
 * 금액 · 사유 · 날짜는 서버 `payoutFailure`(61 5-2 · 아직 없음)를 먼저 쓰고, 없으면 내 지급 행 금액 · 예정일로 그린다.
 * 사유는 지금 서버가 내리지 않아 개발 서버만 목업 문구를 넣고 배포본은 줄을 그리지 않는다.
 */
export function payoutFailureOf(detail: SettlementDetail) {
  if (detail.settlement.status !== "PAYOUT_FAILED") return null
  const mine = myPayoutRow(detail)
  const failure = detail.payoutFailure ?? null
  return {
    amount:
      failure?.amount ?? mine?.amount ?? detail.breakdown.creatorPayoutAmount,
    reason:
      failure?.reasonLabel ??
      (import.meta.env.DEV ? "예금주와 계좌가 맞지 않음(개발 목업)" : null),
    /** 입금이 돌아온 날 — 서버 값이 없으면 내 행의 지급 예정일(그날 보냈다가 돌아왔다) */
    failedAt: failure?.failedAt ?? mine?.date ?? null,
  }
}

/**
 * 현금영수증을 지급 뒤에 내는 순서인가(12.11 대표 결정 · 시안 10 rev.7 D6 ~ D6c · 요청서 S).
 * 지금 서버(12-20 main)는 아직 확인 후 지급(옛 순서)이라 지급 전 건은 옛 흐름으로, 이미 지급된 건은 새 흐름으로 그린다.
 */
export function isReceiptAfterPayout(detail: SettlementDetail) {
  if (!isCashReceipt(detail) || !detail.timeline.paidAt) return false
  const submittedAt = detail.cashReceipt?.submittedAt
  return !submittedAt || toTime(submittedAt) >= toTime(detail.timeline.paidAt)
}

/** 지급 예정일 기준(Z-11 · AA-10) — 「자동 확정일 + 3영업일」 · 「합의로 확정된 날 + 3영업일」 · 「발행 확인일 + 3영업일」 */
export function payoutBasisText(
  detail: SettlementDetail,
  businessDays: number
) {
  const { status } = detail.settlement
  const basis = detail.timeline.payoutDueBasis
  const tail = ` + ${businessDays}영업일`
  if (basis === "AGREED" || (!basis && status === "ADJUSTING")) {
    return `합의로 확정된 날${tail}`
  }
  if (basis === "TAX_INVOICE_VERIFIED") return `발행 확인일${tail}`
  if (basis === "AUTO_CONFIRMED" || status === "REVIEWING") {
    return `자동 확정일${tail}`
  }
  return null
}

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
    // 13 S6 — 정지로 멈췄으면 시안 문구 「정지가 풀린 다음 영업일」로 쓴다(패널 · 표와 같은 말)
    const value = hold.sanction
      ? PAYOUT_SANCTION_HOLD.dueDate
      : (payoutDueNote ?? hold.scheduleLabel)
    return { value, basis: basis || null }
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
  const cash = isCashReceipt(detail)
  const cashReceipt = cash ? detail.cashReceipt : null
  const brand = evidenceRecipientName(detail)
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

  const afterPayout = isReceiptAfterPayout(detail)
  if (timeline.confirmedAt) {
    const base = CONFIRM_HISTORY_LABEL[timeline.confirmReason ?? "AUTO"]
    entries.push({
      label: taxInvoice
        ? `${base} · 발행 요청`
        : cash && !afterPayout
          ? `${base} · 발급 요청`
          : base,
      at: timeline.confirmedAt,
    })
  }

  // D7 — 입금이 은행에서 돌아왔다
  const failure = payoutFailureOf(detail)
  if (failure?.failedAt) {
    entries.push({
      label: failure.reason
        ? `지급 실패 · ${failure.reason}`
        : "지급 실패 · 재지급 예정",
      at: failure.failedAt,
    })
  }

  // 현금영수증(D6 ~ D6c) — 확인 주체가 브랜드라 반려 · 확인에 브랜드명을 붙인다
  if (cashReceipt?.submittedAt) {
    const resubmitted =
      !!cashReceipt.rejectedAt &&
      toTime(cashReceipt.submittedAt) > toTime(cashReceipt.rejectedAt)
    entries.push({
      label: resubmitted ? "현금영수증 파일 다시 제출" : "현금영수증 파일 제출",
      at: cashReceipt.submittedAt,
    })
  }
  if (cashReceipt?.rejectedAt) {
    entries.push({
      label: `현금영수증 반려 · ${brand}`,
      at: cashReceipt.rejectedAt,
    })
  }
  // D6d — 기한 다음 날부터 미제출(12.22 S-4 ③)
  const receiptDue = cashReceiptDueOf(detail)
  if (receiptDue?.overdue) {
    entries.push({
      label: "현금영수증 미제출 · 기한 지남",
      at: addDays(receiptDue.dueDate, 1),
    })
  }
  if (cashReceipt?.cardStatus === "VERIFIED" && cashReceipt.confirmedAt) {
    entries.push({
      label:
        cashReceipt.confirmedBy === "AUTO"
          ? "현금영수증 자동 확인 · 확인 기한 경과"
          : `현금영수증 확인 · ${brand}`,
      at: cashReceipt.confirmedAt,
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
    entries.push({
      // D6 — 지급 뒤 현금영수증(12.11 순서)
      label: afterPayout ? "지급 완료 · 현금영수증 발급 요청" : "지급 완료",
      at: timeline.paidAt,
    })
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
 * 진행 단계(rev.5 ① · rev.6) — 비사업자 = 정산 확인 → 지급 예정 → 지급 완료(조정 요청 시 「조정 협의」),
 * 사업자 = 정산 확인 → 세금계산서 제출 → 운영팀 확인 → 지급,
 * 간이(발급 불가) = 정산 확인 → 현금영수증 제출 → 브랜드 확인 → 지급.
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

  if (isCashReceipt(detail) && isReceiptAfterPayout(detail)) {
    // 12.11 순서(D6 ~ D6c) — 정산 확인 → 지급 완료 → 현금영수증 제출 → 브랜드 확인
    const receipt = detail.cashReceipt
    const state = receipt?.cardStatus
    const auto = receipt?.confirmedBy === "AUTO"
    // 12.22 S-4 — 올리기 전에는 「09.07까지」, 기한이 지나면 「미제출」(경고색 · D6d)
    const due = cashReceiptDueOf(detail)
    steps.push({
      label: "지급 완료",
      meta: formatMonthDay(timeline.paidAt),
      state: "done",
    })
    steps.push({
      label: "현금영수증 제출",
      meta:
        state === "REJECTED"
          ? "다시 제출"
          : receipt?.submittedAt
            ? formatMonthDay(receipt.submittedAt)
            : due?.overdue
              ? "미제출"
              : due
                ? `${formatMonthDay(due.dueDate)}까지`
                : "지금",
      state:
        state === "SUBMITTED" || state === "VERIFIED"
          ? "done"
          : due?.overdue
            ? "warning"
            : "current",
    })
    steps.push({
      label: "브랜드 확인",
      meta:
        state === "SUBMITTED"
          ? receipt?.autoConfirmAt
            ? `${formatMonthDay(receipt.autoConfirmAt)}까지 · 지나면 자동`
            : "확인 중"
          : state === "VERIFIED"
            ? `${formatMonthDay(receipt?.confirmedAt ?? null)}${auto ? " 자동" : ""}`
            : "—",
      state: state === "SUBMITTED" || state === "VERIFIED" ? "current" : "todo",
    })
    return steps
  }

  if (isCashReceipt(detail)) {
    const receipt = detail.cashReceipt
    const state = receipt?.cardStatus
    const auto = receipt?.confirmedBy === "AUTO"
    steps.push({
      label: "현금영수증 제출",
      meta:
        state === "PENDING_INPUT"
          ? "지금"
          : state === "REJECTED"
            ? "다시 제출"
            : receipt?.submittedAt
              ? formatMonthDay(receipt.submittedAt)
              : "—",
      state:
        state === "SUBMITTED" || state === "VERIFIED"
          ? "done"
          : state === "PENDING_INPUT" || state === "REJECTED"
            ? "current"
            : "todo",
    })
    steps.push({
      label: "브랜드 확인",
      meta:
        state === "SUBMITTED"
          ? receipt?.autoConfirmAt
            ? `${formatMonthDay(receipt.autoConfirmAt)}까지 · 지나면 자동`
            : "확인 중"
          : state === "VERIFIED"
            ? `${formatMonthDay(receipt?.confirmedAt ?? null)}${auto ? " 자동" : ""}`
            : "—",
      state:
        state === "VERIFIED"
          ? "done"
          : state === "SUBMITTED"
            ? "current"
            : "todo",
    })
    steps.push(
      status === "PAYOUT_FAILED"
        ? { label: "지급 실패", meta: "재지급 예정", state: "failed" }
        : {
            label: "지급",
            meta: paid
              ? formatMonthDay(timeline.paidAt)
              : state === "VERIFIED" && timeline.payoutDueDate
                ? `${formatMonthDay(timeline.payoutDueDate)} 예정`
                : "—",
            state: paid || state === "VERIFIED" ? "current" : "todo",
          }
    )
    return steps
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
    steps.push(
      status === "PAYOUT_FAILED"
        ? { label: "지급 실패", meta: "재지급 예정", state: "failed" }
        : {
            label: "지급",
            meta: paid
              ? formatMonthDay(timeline.paidAt)
              : card === "VERIFIED" && timeline.payoutDueDate
                ? `${formatMonthDay(timeline.payoutDueDate)} 예정`
                : "—",
            state: paid || card === "VERIFIED" ? "current" : "todo",
          }
    )
    return steps
  }

  // D7 — 정산 확인 → 지급 예정 → 지급 실패 · 재지급 예정(위험색) → 지급 완료
  if (status === "PAYOUT_FAILED") {
    const failure = payoutFailureOf(detail)
    steps.push({
      label: "지급 예정",
      meta: failure?.failedAt ? formatMonthDay(failure.failedAt) : undefined,
      state: "done",
    })
    steps.push({ label: "지급 실패", meta: "재지급 예정", state: "failed" })
    steps.push({ label: "지급 완료", meta: "—", state: "todo" })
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
          : scheduled && detail.settlement.payoutHold?.sanction
            ? PAYOUT_SANCTION_HOLD.stepMeta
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
