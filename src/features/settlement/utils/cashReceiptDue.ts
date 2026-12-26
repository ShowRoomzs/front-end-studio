import { mockScenario } from "@/common/utils/devMock"
import type {
  SettlementDetail,
  SettlementListItem,
} from "@/features/settlement/types"
import { addDays, today } from "@/features/settlement/utils/format"

/*
  현금영수증 제출 기한 · 미제출(1222 요청서 S-4 · 시안 10 rev.11 D6 · D6d · L4).

  - 기한 = 내 몫이 입금된 날부터 5일(입금 다음 날이 1일째 · 주말 · 공휴일 포함). 서버가 정해 내린다 —
    상세 · 목록 `cashReceipt.submitDueDate` · `submitOverdue`(back-end main 5fe54620 · 65 문서 3-3).
  - 미제출 = 기한이 지나도록 한 번도 올리지 않은 건(PENDING_INPUT). 반려는 기한이 지나도 「반려」 그대로.
  - 기한 뒤에도 올릴 수 있고, 다음 정산 지급은 보류하지 않는다. D-N 배지 · 「기한 지남」 이력 줄은 화면이 만든다.

  시안 상태 미리보기(개발 서버 전용 · 배포본은 `mockScenario()`가 늘 null): 상세 `?mock=d6d`(기한 지남)
  · 목록 `?mock=l4`(지급 완료 첫 행 미제출 · 둘째 행 기한 안).
*/

/** 제출 기한 — 입금된 날부터 며칠(달력 · 서버 `settlement.cash-receipt-submit-days` · 정책 API에는 없다) */
export const CASH_RECEIPT_SUBMIT_DAYS = 5

export interface CashReceiptDue {
  /** 제출 기한(YYYY-MM-DD) — 이 날 23:59까지 */
  dueDate: string
  /** 기한이 지났고 한 번도 올리지 않았다 — D6d · L4 「미제출」 */
  overdue: boolean
}

/** 상세 `?mock=d6d` — 지급 뒤 아직 올리지 않은 건을 「어제가 기한」으로 */
export function withDevCashReceiptDue(
  detail: SettlementDetail
): SettlementDetail {
  const receipt = detail.cashReceipt
  if (
    mockScenario() !== "d6d" ||
    !receipt ||
    !detail.timeline.paidAt ||
    receipt.cardStatus !== "PENDING_INPUT"
  ) {
    return detail
  }
  return {
    ...detail,
    cashReceipt: {
      ...receipt,
      submitDueDate: addDays(today(), -1),
      submitOverdue: true,
    },
  }
}

/** 목록 `?mock=l4` — 지급 완료 행 둘에 기한을 얹는다(첫 행 미제출 · 둘째 행 기한 안) */
export function withDevCashReceiptList(
  rows: Array<SettlementListItem>
): Array<SettlementListItem> {
  if (mockScenario() !== "l4") return rows
  let picked = 0
  return rows.map(row => {
    if (row.payoutDateKind !== "PAID" || !row.payoutDate || picked >= 2) {
      return row
    }
    picked += 1
    const overdue = picked === 1
    return {
      ...row,
      cashReceipt: {
        status: "PENDING_INPUT",
        submitDueDate: overdue
          ? addDays(today(), -1)
          : addDays(today(), CASH_RECEIPT_SUBMIT_DAYS - 2),
        submitOverdue: overdue,
        autoConfirmAt: null,
      },
    }
  })
}

/** 상세의 제출 기한 — 지급 뒤 아직 올리지 않은(PENDING_INPUT) 건만 · 서버 기한이 없으면 null */
export function cashReceiptDueOf(
  detail: SettlementDetail
): CashReceiptDue | null {
  const receipt = detail.cashReceipt
  if (
    !receipt?.submitDueDate ||
    !detail.timeline.paidAt ||
    receipt.cardStatus !== "PENDING_INPUT"
  ) {
    return null
  }
  return { dueDate: receipt.submitDueDate, overdue: receipt.submitOverdue }
}

/**
 * 목록 행의 제출 기한(65 문서 3-3 「지급(예정)일 칸」 스튜디오 열) — PENDING_INPUT일 때만. 올린 뒤(SUBMITTED) ·
 * 반려 · 확인은 지급일 그대로라 null
 */
export function listCashReceiptDueOf(
  row: SettlementListItem
): CashReceiptDue | null {
  const receipt = row.cashReceipt
  if (receipt?.status !== "PENDING_INPUT" || !receipt.submitDueDate) {
    return null
  }
  return { dueDate: receipt.submitDueDate, overdue: receipt.submitOverdue }
}
