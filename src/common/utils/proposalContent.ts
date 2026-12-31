import dayjs from "dayjs"

/*
  받은 제안서의 줄 글 — 제안 링크(01m)와 연결·소통(04)이 같은 말을 쓴다(12.30 · AK-75 · AK-80 · AK-90).
*/

/** 희망 공구 기간의 재료 — 사본 `conditions.period` */
export interface ProposalPeriod {
  /** DATES · DAYS */
  type?: string
  start?: string
  end?: string
  days?: number
}

/** 희망 공구 기간 — 「1월 12일 ~ 1월 18일 (7일)」 · 일수만 정했으면 「7일」 */
export function proposalPeriodText(
  period: ProposalPeriod | null | undefined
): string | null {
  if (!period) return null
  if (period.type === "DATES" && period.start && period.end) {
    const start = dayjs(period.start.slice(0, 10))
    const end = dayjs(period.end.slice(0, 10))
    return `${start.format("M월 D일")} ~ ${end.format("M월 D일")} (${end.diff(start, "day") + 1}일)`
  }
  return period.days == null ? null : `${period.days}일`
}

/** 샘플 제공 — 보내는 때. 샘플이 없으면(NONE) 줄째 뺀다 */
export const SAMPLE_PROVIDE_LABEL: Record<string, string> = {
  ADVANCE: "제안 수락 후",
  AFTER_CONFIRM: "계약 후",
}

/** 판매 방식 */
export const SALES_IN_SHOWROOM = "쇼룸에서 판매"
