import type {
  CreatorContractSettlement,
  EvidenceType,
} from "@/features/contracts/types"

/** 세금 행(시안 06 rev.8 · 07 계약 조건 카드도 같은 말) — 값 · ⓘ 문구. 증빙은 「파일을 올려 주세요」(승인번호 입력 폐기 · 12.09) */
export const EVIDENCE_ROW: Record<
  EvidenceType,
  { value: string; tip: string }
> = {
  WITHHOLDING: {
    value: "비사업자 3.3%",
    tip: "사업소득 원천징수 · 브랜드가 지급하고 SHOWROOMZ가 위임받아 원천징수 후 대신 입금 · 영수증은 정산 관리에서",
  },
  TAX_INVOICE: {
    value: "세금계산서 발행",
    tip: "정산이 확정되면 공구를 진행한 브랜드 앞으로 세금계산서를 발행하고 파일을 올려 주세요 · 리워드에 부가세 포함 · 운영팀 확인 후 지급",
  },
  CASH_RECEIPT: {
    value: "현금영수증 발급",
    tip: "리워드가 입금되면 5일 안에 브랜드 사업자등록번호로 지출증빙용 현금영수증을 발급하고 파일을 올려 주세요 · 브랜드가 확인해요",
  },
}

/**
 * 증빙 유형 — 계약 상세 `settlement`에는 서버 `evidenceType`이 아직 없다(정산 상세에만 있다 · back-end origin/main
 * 835c5a2e 확인). 오면 그 값, 없으면 `withholdingType`으로 원천징수 / 세금계산서 둘만 갈린다(현금영수증은 정산 관리에서만).
 */
export function evidenceOf(
  settlement: Pick<
    CreatorContractSettlement,
    "evidenceType" | "withholdingType"
  >
): EvidenceType | null {
  if (settlement.evidenceType) return settlement.evidenceType
  if (settlement.withholdingType === "TAX_INVOICE") return "TAX_INVOICE"
  if (settlement.withholdingType === "WITHHOLDING_3_3") return "WITHHOLDING"
  return null
}
