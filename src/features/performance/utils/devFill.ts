import { parseServerDateTime } from "@/common/utils/formatDate"
import type {
  AgeGroup,
  CreatorPerformanceDetail,
} from "@/features/performance/types"

/*
  서버가 아직 주지 않는 값(09 성과 관리 · back-end main 5fe54620 · 2026-12-23 운영 배포 기준) — 화면은 전부 그리고,
  **개발 서버(`pnpm dev`)에서만** 목업 값으로 채운다. 배포본은 「준비 중」이거나 그 칸을 그리지 않는다
  (`common/utils/devMock.ts`와 같은 규칙). 서버에 값이 생기면 그 값을 먼저 쓴다.

  - 연령대 안 여 · 남 인원(`AgeGroup.femaleCount` · `maleCount`) — 서버 `CreatorPerformanceDto.AgeGroup`은
    인원 합(count)과 전체 대비 %만 준다
  - 리워드 지급 날짜 — 서버 응답에 지급 시각이 없다(주문 종결 · 정산 확정 시각은 12-23부터 서버 값)

  12-23 배포로 서버 값이 된 것(여기서 뺐다): 게시물 제목 · 등록 시각(`traffic.post.info`) · 날짜별 · 시간대별
  조회 · 주문(`daily`) · 옵션별 성과(`ProductRow.options`) · 성과 보고서 PDF(`reportAvailable` · `/report`).
*/

const DEV = import.meta.env.DEV

export const NOT_READY = "준비 중"

/**
 * 연령대 안 여 · 남 인원. 서버 값 → (개발 서버) % × 표본으로 만든 목업 → (배포본) null = 「준비 중」.
 */
export function ageGenderCounts(
  group: AgeGroup,
  sampleSize: number
): { female: number; male: number } | null {
  if (group.femaleCount !== undefined && group.maleCount !== undefined) {
    return { female: group.femaleCount, male: group.maleCount }
  }
  if (!DEV) return null
  const toCount = (percent: number | null) =>
    Math.round(((percent ?? 0) * sampleSize) / 100)
  return { female: toCount(group.female), male: toCount(group.male) }
}

export interface StageDates {
  /** 주문 전부 종결 · 집계 완료(서버 `ordersClosedAt`) */
  collectedAt: string | null
  /** 정산 확정(서버 `settlementConfirmedAt`) */
  confirmedAt: string | null
  /** 리워드 지급 — 서버에 없어 개발 서버만 종료일 +17일 목업 · 배포본은 null(표시하지 않음) */
  paidAt: string | null
}

/** 단계 날짜(MM.DD · KST) — 서버 시각은 UTC 순간이다 */
export function stageDates(detail: CreatorPerformanceDetail): StageDates {
  const monthDay = (value: string | null) =>
    value ? parseServerDateTime(value).format("MM.DD") : null
  const paidAt =
    DEV && detail.settlementConfirmedAt
      ? parseServerDateTime(detail.groupBuy.periodEndAt)
          .add(17, "day")
          .format("MM.DD")
      : null
  return {
    collectedAt: monthDay(detail.ordersClosedAt),
    confirmedAt: monthDay(detail.settlementConfirmedAt),
    paidAt,
  }
}
