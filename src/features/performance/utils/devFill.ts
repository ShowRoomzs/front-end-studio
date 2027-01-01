import { parseServerDateTime } from "@/common/utils/formatDate"
import type {
  AgeGroup,
  CreatorPerformanceDetail,
} from "@/features/performance/types"

export const NOT_READY = "준비 중"

/**
 * 연령대 안 여 · 남 인원 — 서버 값이 없으면 null(「준비 중」)
 */
export function ageGenderCounts(
  group: AgeGroup
): { female: number; male: number } | null {
  if (group.femaleCount !== undefined && group.maleCount !== undefined) {
    return { female: group.femaleCount, male: group.maleCount }
  }
  return null
}

export interface StageDates {
  /** 주문 전부 종결 · 집계 완료(서버 `ordersClosedAt`) */
  collectedAt: string | null
  /** 정산 확정(서버 `settlementConfirmedAt`) */
  confirmedAt: string | null
  /** 내 리워드 지급(서버 `reward.payout.paidAt`) — 지급 전이면 null */
  paidAt: string | null
}

/** 단계 날짜(MM.DD · KST) — 서버 시각은 UTC 순간이다 */
export function stageDates(detail: CreatorPerformanceDetail): StageDates {
  const monthDay = (value: string | null | undefined) =>
    value ? parseServerDateTime(value).format("MM.DD") : null
  return {
    collectedAt: monthDay(detail.ordersClosedAt),
    confirmedAt: monthDay(detail.settlementConfirmedAt),
    paidAt: monthDay(detail.reward.payout.paidAt),
  }
}
