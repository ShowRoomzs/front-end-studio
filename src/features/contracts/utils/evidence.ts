import type { TaxType } from "@/common/constants/taxType"
import type {
  CreatorContractSettlement,
  EvidenceType,
} from "@/features/contracts/types"

/** 리워드 세금 행(시안 06 rev.30 · 07 계약 조건 카드도 같은 말) — 값 · ⓘ 문구. 증빙은 「파일을 올려 주세요」(승인번호 입력 폐기 · 12.09) */
export const EVIDENCE_ROW: Record<
  EvidenceType,
  { value: string; tip: string }
> = {
  WITHHOLDING: {
    value: "비사업자 · 원천징수 2.2%",
    tip: "사업소득 원천징수 · 브랜드가 지급하고 SHOWROOMZ가 위임받아 원천징수 후 대신 입금 · 영수증은 정산 관리에서",
  },
  TAX_INVOICE: {
    value: "사업자 · 세금계산서",
    tip: "정산이 확정되면 공구를 진행한 브랜드 앞으로 세금계산서를 발행하고 파일을 올려 주세요 · 리워드에 부가세 포함 · 운영팀 확인 후 지급",
  },
  CASH_RECEIPT: {
    value: "간이과세자 · 현금영수증",
    tip: "리워드가 입금된 날 브랜드 사업자등록번호로 지출증빙용 현금영수증을 발급하고, 파일은 5일 안에 올려 주세요 · 브랜드가 확인해요",
  },
}

/** 리워드 세금 값 — 과세유형을 알면 「일반과세자 · 세금계산서」 · 「간이과세자 · 세금계산서」로 가른다(12.31 · AK-133) */
export function evidenceValue(
  evidence: EvidenceType,
  taxType: TaxType | null | undefined
): string {
  if (evidence === "TAX_INVOICE" && taxType) {
    return taxType === "GENERAL"
      ? "일반과세자 · 세금계산서"
      : "간이과세자 · 세금계산서"
  }
  return EVIDENCE_ROW[evidence].value
}

/**
 * 증빙 유형 — 계약 상세 응답에는 증빙 칸이 없다(back-end `CreatorContractDetailResponse`). 기본정보의 현재 값
 * (`useCurrentEvidenceType` · 사업자 `taxType.evidenceType`)이 있으면 그것으로 현금영수증까지 가르고, 불러오기 전 ·
 * 실패면 계약의 `withholdingType`으로 원천징수 / 세금계산서 둘만 가른다.
 */
export function evidenceOf(
  settlement: Pick<CreatorContractSettlement, "withholdingType">,
  current?: EvidenceType
): EvidenceType | null {
  if (current) return current
  if (settlement.withholdingType === "TAX_INVOICE") return "TAX_INVOICE"
  if (settlement.withholdingType === "WITHHOLDING_3_3") return "WITHHOLDING"
  return null
}
