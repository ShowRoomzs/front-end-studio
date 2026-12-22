import { mockScenario } from "@/common/utils/devMock"
import type {
  SettlementDetail,
  SettlementListItem,
} from "@/features/settlement/types"
import { addDays, daysUntil, today } from "@/features/settlement/utils/format"

/*
  현금영수증 제출 기한 · 미제출(2026-12-22 대표 결정 · 요청서 S-4 · 시안 10 rev.11 D6 · D6d · L4).

  - 기한 = 인플루언서 몫이 입금된 날부터 5일(입금 다음 날이 1일째 · 주말 · 공휴일 포함 · 5일째 23:59까지).
    예) 09.02 지급 → 09.07까지 → 09.08부터 「미제출」. 다시 지급되면 다시 지급된 날부터 센다(서버가 정한다).
  - 미제출 = 기한이 지나도록 한 번도 올리지 않은 건. 반려된 건은 기한이 지나도 「반려」 그대로.
  - 기한 뒤에도 올릴 수 있고, 다음 정산 지급은 보류하지 않는다. 알림 3번(지급일 · 3일째 · 5일째)은 서버 일이다.

  서버(back-end main 835c5a2e)에는 기한 · 기한 지남 값이 아직 없다. 화면은 다 그려 두고 **개발 서버(`pnpm dev`)에서만**
  지급일로 계산해 채운다 — 배포본은 서버 값이 올 때까지 지금 화면(기한 없이 「발급해 주세요」) 그대로다
  (`common/utils/devMock.ts`와 같은 규칙). 서버 값이 오면 그 값을 먼저 쓴다.

  시안 상태 미리보기(개발 서버 전용): 상세 `?mock=d6d`(기한 지남) · 목록 `?mock=l4`(지급 완료 첫 행 미제출 · 둘째 행 기한 안).
*/

const DEV = import.meta.env.DEV

/** 제출 기한 — 입금된 날부터 며칠(달력) */
export const CASH_RECEIPT_SUBMIT_DAYS = 5

export interface CashReceiptDue {
  /** 제출 기한(YYYY-MM-DD) — 이 날 23:59까지 */
  dueDate: string
  /** 기한이 지났고 한 번도 올리지 않았다 — D6d · L4 「미제출」 */
  overdue: boolean
}

/** 입금된 날 → 제출 기한(달력 + 5일) */
export function cashReceiptDueDate(paidAt: string) {
  return addDays(paidAt, CASH_RECEIPT_SUBMIT_DAYS)
}

/** 기한이 지났는가 — 기한 날 하루 동안은 아직 안이다 */
const isPastDue = (dueDate: string) => daysUntil(dueDate) < 0

/**
 * 상세 — 현금영수증 블록에 기한을 채운다(개발 서버 전용 · 서버 값이 있으면 그대로).
 * 지급이 끝났고 아직 한 번도 올리지 않은(발급 필요) 건만 기한이 있다.
 */
export function withDevCashReceiptDue(
  detail: SettlementDetail
): SettlementDetail {
  const receipt = detail.cashReceipt
  const paidAt = detail.timeline.paidAt
  if (
    !DEV ||
    !receipt ||
    !paidAt ||
    receipt.submitDueDate != null ||
    receipt.cardStatus !== "PENDING_INPUT" ||
    receipt.submittedAt
  ) {
    return detail
  }
  // ?mock=d6d — 어제가 기한이었던 것으로(D6d 미제출)
  const dueDate =
    mockScenario() === "d6d" ? addDays(today(), -1) : cashReceiptDueDate(paidAt)
  return {
    ...detail,
    cashReceipt: {
      ...receipt,
      submitDueDate: dueDate,
      submitOverdue: isPastDue(dueDate),
    },
  }
}

/** 목록 — `?mock=l4`일 때만 지급 완료 행 둘에 기한을 얹는다(목록 응답에는 증빙 유형이 없어 계산할 수 없다) */
export function withDevCashReceiptList(
  rows: Array<SettlementListItem>
): Array<SettlementListItem> {
  if (!DEV || mockScenario() !== "l4") return rows
  let picked = 0
  return rows.map(row => {
    if (row.payoutDateKind !== "PAID" || !row.payoutDate || picked >= 2) {
      return row
    }
    picked += 1
    const dueDate =
      picked === 1
        ? cashReceiptDueDate(row.payoutDate)
        : addDays(today(), CASH_RECEIPT_SUBMIT_DAYS - 2)
    return {
      ...row,
      cashReceipt: {
        ...row.cashReceipt,
        status: "PENDING_INPUT",
        submitDueDate: dueDate,
        submitOverdue: isPastDue(dueDate),
      },
    }
  })
}

/** 상세의 제출 기한 — 지급 뒤 발급 필요(아직 올리지 않음)일 때만 · 서버(또는 개발 서버 목업) 값이 없으면 null */
export function cashReceiptDueOf(
  detail: SettlementDetail
): CashReceiptDue | null {
  const receipt = detail.cashReceipt
  if (
    !receipt?.submitDueDate ||
    !detail.timeline.paidAt ||
    receipt.cardStatus !== "PENDING_INPUT" ||
    receipt.submittedAt
  ) {
    return null
  }
  return {
    dueDate: receipt.submitDueDate,
    overdue: receipt.submitOverdue ?? isPastDue(receipt.submitDueDate),
  }
}

/** 목록 행의 제출 기한 — 없으면 null(지급일 칸은 원래대로) */
export function listCashReceiptDueOf(
  row: SettlementListItem
): CashReceiptDue | null {
  const dueDate = row.cashReceipt?.submitDueDate
  if (!dueDate) return null
  return {
    dueDate,
    overdue: row.cashReceipt?.submitOverdue ?? isPastDue(dueDate),
  }
}
