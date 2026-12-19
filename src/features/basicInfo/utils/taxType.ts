import {
  issuesCashReceipt,
  TAX_TYPE_LABEL,
  type TaxType,
} from "@/common/constants/taxType"
import { TAX_TYPE_EVIDENCE_SHORT } from "@/features/basicInfo/constants/params"

/** 「일반과세자(세금계산서 발행)」 — 확인 중 · 반려 문장에서 지금 유형을 말할 때 */
export function taxTypeWithEvidence(taxType: TaxType) {
  return `${TAX_TYPE_LABEL[taxType]}(${TAX_TYPE_EVIDENCE_SHORT[taxType]})`
}

/**
 * 과세유형이 바뀌면 증빙이 어떻게 달라지는지 — T11 고지 · T12 요청 상자 · T12b 배너가 같은 갈래를 쓴다.
 * 세금계산서 ↔ 현금영수증이 바뀔 때만 증빙이 달라진다(일반 ↔ 간이 발급 가능은 세금계산서 그대로).
 */
export function taxTypeEvidenceChange(from: TaxType, to: TaxType) {
  if (issuesCashReceipt(to) && !issuesCashReceipt(from)) return "toReceipt"
  if (issuesCashReceipt(from) && !issuesCashReceipt(to)) return "toInvoice"
  return "same"
}
