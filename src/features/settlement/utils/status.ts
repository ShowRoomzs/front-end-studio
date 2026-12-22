import {
  SETTLEMENT_STATUS_LABEL,
  SETTLEMENT_STATUS_TONE,
} from "@/features/settlement/constants/params"
import type {
  SettlementDetail,
  SettlementListItem,
  SettlementStatus,
  SettlementSummary,
} from "@/features/settlement/types"

/*
  정산 상태를 화면 말로 맞춘다(1220 Z-8 · Y-17) — 서비스가 응답을 받자마자 한 번 거친다.

  - 이름 · 색: 「분배 실패」 → 「지급 실패」(위험색) · 「지급 예정」 회색 → 파랑. 서버 라벨 · 톤이 바뀌어도 결과가 같다.
  - 보는 사람 몫(Z-8 ③ · 61 5-2): 지금 서버는 브랜드 몫만 실패해도 정산 전체를 PAYOUT_FAILED로 둔다. 상세는 지급 행이
    있어 내 행(CREATOR)이 지급 완료면 「지급 완료」로 고친다. 목록은 행 정보가 없어 서버 값 그대로다(서버 수정 대기).
*/

const label = (status: SettlementStatus) => SETTLEMENT_STATUS_LABEL[status]
const tone = (status: SettlementStatus) => SETTLEMENT_STATUS_TONE[status]

export function normalizeListItem(
  item: SettlementListItem
): SettlementListItem {
  return {
    ...item,
    statusLabel: label(item.status) ?? item.statusLabel,
    statusTone: tone(item.status) ?? item.statusTone,
  }
}

export function normalizeSummary(
  summary: SettlementSummary
): SettlementSummary {
  return {
    ...summary,
    statusCounts: {
      ...summary.statusCounts,
      // 옛 서버는 지급 실패 키가 없다 — 목록 쪽이 행으로 보충한다(SettlementListPage)
      PAYOUT_FAILED: summary.statusCounts.PAYOUT_FAILED ?? 0,
    },
  }
}

export function normalizeDetail(detail: SettlementDetail): SettlementDetail {
  const mine = detail.payouts.rows.find(row => row.payee === "CREATOR")
  let status = detail.settlement.status
  let paidAt = detail.timeline.paidAt
  // 브랜드 몫만 실패 — 내 돈은 이미 들어왔다(Y-14 · Z-8 ③의 화면 쪽 처리)
  if (status === "PAYOUT_FAILED" && mine?.status === "PAID") {
    status = "PAID"
    paidAt = paidAt ?? mine.date
  }
  return {
    ...detail,
    settlement: {
      ...detail.settlement,
      status,
      statusLabel: label(status) ?? detail.settlement.statusLabel,
      statusTone: tone(status) ?? detail.settlement.statusTone,
    },
    timeline: { ...detail.timeline, paidAt },
  }
}
