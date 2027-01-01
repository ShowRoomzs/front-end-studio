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
import { cashReceiptDueOf } from "@/features/settlement/utils/cashReceiptDue"
import {
  evidenceRecipientName,
  isCashReceipt,
  isReceiptAfterPayout,
} from "@/features/settlement/utils/detail"
import {
  formatFullDate,
  formatMonthDay,
  formatWon,
} from "@/features/settlement/utils/format"

/** 홈택스 · 카드사 입력칸은 숫자만 받는다 — 등록번호 · 금액은 숫자만 복사한다 */
const digitsOnly = (value: string) => value.replace(/\D/g, "")

const dash = <span className="text-sz-n-500">—</span>

/**
 * 「현금영수증 발급 정보」(시안 10 rev.6 D6 ~ D6c · rev.11 D6d 제출 기한) — 간이과세자(세금계산서 발급 불가) 갈래. 공급받는자 =
 * 공구를 진행한 브랜드(사업자등록번호 · 상호) · 용도 = 지출증빙용 · 금액은 부가세 구분 없이 리워드 전액 한 줄.
 * ⧉는 사업자등록번호 · 금액에만 있고 그 값 하나만 복사한다(시안 `.cvw`).
 *
 * 서버 `cashReceipt` 블록은 문서가 있을 때만 온다 — 문서는 내 몫 지급 완료 때 생긴다(12-23 서버 · 지급 전 · 0원 리워드는
 * null → 카드 없음). 옛 규칙(확정 때 생성) 문서만 지급 전에도 오고, 그때는 입금 뒤에 올리라고만 쓴다.
 */
export default function CashReceiptInfoCard(props: {
  detail: SettlementDetail
}) {
  const { detail } = props
  const receipt = detail.cashReceipt
  if (!isCashReceipt(detail) || !receipt) return null

  const brand = evidenceRecipientName(detail)
  const amount = receipt.amount
  const registrationNumber = receipt.recipient.registrationNumber
  const { paidAt } = detail.timeline
  // 12.11 순서(D6 ~ D6c) — 이미 받은 리워드에 대해 발급한다 · 확인은 지급과 무관
  const afterPayout = isReceiptAfterPayout(detail)
  const editable =
    afterPayout &&
    (receipt.cardStatus === "PENDING_INPUT" ||
      receipt.cardStatus === "REJECTED")
  // 12.22 S-4 — 지급 뒤 올리기 전에만 「제출 기한」 줄(D6 · D6d)
  const due = cashReceiptDueOf(detail)
  /** 다시 발급(D6b) · 기한 지남(D6d)은 발급하는 날, 그 밖은 입금된 날이 발급일(AK-38) */
  const redoing = receipt.cardStatus === "REJECTED" || !!due?.overdue

  const conclusion = (() => {
    switch (receipt.cardStatus) {
      case "PENDING_INPUT":
        return afterPayout ? (
          <>
            <Em>{formatMonthDay(paidAt)}</Em>에 받은{" "}
            <Em>{formatWon(amount)}</Em>을 <Em>{brand}</Em> 사업자등록번호로
            발급해 주세요
          </>
        ) : (
          <>
            리워드가 입금되면 <Em>{brand}</Em> 사업자등록번호로{" "}
            <Em>{formatWon(amount)}</Em> 지출증빙용 현금영수증을 발급해 주세요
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
      case "VERIFIED":
        return receipt.confirmedBy === "AUTO" ? (
          <>확인 기한이 지나 현금영수증이 자동 확인됐어요</>
        ) : (
          <>
            <Em>{brand}</Em>
            {subjectJosa(brand)}{" "}
            {receipt.confirmedAt && (
              <>
                <Em>{formatMonthDay(receipt.confirmedAt)}</Em>에{" "}
              </>
            )}
            현금영수증을 확인했어요
          </>
        )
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
        <InfRow label="용도">{receipt.purpose}</InfRow>
        <InfRow label="금액">
          <CopyValue label="금액" copyText={digitsOnly(String(amount))}>
            {formatWon(amount)}
          </CopyValue>
        </InfRow>
        <InfRow label="부가세">
          구분 없음 · 간이과세(세금계산서 발급 불가)
        </InfRow>
        <InfRow label="발급일">
          {redoing
            ? "발급하는 날(오늘)"
            : paidAt
              ? `입금된 날(${formatFullDate(paidAt)})`
              : "입금된 날"}
        </InfRow>
        {due && (
          <InfRow label="제출 기한">
            {due.overdue
              ? `${formatFullDate(due.dueDate)} · 지났어요`
              : `${formatFullDate(due.dueDate)}까지 파일 올리기`}
          </InfRow>
        )}
      </InfGrid>

      <K3Note>
        소득공제용이 아니라 <b className="font-semibold">지출증빙용</b>으로,{" "}
        {brand} <b className="font-semibold">사업자등록번호</b>로 발급해 주세요
        {editable && " · 발급한 뒤 파일을 오른쪽에 올려 주세요"}
      </K3Note>
    </K3Card>
  )
}
