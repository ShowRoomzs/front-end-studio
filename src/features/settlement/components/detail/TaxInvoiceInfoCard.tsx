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
import type { SettlementDetail } from "@/features/settlement/types"
import { isVatInclusive } from "@/features/settlement/utils/detail"
import { formatMonthDay, formatWon } from "@/features/settlement/utils/format"

/** 품목 — 시안 rev.5 ④ 「공동구매 리워드 (공동구매명)」(계약서 제6조 · 제4조①) */
const itemName = (groupBuyTitle: string) => `공동구매 리워드 (${groupBuyTitle})`

/** 홈택스 입력칸은 숫자만 받는다 — 등록번호 · 공급가액은 숫자만 복사한다 */
const digitsOnly = (value: string) => value.replace(/\D/g, "")

const dash = <span className="text-sz-n-500">—</span>

/**
 * 「세금계산서 발행 정보」(시안 D5 ~ D5c · rev.5 ④) — 홈택스 양식 순서대로 공급받는자 · 거래 내역 두 묶음.
 * ⧉는 등록번호 · 이메일 · 품목 · 공급가액에만 있고 그 값 하나만 복사한다(통째 복사 버튼은 삭제).
 * 작성일자는 발행 당일이라 값이 아니라 안내 문구다. 업태는 서버 응답에 없어 「—」로 둔다.
 */
export default function TaxInvoiceInfoCard(props: {
  detail: SettlementDetail
}) {
  const { detail } = props
  const invoice = detail.taxInvoice
  if (!invoice) return null
  const supplier = invoice.supplier
  const recipient = supplier.name ?? detail.settlement.brandName
  const status = invoice.cardStatus
  const editable = status === "PENDING_INPUT" || status === "REJECTED"
  const { paidAt, payoutDueDate } = detail.timeline
  const item = itemName(detail.settlement.groupBuyTitle)

  const conclusion = (() => {
    switch (status) {
      case "PENDING_INPUT":
        return (
          <>
            <Em>{recipient}</Em> 앞으로{" "}
            <Em>{formatWon(invoice.totalAmount)}</Em>
            (부가세 포함) 세금계산서를 발행해 주세요
          </>
        )
      case "SUBMITTED":
        return (
          <>
            <Em>{recipient}</Em> 앞으로 발행한 세금계산서를 확인하고 있어요
          </>
        )
      case "REJECTED":
        return (
          <>
            <Em>{recipient}</Em> 앞으로{" "}
            <Em>공급가액 {formatWon(invoice.supplyAmount)}</Em>으로 다시 발행해
            주세요
          </>
        )
      case "VERIFIED": {
        const date = paidAt ?? payoutDueDate
        if (!date) {
          return (
            <>
              <Em>{recipient}</Em> 앞 세금계산서가 확인됐어요
            </>
          )
        }
        return (
          <>
            <Em>{recipient}</Em> 앞 세금계산서가 확인돼{" "}
            <Em>{formatMonthDay(date)}</Em>에{" "}
            {paidAt ? "지급됐어요" : "지급돼요"}
          </>
        )
      }
    }
  })()

  return (
    <K3Card
      title="세금계산서 발행 정보"
      aside="홈택스 입력 순서"
      conclusion={conclusion}
    >
      <SubHead className="mt-0">공급받는자</SubHead>
      <InfGrid>
        <InfRow label="등록번호">
          {supplier.registrationNumber ? (
            <CopyValue
              label="등록번호"
              copyText={digitsOnly(supplier.registrationNumber)}
            >
              {supplier.registrationNumber}
            </CopyValue>
          ) : (
            dash
          )}
        </InfRow>
        <InfRow label="상호">{supplier.name ?? dash}</InfRow>
        <InfRow label="대표자">{supplier.representative ?? dash}</InfRow>
        <InfRow label="사업장 주소">{supplier.address ?? dash}</InfRow>
        {/* 업태 — 응답에 없다(서버 요청 대상) */}
        <InfRow label="업태">{dash}</InfRow>
        <InfRow label="이메일">
          {supplier.taxEmail?.trim() ? (
            <CopyValue label="이메일" copyText={supplier.taxEmail.trim()}>
              {supplier.taxEmail.trim()}
            </CopyValue>
          ) : (
            dash
          )}
        </InfRow>
      </InfGrid>

      <SubHead className="mt-3.5">거래 내역</SubHead>
      <InfGrid>
        <InfRow label="작성일자">발행하는 날(오늘)</InfRow>
        <InfRow label="품목">
          <CopyValue label="품목" copyText={item}>
            {item}
          </CopyValue>
        </InfRow>
        <InfRow label="공급가액">
          <CopyValue
            label="공급가액"
            copyText={digitsOnly(String(invoice.supplyAmount))}
          >
            {formatWon(invoice.supplyAmount)}
          </CopyValue>
        </InfRow>
        <InfRow label="세액">{formatWon(invoice.vatAmount)}</InfRow>
        <InfRow label="합계">
          {formatWon(invoice.totalAmount)}
          {isVatInclusive(detail) && " · 리워드"}
        </InfRow>
      </InfGrid>

      <K3Note>
        등록번호를 넣으면 상호 · 대표자는 홈택스가 채워줘요 · 사업장 주소 ·
        업태는 선택 항목이라 비워도 발행돼요 · 세액은 공급가액의 10%로 자동
        계산돼요 · 공급자(내 정보)는 로그인 계정 기준이라 따로 넣지 않아요
        {editable && " · 발행한 뒤 파일을 오른쪽에 올려 주세요"}
      </K3Note>
    </K3Card>
  )
}
