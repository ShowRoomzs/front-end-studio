import { SETTLEMENT_STATUS_TONE } from "@/features/settlement/constants/params"
import type {
  SettlementDetail,
  SettlementListItem,
} from "@/features/settlement/types"

/*
  정산 상태 색을 화면 말로 맞춘다(1220 Y-17) — 서비스가 응답을 받자마자 한 번 거친다.

  - 상태 값 · 라벨은 서버 그대로다. 서버(back-end main 5fe54620)가 확정 뒤 상태를 내 몫 지급 결과로 내리고
    (`SettlementPartyViews.viewerStatus`), PAYOUT_FAILED 라벨도 「지급 실패」(`partyLabel`)라 화면이 다시 판정하지 않는다.
  - 색만 덮는다: 서버는 지급 예정을 NEUTRAL(회색)로 내리고, 시안 10 rev.8 ② · DS v1.4는 파랑(INFO)이다.
*/

export function normalizeListItem(
  item: SettlementListItem
): SettlementListItem {
  return {
    ...item,
    statusTone: SETTLEMENT_STATUS_TONE[item.status] ?? item.statusTone,
  }
}

export function normalizeDetail(detail: SettlementDetail): SettlementDetail {
  const { settlement } = detail
  return {
    ...detail,
    settlement: {
      ...settlement,
      statusTone:
        SETTLEMENT_STATUS_TONE[settlement.status] ?? settlement.statusTone,
    },
  }
}
