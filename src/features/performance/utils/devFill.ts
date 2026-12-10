import { notify } from "@/common/lib/notify"
import { parseServerDateTime } from "@/common/utils/formatDate"
import type {
  AgeGroup,
  CreatorPerformanceDetail,
} from "@/features/performance/types"

/*
  서버가 아직 주지 않는 값(09 성과 관리 개편 · 2026-12-09) — 화면은 전부 그리고,
  **개발 서버(`pnpm dev`)에서만** 목업 값으로 채운다. 배포본은 「준비 중」이고 가짜 숫자를 보이지 않는다
  (`common/utils/devMock.ts`와 같은 규칙). 서버에 값이 생기면 그 값을 먼저 쓴다.

  - 연령대 안 여 · 남 인원(`AgeGroup.femaleCount` · `maleCount`) — 서버는 전체 대비 %만 준다
  - 진행 단계 · 이력의 날짜(집계 완료 · 정산 확정 · 지급) — 서버 응답에 시각이 없다
  - [성과 보고서 다운로드] — 보고서 API가 없다(구성도 「남은 결정」)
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
  /** 주문 전부 종결 · 집계 완료 */
  collectedAt: string
  /** 정산 확정 */
  confirmedAt: string
  /** 리워드 지급 */
  paidAt: string
}

/**
 * 단계 날짜(MM.DD). 서버에 없어 개발 서버만 공구 종료일 기준 목업(+12 · +15 · +17일) · 배포본은 null(표시하지 않음).
 */
export function stageDates(
  detail: CreatorPerformanceDetail
): StageDates | null {
  if (!DEV) return null
  const end = parseServerDateTime(detail.groupBuy.periodEndAt)
  return {
    collectedAt: end.add(12, "day").format("MM.DD"),
    confirmedAt: end.add(15, "day").format("MM.DD"),
    paidAt: end.add(17, "day").format("MM.DD"),
  }
}

/** 보고서 API가 생기기 전까지 — 개발 서버만 버튼이 동작하고 배포본은 「준비 중」으로 잠근다 */
export const REPORT_AVAILABLE = DEV

export function downloadReportMock(groupBuyTitle: string) {
  if (!DEV) return
  notify.info("성과 보고서를 만들었어요(목업)", {
    message: `${groupBuyTitle} · 개발 서버 전용 — 보고서 API가 생기면 PDF로 내려받아요.`,
  })
}
