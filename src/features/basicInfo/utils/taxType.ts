import {
  issuesCashReceipt,
  TAX_TYPE_LABEL,
  type TaxType,
} from "@/common/constants/taxType"
import { TAX_TYPE_EVIDENCE_SHORT } from "@/features/basicInfo/constants/params"
import type {
  BusinessTypeChangeBanner,
  SettlementInfoResponse,
} from "@/features/basicInfo/types"

/** 과세유형이 없는 사업자(12.10 이전 가입)를 서버가 보는 값 — 일반과세자(세금계산서 · `SettlementEvidenceType.of`) */
export const UNSET_TAX_TYPE_FALLBACK: TaxType = "GENERAL"

/** 과세유형 라벨 — 없으면 「과세유형 미등록」 */
export function taxTypeLabel(taxType: TaxType | null) {
  return taxType ? TAX_TYPE_LABEL[taxType] : "과세유형 미등록"
}

/** 「일반과세자(세금계산서 발행)」 — 확인 중 · 반려 문장에서 지금 유형을 말할 때 */
export function taxTypeWithEvidence(taxType: TaxType | null) {
  const evidence = TAX_TYPE_EVIDENCE_SHORT[taxType ?? UNSET_TAX_TYPE_FALLBACK]
  return `${taxTypeLabel(taxType)}(${evidence})`
}

/**
 * 과세유형이 바뀌면 증빙이 어떻게 달라지는지 — T11 고지 · T12 요청 상자 · T12b 배너가 같은 갈래를 쓴다.
 * 세금계산서 ↔ 현금영수증이 바뀔 때만 증빙이 달라진다(일반 ↔ 간이 발급 가능은 세금계산서 그대로).
 * 지금 값이 없으면(미등록) 서버처럼 세금계산서로 본다.
 */
export function taxTypeEvidenceChange(from: TaxType | null, to: TaxType) {
  if (issuesCashReceipt(to) && !issuesCashReceipt(from)) return "toReceipt"
  if (issuesCashReceipt(from) && !issuesCashReceipt(to)) return "toInvoice"
  return "same"
}

/**
 * 서버는 사업자 여부 · 과세유형 변경 요청 배너를 `businessTypeChange` 한 칸에 싣는다(최근 1건 · type으로 구분).
 * 화면은 자리가 달라(사업자 여부 상자 · 과세유형 상자) 둘로 나눠 그린다.
 */
export function splitProfileChange(settlement: SettlementInfoResponse): {
  businessTypeChange: BusinessTypeChangeBanner | null
  taxTypeChange: BusinessTypeChangeBanner | null
} {
  const change = settlement.businessTypeChange
  if (!change) return { businessTypeChange: null, taxTypeChange: null }
  return change.type === "CREATOR_TAX_TYPE"
    ? { businessTypeChange: null, taxTypeChange: change }
    : { businessTypeChange: change, taxTypeChange: null }
}
