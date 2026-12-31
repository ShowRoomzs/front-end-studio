import { useGetBasicInfoSettlement } from "@/features/basicInfo/hooks/useBasicInfoQueries"
import type { TaxType } from "@/common/constants/taxType"
import type { EvidenceType } from "@/features/contracts/types"

/**
 * 지금 내 증빙 방식 — 계약 조건의 세금 행(06 · 07)이 쓴다. 계약 상세 응답에는 증빙 칸이 없어(back-end
 * `CreatorContractDetailResponse`) 기본정보 정산 탭의 현재 값으로 정한다: 사업자는 `taxType.evidenceType`
 * (세금계산서 · 현금영수증 · `CreatorBasicInfoDto.TaxType`), 비사업자는 원천징수. 정산마다 확정일 값으로 다시
 * 정해지는 것은 정산 상세의 `evidenceType`이다. 불러오기 전 · 실패면 undefined — 계약의 `withholdingType`으로 가른다.
 */
export function useCurrentEvidenceType(): EvidenceType | undefined {
  const { data } = useGetBasicInfoSettlement(true)
  if (!data) return undefined
  if (data.businessType.value === "INDIVIDUAL") return "WITHHOLDING"
  return data.taxType?.evidenceType ?? undefined
}

/** 지금 내 과세유형 — 사업자만(비사업자 · 미등록 · 불러오기 전은 null) */
export function useCurrentTaxType(): TaxType | null {
  const { data } = useGetBasicInfoSettlement(true)
  return data?.taxType?.value ?? null
}
