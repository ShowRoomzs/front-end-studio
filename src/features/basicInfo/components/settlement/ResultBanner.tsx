import { useEffect, useRef } from "react"

import { issuesCashReceipt } from "@/common/constants/taxType"
import { RequestBox } from "@/features/basicInfo/components/parts"
import type {
  BusinessTypeChangeBanner,
  SettlementInfoResponse,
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
    // 함께 낸 과세유형이 간이(발급 불가)면 증빙이 현금영수증이다(12.10 · 승인되면 과세유형도 같이 반영된다)
    const cashReceipt = issuesCashReceipt(
      settlement.taxType?.value ?? change.requestedTaxType
    )

    return (
      <RequestBox
        tone="accent"
        className="mb-3.5"
        title={
          cashReceipt
            ? "개인사업자로 변경됐어요 · 지출증빙용 현금영수증은 공구를 진행한 브랜드 사업자등록번호로 발급해요"
            : "개인사업자로 변경됐어요 · 세금계산서는 공구를 진행한 브랜드 앞으로 발행해요(리워드에 부가세 포함)"
        }
      >
        {/* 현금영수증은 지급 뒤에 낸다(12.11) · 입금된 날 발급 · 파일은 5일 안에(AK-38) */}
        {cashReceipt ? (
          <>
            리워드가 입금되면 <b>정산 관리</b>에 발급 카드가 나타나요 ·{" "}
            <b>입금된 날</b> 발급하고, 파일은 <b>5일 안에</b> 올려 주세요 · 이
            안내는 <b>한 번만</b> 보여요.
          </>
        ) : (
          <>
            정산이 자동 확정되면 <b>정산 관리</b>에 발행 카드가 나타나요 ·
            홈택스에서 발행한 뒤 <b>파일을 올리면</b> 운영팀 확인 후 지급돼요 ·
            이 안내는 <b>한 번만</b> 보여요.
          </>
        )}
      </RequestBox>
    )
  }

  // 상호 명의 계좌는 1차에 받지 않아(50 설계서 1-4) 서버가 「변경 필요」를 내릴 때만 계좌 문장을 붙인다
  const needsAccountChange =
    change.accountChangeRequiredOnApproval ||
    settlement.account.verification.status === "CHANGE_REQUIRED"

  return (
    <RequestBox tone="success" className="mb-3.5" title="비사업자로 변경됐어요">
      <b>다음 정산부터</b> SHOWROOMZ가 브랜드의 위임을 받아 2.2%를 원천징수한 뒤
      입금해요
      {needsAccountChange ? (
        <>
          {" "}
          · 지금 계좌는 상호 명의라 <b>본인 실명 계좌로 바꿔야 지급</b>돼요.
        </>
      ) : (
        "."
      )}
    </RequestBox>
  )
}

/** T12b 문장 — 제목 뒤쪽 · 이미 확정된 정산 안내(증빙이 그대로면 없음) */
const TAX_TYPE_RESULT_COPY: Record<
  ReturnType<typeof taxTypeEvidenceChange> | "unknown",
  { title: string; settled?: string }
> = {
  toReceipt: {
    title: "앞으로는 세금계산서 대신 지출증빙용 현금영수증을 발급해요",
    settled: "이미 확정된 정산은 원래대로 세금계산서를 발행해 주세요",
  },
  toInvoice: {
    title:
      "앞으로는 현금영수증 대신 세금계산서를 공구를 진행한 브랜드 앞으로 발행해요",
    settled: "이미 확정된 정산은 원래대로 현금영수증을 발급해 주세요",
  },
  same: { title: "세금계산서 발행은 그대로예요" },
  unknown: {
    title: "앞으로는 공구를 진행한 브랜드 앞으로 세금계산서를 발행해요",
    settled: "이미 확정된 정산은 확정 당시 방식 그대로 증빙해 주세요",
  },
}

/**
 * T12b 과세유형 변경 완료 배너 — T5와 같은 규격(악센트 · 한 번만 · 닫기는 사업자 여부와 같은 API).
 * 적용 기준 = 정산이 확정되는 날 승인되어 있는 과세유형(12.10) — 적용 시작일(`taxType.effectiveFrom`) 이후 확정되는 정산부터,
 * 이미 확정된 정산은 원래 증빙.
 *
 * 바뀐 갈래는 요청 전 과세유형(`previousTaxType`)으로 가른다. 그 값이 없으면 — 새 값이 현금영수증일 때 이전은 반드시
 * 세금계산서라(같은 값은 409) 확실하고, 새 값이 세금계산서면 알 수 없어 중립 문장으로 둔다.
 */
export function TaxTypeResultBanner(props: {
  change: BusinessTypeChangeBanner
  /** 적용 시작일(`LocalDate` · KST) — `taxType.effectiveFrom` */
  effectiveFrom: string | null
  onSeen: (requestId: number) => void
}) {
  const { change, effectiveFrom, onSeen } = props
  useSeenOnce(change.requestId, onSeen)

  const effective = formatMonthDay(effectiveFrom)
  const { previousTaxType, requestedTaxType } = change
  const evidence = issuesCashReceipt(requestedTaxType)
    ? "toReceipt"
    : previousTaxType && requestedTaxType
      ? taxTypeEvidenceChange(previousTaxType, requestedTaxType)
      : "unknown"
  const copy = TAX_TYPE_RESULT_COPY[evidence]

  return (
    <RequestBox
      tone="accent"
      className="mb-3.5"
      title={`과세유형이 바뀌었어요 · ${copy.title}`}
    >
      <b>
        {effective ? `${effective} 이후 확정되는 정산` : "다음 확정되는 정산"}
      </b>
      부터 적용돼요
      {copy.settled && ` · ${copy.settled}`} · 이 안내는 <b>한 번만</b> 보여요.
    </RequestBox>
  )
}
