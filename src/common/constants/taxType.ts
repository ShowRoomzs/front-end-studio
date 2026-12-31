/*
  과세유형(12.10 확정) — 사업자 인플루언서만 · 비사업자는 null. 면세사업자는 받지 않는다.
  값 이름은 서버 `CreatorTaxType`(back-end b9b386b3 · V241) 그대로다. 과세유형이 없는 사업자(12.10 이전 가입)는
  서버가 일반과세자로 보고 세금계산서로 정산한다(`SettlementEvidenceType.of`).
  인플루언서가 직접 고르고 운영팀이 홈택스에서 확인한다(국세청 조회 API 안 씀).

  쓰는 곳: 02 온보딩 · 12 기본정보 과세유형 변경 모달 — 같은 컴포넌트 `TaxTypeRadio`.
*/

export const TAX_TYPES = [
  "GENERAL",
  "SIMPLIFIED_INVOICE",
  "SIMPLIFIED_RECEIPT",
] as const

export type TaxType = (typeof TAX_TYPES)[number]

/** 운영팀 확인 상태 — 서버 `CreatorTaxTypeStatus` */
export type TaxTypeStatus = "PENDING" | "VERIFIED" | "REJECTED"

/** 라디오 · 표시 라벨(시안 02 rev.4 · 12) */
export const TAX_TYPE_LABEL: Record<TaxType, string> = {
  GENERAL: "일반과세자",
  SIMPLIFIED_INVOICE: "간이과세자 · 세금계산서 발급 가능",
  SIMPLIFIED_RECEIPT: "간이과세자 · 세금계산서 발급 불가",
}

/** 증빙 한 줄(시안 12 `.radio-i .rs`) — 세금계산서 ↔ 현금영수증 */
export const TAX_TYPE_EVIDENCE_NOTE: Record<TaxType, string> = {
  GENERAL: "세금계산서를 발행해요",
  SIMPLIFIED_INVOICE: "세금계산서를 발행해요",
  SIMPLIFIED_RECEIPT: "세금계산서 대신 지출증빙용 현금영수증을 발급해요",
}

/** 라디오 아래 회색 한 줄 — 02 온보딩(`.help` · 12.24 — 다르면 운영팀이 바로 바꾸고 알린다 · AF-46) */
export const TAX_TYPE_HELP_ONBOARDING =
  "홈택스 사업자 정보에서 확인할 수 있어요 · 고른 유형은 운영팀이 홈택스에서 확인하고, 다르면 맞는 유형으로 바꾼 뒤 알려 드려요"

/** 라디오 아래 회색 한 줄 — 12 기본정보 모달(`.hint`) */
export const TAX_TYPE_HELP =
  "홈택스 사업자 정보에서 확인할 수 있어요 · 고른 유형은 운영팀이 홈택스에서 확인해요"

/** 과세유형 변경 모달(시안 12 T11)의 짧은 한 줄 — 홈택스 확인은 아래 고지 목록이 말한다 */
export const TAX_TYPE_HELP_SHORT = "홈택스 사업자 정보에서 확인할 수 있어요"

/** 세금계산서 대신 현금영수증을 내는 유형(간이 · 발급 불가) */
export function issuesCashReceipt(taxType: TaxType | null | undefined) {
  return taxType === "SIMPLIFIED_RECEIPT"
}
