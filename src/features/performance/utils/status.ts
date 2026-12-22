import type {
  CreatorPerformanceDetail,
  CreatorPerformanceListItem,
  CreatorPerformanceStatus,
  CreatorPerformanceSummary,
} from "@/features/performance/types"

/*
  성과 상태 「지급 실패」 → 「정산 완료」(1220 Z-8 ⑤ · 시안 09 rev.4 ⑥ · 파트너센터 16 rev.13 ②).
  성과로는 확정이고 지급 여부는 정산 관리에서만 본다. 서버는 아직 PAYOUT_FAILED(「지급 실패」 · 위험색)를 따로
  내리므로(61 8-1 묶음 상태 `stage`는 계획) 서비스가 응답을 받자마자 여기서 SETTLED로 접는다.
  - 목록 · 상세: 상태 · 라벨 · 톤을 정산 완료로
  - 요약: 지급 실패 건수를 정산 완료에 더한다(칩은 3종만)
  - 필터: 정산 완료를 고르면 서버에는 지급 실패도 함께 보낸다(`toListSearchParams`)
*/

const SETTLED = {
  status: "SETTLED" as CreatorPerformanceStatus,
  statusLabel: "정산 완료",
  statusTone: "SUCCESS" as const,
}

export function foldListItem(
  item: CreatorPerformanceListItem
): CreatorPerformanceListItem {
  return item.status === "PAYOUT_FAILED" ? { ...item, ...SETTLED } : item
}

export function foldSummary(
  summary: CreatorPerformanceSummary
): CreatorPerformanceSummary {
  const failed = summary.statusCounts.PAYOUT_FAILED ?? 0
  return {
    ...summary,
    statusCounts: {
      ...summary.statusCounts,
      SETTLED: (summary.statusCounts.SETTLED ?? 0) + failed,
      PAYOUT_FAILED: 0,
    },
  }
}

export function foldDetail(
  detail: CreatorPerformanceDetail
): CreatorPerformanceDetail {
  if (detail.groupBuy.status !== "PAYOUT_FAILED") return detail
  return { ...detail, groupBuy: { ...detail.groupBuy, ...SETTLED } }
}

/** 화면 칩 3종(시안 L1) — 지급 실패는 정산 완료 안에 있다 */
export const VISIBLE_PERFORMANCE_STATUSES: ReadonlyArray<CreatorPerformanceStatus> =
  ["COLLECTING", "ADJUSTING", "SETTLED"]
