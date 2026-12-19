import { useEffect, useRef } from "react"

import StatusBadge from "@/common/components/StatusBadge/StatusBadge"
import { issuesCashReceipt } from "@/common/constants/taxType"
import { RequestBox } from "@/features/basicInfo/components/parts"
import { isTaxTypeUiEnabled } from "@/features/basicInfo/services/basicInfoService"
import type {
  BusinessTypeChangeBanner,
  SettlementInfoResponse,
  TaxTypeChangeBanner,
} from "@/features/basicInfo/types"
import { formatMonthDay } from "@/features/basicInfo/utils/format"
import { taxTypeEvidenceChange } from "@/features/basicInfo/utils/taxType"

/** 보여 준 직후 한 번만 [닫기]를 부른다 — StrictMode 이중 실행 · 재조회에도 한 번(서버도 멱등이지만 요청을 아낀다) */
function useSeenOnce(requestId: number, onSeen: (requestId: number) => void) {
  const acknowledgedRef = useRef<number | null>(null)

  useEffect(() => {
    if (acknowledgedRef.current === requestId) return
    acknowledgedRef.current = requestId
    onSeen(requestId)
  }, [requestId, onSeen])
}

/**
 * 사업자 구분 변경 승인 배너(T5 개인사업자 · T10 비사업자) — 탭 맨 위.
 *
 * 「이 안내는 한 번만 보입니다」(T5) — 보여 준 직후 [닫기](`…/acknowledge`)를 조용히 부른다.
 * 지금 화면에서는 배너가 남고 다음 진입부터 사라진다(50 설계서 5-2 · 언제 닫을지는 FE 결정).
 * T10도 시안에 닫기 버튼이 없어 같은 방식이다.
 */
export default function ResultBanner(props: {
  settlement: SettlementInfoResponse
  change: BusinessTypeChangeBanner
  onSeen: (requestId: number) => void
}) {
  const { settlement, change, onSeen } = props
  useSeenOnce(change.requestId, onSeen)

  if (change.type === "TO_BUSINESS") {
    // 함께 낸 과세유형이 간이(발급 불가)면 증빙이 현금영수증이다(1210 · DEV 목업에서만 값이 있다)
    const cashReceipt =
      isTaxTypeUiEnabled() &&
      issuesCashReceipt(settlement.business?.taxType ?? change.taxType)

    return (
      <RequestBox
        tone="accent"
        className="mb-3.5"
        badge={<StatusBadge variant="success">승인</StatusBadge>}
        title={
          cashReceipt
            ? "개인사업자로 변경되었어요 · 지출증빙용 현금영수증은 공구를 진행한 브랜드 사업자등록번호로 발급해요"
            : "개인사업자로 변경되었어요 · 세금계산서는 공구를 진행한 브랜드 앞으로 발행해요(리워드에 부가세 포함)"
        }
      >
        정산이 자동 확정되면 <b>정산 관리</b>에 {cashReceipt ? "발급" : "발행"}{" "}
        카드가 나타납니다 · 홈택스에서 {cashReceipt ? "발급" : "발행"}한 뒤{" "}
        <b>파일을 올리면</b> {cashReceipt ? "브랜드" : "운영팀"} 확인 후
        지급됩니다 · 이 안내는 <b>한 번만</b> 보입니다.
      </RequestBox>
    )
  }

  // 상호 명의 계좌는 1차에 받지 않아(50 설계서 1-4) 서버가 「변경 필요」를 내릴 때만 계좌 문장을 붙인다
  const needsAccountChange =
    change.accountChangeRequiredOnApproval ||
    settlement.account.verification.status === "CHANGE_REQUIRED"

  return (
    <RequestBox
      tone="success"
      className="mb-3.5"
      badge={<StatusBadge variant="success">승인</StatusBadge>}
      title="비사업자로 변경되었어요"
    >
      <b>다음 정산부터</b> SHOWROOMZ가 브랜드의 위임을 받아 3.3%를 원천징수한 뒤
      입금합니다
      {needsAccountChange ? (
        <>
          {" "}
          · 지금 계좌는 상호 명의라 <b>본인 실명 계좌로 바꿔야 지급</b>됩니다.
        </>
      ) : (
        "."
      )}
    </RequestBox>
  )
}

/**
 * T12b 과세유형 변경 완료 배너 — T5와 같은 규격(악센트 · 한 번만).
 * 적용 기준 = 정산이 확정되는 날 승인되어 있는 과세유형(12.10) — 적용 시작일 이후 확정되는 정산부터, 이미 확정된 정산은 원래 증빙.
 */
export function TaxTypeResultBanner(props: {
  change: TaxTypeChangeBanner
  onSeen: (requestId: number) => void
}) {
  const { change, onSeen } = props
  useSeenOnce(change.requestId, onSeen)

  const effective = formatMonthDay(change.effectiveDate)
  const evidenceChange = taxTypeEvidenceChange(
    change.fromTaxType,
    change.taxType
  )

  return (
    <RequestBox
      tone="accent"
      className="mb-3.5"
      badge={<StatusBadge variant="success">승인</StatusBadge>}
      title={
        evidenceChange === "toReceipt"
          ? "과세유형이 바뀌었어요 · 앞으로는 세금계산서 대신 지출증빙용 현금영수증을 발급해요"
          : evidenceChange === "toInvoice"
            ? "과세유형이 바뀌었어요 · 앞으로는 현금영수증 대신 세금계산서를 발행해요"
            : "과세유형이 바뀌었어요 · 세금계산서 발행은 그대로예요"
      }
    >
      <b>
        {effective ? `${effective} 이후 확정되는 정산` : "다음 확정되는 정산"}
      </b>
      부터 적용돼요
      {evidenceChange === "toReceipt" &&
        " · 이미 확정된 정산은 원래대로 세금계산서를 발행해 주세요"}
      {evidenceChange === "toInvoice" &&
        " · 이미 확정된 정산은 원래대로 현금영수증을 발급해 주세요"}{" "}
      · 이 안내는 <b>한 번만</b> 보입니다.
    </RequestBox>
  )
}
