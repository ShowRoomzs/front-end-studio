import dayjs from "dayjs"

/*
  받은 제안서의 줄 글 — 제안 링크(01m)와 연결·소통(04)이 같은 말을 쓴다(12.30 · AK-75 · AK-80 · AK-90).
*/

/*
  12.30 서버에서 새로 받을 값(이름 확정 전) — 서버가 정해지면 여기와 두 사본 타입(`ProposalSnapshotContent` ·
  `ProposalSnapshotDto`)의 칸만 고친다.
  - `conditions.period.text`: 희망 공구 기간 글(30자) · `items[].intro`: 상품 소개(100자)
  - `conditions.sample.fee`: 샘플 비용(원 · 무료는 0) · `conditions.salesMethod`: 판매 방식
*/

/** 희망 공구 기간의 재료 — 사본 `conditions.period` */
export interface ProposalPeriod {
  /** 브랜드가 적은 글 — 있으면 그대로 보여 준다(결정 7-77) */
  text?: string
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
  if (period.text?.trim()) return period.text.trim()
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

/** 판매 방식 — 쇼룸 · 공구 전용 링크(자사몰 · 스마트스토어). 공구 전용 링크는 수락까지만 SHOWROOMZ에서 한다 */
export type SalesMethod = "SHOWROOM" | "EXTERNAL_LINK"

export const SALES_METHOD_LABEL: Record<SalesMethod, string> = {
  SHOWROOM: "쇼룸에서 판매",
  EXTERNAL_LINK: "공구 전용 링크로 판매 (자사몰 · 스마트스토어)",
}

/** 모르는 값 · 값이 없으면 쇼룸 — 지금까지의 제안은 모두 쇼룸이다 */
export const toSalesMethod = (value: string | null | undefined): SalesMethod =>
  value === "EXTERNAL_LINK" ? "EXTERNAL_LINK" : "SHOWROOM"

/** 샘플 비용 — [「무료」] · [「30,000원」, 「배송비 포함 · 브랜드에 직접 입금」]. 샘플이 없거나 서버가 주지 않으면 null */
export function sampleFeeParts(
  sample: { type?: string; fee?: number | null } | null | undefined
): [value: string, note: string | null] | null {
  if (!sample?.type || !(sample.type in SAMPLE_PROVIDE_LABEL)) return null
  if (sample.fee == null) return null
  return sample.fee > 0
    ? [
        `${sample.fee.toLocaleString("ko-KR")}원`,
        "배송비 포함 · 브랜드에 직접 입금",
      ]
    : ["무료", null]
}

/** 상품 소개 글 — 옛 사본은 특장점 목록을 줄바꿈으로 잇는다(백엔드용 2장 · AK-68) */
export function productIntroText(item: {
  intro?: string
  features?: ReadonlyArray<string>
}): string | null {
  const text =
    item.intro ?? (item.features ?? []).filter(line => line.trim()).join("\n")
  return text.trim() || null
}

/** 가격 조건 — 모든 제안에 같은 약속(결정 7-99) */
export const PRICE_CONDITION = "공구 기간 최저가 보장"

/** 상품으로 만든 짧은 이름 — 「글로우 세럼 50ml」 · 「수분 크림 60ml 외 2종」(백엔드용 3장 · AK-77) */
export function productSummaryText(names: ReadonlyArray<string>): string {
  return names.length > 1
    ? `${names[0]} 외 ${names.length - 1}종`
    : (names[0] ?? "")
}
