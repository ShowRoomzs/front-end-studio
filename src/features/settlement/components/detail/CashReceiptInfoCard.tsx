import {
  Em,
  K3Card,
  K3Note,
} from "@/common/components/DetailLayout/DetailLayout"
import {
  CopyValue,
  InfGrid,
  InfRow,
  SubHead,
} from "@/features/settlement/components/detail/K3Parts"
import { subjectJosa } from "@/features/performance/utils/format"
import type { SettlementDetail } from "@/features/settlement/types"
import {
  cashReceiptRecipient,
  isCashReceipt,
  withSubject,
} from "@/features/settlement/utils/detail"
import { formatMonthDay, formatWon } from "@/features/settlement/utils/format"

/** 홈택스 · 카드사 입력칸은 숫자만 받는다 — 등록번호 · 금액은 숫자만 복사한다 */
const digitsOnly = (value: string) => value.replace(/\D/g, "")

const dash = <span className="text-sz-n-500">—</span>

/**
 * 「현금영수증 발급 정보」(시안 10 rev.6 D6 ~ D6c) — 간이과세자(세금계산서 발급 불가) 갈래. 공급받는자 =
 * 공구를 진행한 브랜드(사업자등록번호 · 상호) · 용도 = 지출증빙용 · 금액은 부가세 구분 없이 리워드 전액 한 줄.
 * ⧉는 사업자등록번호 · 금액에만 있고 그 값 하나만 복사한다(시안 `.cvw`).
 *
 * 서버에 현금영수증 블록이 아직 없다 — 블록이 없으면(배포본) 등록번호는 「—」, 금액은 실지급액, 결론은 「준비 중」.
 */
export default function CashReceiptInfoCard(props: {
  detail: SettlementDetail
}) {
  const { detail } = props
  const status = detail.settlement.status
  // 확정 전(확인 기간 · 조정 협의)에는 금액이 바뀔 수 있어 발급 정보를 보이지 않는다(세금계산서 카드와 같다)
  if (
    !isCashReceipt(detail) ||
    status === "REVIEWING" ||
    status === "ADJUSTING"
  )
    return null

  const receipt = detail.cashReceipt ?? null
  const brand = cashReceiptRecipient(detail)
  const amount = receipt?.amount ?? detail.breakdown.creatorPayoutAmount
  const registrationNumber = receipt?.recipientRegistrationNumber ?? null
  const editable =
    !!receipt &&
    (receipt.status === "REQUIRED" || receipt.status === "REJECTED")
  const { paidAt, payoutDueDate } = detail.timeline

  const conclusion = (() => {
    if (!receipt) {
      return <>현금영수증 확인 기능을 준비 중이에요</>
    }
    switch (receipt.status) {
      case "REQUIRED":
        return (
          <>
            <Em>{brand}</Em> 사업자등록번호로 <Em>{formatWon(amount)}</Em>{" "}
            지출증빙용 현금영수증을 발급해 주세요
          </>
        )
      case "SUBMITTED":
        return (
          <>
            <Em>{brand}</Em>
            {subjectJosa(brand)} 현금영수증을 확인하고 있어요
          </>
        )
      case "REJECTED":
        return (
          <>
            <Em>{brand}</Em> 사업자등록번호로 <Em>{formatWon(amount)}</Em> 다시
            발급해 주세요
          </>
        )
      case "CONFIRMED": {
        const date = paidAt ?? payoutDueDate
        const who =
          receipt.confirmedBy === "AUTO" ? (
            <>확인 기한이 지나 현금영수증이 자동 확인돼</>
          ) : (
            <>
              <Em>{brand}</Em>
              {subjectJosa(brand)} 현금영수증을 확인해
            </>
          )
        if (!date) return <>{who}요</>
        return (
          <>
            {who} <Em>{formatMonthDay(date)}</Em>에{" "}
            {paidAt ? "지급됐어요" : "지급돼요"}
          </>
        )
      }
    }
  })()

  return (
    <K3Card
      title="현금영수증 발급 정보"
      aside="지출증빙용"
      conclusion={conclusion}
    >
      <SubHead className="mt-0">발급 대상</SubHead>
      <InfGrid>
        <InfRow label="사업자등록번호">
          {registrationNumber ? (
            <CopyValue
              label="사업자등록번호"
              copyText={digitsOnly(registrationNumber)}
            >
              {registrationNumber}
            </CopyValue>
          ) : (
            dash
          )}
        </InfRow>
        <InfRow label="상호">{brand}</InfRow>
      </InfGrid>

      <SubHead className="mt-3.5">발급 내용</SubHead>
      <InfGrid>
        <InfRow label="용도">지출증빙용</InfRow>
        <InfRow label="금액">
          <CopyValue label="금액" copyText={digitsOnly(String(amount))}>
            {formatWon(amount)}
          </CopyValue>
        </InfRow>
        <InfRow label="부가세">
          구분 없음 · 간이과세(세금계산서 발급 불가)
        </InfRow>
        <InfRow label="발급일">발급하는 날(오늘)</InfRow>
      </InfGrid>

      <K3Note>
        소득공제용이 아니라 <b className="font-semibold">지출증빙용</b>으로,{" "}
        {brand} <b className="font-semibold">사업자등록번호</b>로 발급해 주세요
        {editable && " · 발급한 뒤 파일을 오른쪽에 올려 주세요"} ·{" "}
        {withSubject(brand)} 확인하면 지급돼요
      </K3Note>
    </K3Card>
  )
}
