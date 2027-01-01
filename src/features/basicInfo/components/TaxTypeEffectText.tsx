import type { TaxType } from "@/common/constants/taxType"
import { taxTypeEvidenceChange } from "@/features/basicInfo/utils/taxType"

/** 「승인되면 다음 정산부터 …」 뒤 문장 */
export default function TaxTypeEffectText(props: {
  /** 지금 과세유형 — 미등록(null)이면 세금계산서로 본다 */
  from: TaxType | null
  to: TaxType
  /** 요청 상자(T12)는 「…을 발급해요」만 · 모달(T11)은 누구에게까지 적는다 */
  brief?: boolean
}) {
  switch (taxTypeEvidenceChange(props.from, props.to)) {
    case "toReceipt":
      return (
        <>
          세금계산서 대신 <b>지출증빙용 현금영수증</b>을{" "}
          {!props.brief && "공구를 진행한 브랜드에 "}발급해요
        </>
      )
    case "toInvoice":
      return (
        <>
          현금영수증 대신 <b>세금계산서</b>를 공구를 진행한 브랜드 앞으로
          발행해요
        </>
      )
    default:
      return (
        <>
          <b>세금계산서 발행은 그대로</b>예요
        </>
      )
  }
}
