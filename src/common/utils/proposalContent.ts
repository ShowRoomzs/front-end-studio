/*
  받은 제안서의 줄 글 — 제안 링크(01m)와 연결·소통(04)이 같은 말을 쓴다(12.30 · AK-75 · AK-80 · AK-90).
*/

/**
 * 희망 공구 기간 — 사본 `conditions.period`. 글은 서버가 만들어 준다(「1월 12일 ~ 1월 18일 (7일)」).
 * 날짜로 정한 옛 사본도 서버가 읽을 때 같은 글로 바꿔 내린다(`ProposalSnapshotFactory.upgradeFromV1`).
 */
export interface ProposalPeriod {
  text?: string
  negotiable?: boolean
}

export const proposalPeriodText = (
  period: ProposalPeriod | null | undefined
): string | null => period?.text?.trim() || null

/** 샘플 제공 — 보내는 때. 샘플이 없으면(NONE) 줄째 뺀다 */
export const SAMPLE_PROVIDE_LABEL: Record<string, string> = {
  ADVANCE: "제안 수락 후",
  AFTER_CONFIRM: "계약 후",
}

/** 판매 방식(`ProposalSaleMethod`) — 공구 전용 링크는 수락까지만 SHOWROOMZ에서 하고 계약은 만들지 않는다 */
export type SaleMethod = "SHOWROOM" | "EXTERNAL_LINK"

export const SALE_METHOD_LABEL: Record<SaleMethod, string> = {
  SHOWROOM: "쇼룸에서 판매",
  EXTERNAL_LINK: "공구 전용 링크로 판매 (자사몰 · 스마트스토어)",
}

/** 가격 조건 — 모든 제안에 같은 약속(서버 PDF와 같은 글) */
export const PRICE_CONDITION = "공구 기간 최저가 보장"

/** 샘플 비용 — [「무료」, null] · [「30,000원」, 「배송비 포함 · 브랜드에 직접 입금」]. 샘플이 없으면 null */
export function sampleFeeParts(
  sample: { type?: string; fee?: number } | null | undefined
): [value: string, note: string | null] | null {
  if (!sample?.type || !(sample.type in SAMPLE_PROVIDE_LABEL)) return null
  if (sample.fee === undefined) return null
  return sample.fee > 0
    ? [
        `${sample.fee.toLocaleString("ko-KR")}원`,
        "배송비 포함 · 브랜드에 직접 입금",
      ]
    : ["무료", null]
}
