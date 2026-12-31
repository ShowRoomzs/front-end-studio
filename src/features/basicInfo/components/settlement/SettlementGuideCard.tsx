import { Link } from "react-router-dom"
import { usePolicyValues } from "@/common/hooks/usePolicyValues"
import {
  InfoCard,
  KvList,
  KvRow,
  NoteBox,
} from "@/features/basicInfo/components/parts"
import type { CreatorBusinessType } from "@/features/basicInfo/types"

/**
 * 오른쪽 「정산은 이렇게 진행됩니다」 — 절차 설명만, 금액은 없다(정산 관리가 단일 소스 · 50 설계서 5-1).
 * 세금 줄만 사업자 구분(+ 12.10 과세유형)으로 갈린다. 확인 기간 · 지급 영업일(기-10 「자동 확정 후 N영업일 내」 · 12.31 AK-127)은 공용 정책값 API(BE 58 6-1).
 * 12.10 — 원천징수의무자는 브랜드(SHOWROOMZ는 위임받아 계산 · 입금) · 신고 · 납부는 브랜드가 한다(12.28 · AK-40).
 */
export default function SettlementGuideCard(props: {
  businessType: CreatorBusinessType
  /** 사업자 증빙이 현금영수증인가 — 서버 `taxType.evidenceType = CASH_RECEIPT`(간이 · 발급 불가) */
  cashReceipt: boolean
}) {
  const policy = usePolicyValues()
  return (
    <InfoCard title="정산은 이렇게 진행돼요">
      <KvList>
        <KvRow
          label="확정 시점"
          sub="확인 기간에 금액이 맞지 않으면 정산 조정을 요청할 수 있어요."
        >
          모든 주문 구매확정 또는 취소 · 환불 → 금액 확인{" "}
          {policy.settlementReviewBusinessDays}영업일 → 자동 확정
        </KvRow>
        <KvRow
          label="지급"
          sub={
            <>
              리워드는 <b>브랜드가 지급</b>하고 SHOWROOMZ가 위임받아 대신
              입금해요.
            </>
          }
        >
          자동 확정 후 {policy.settlementPayoutBusinessDays}영업일 내
        </KvRow>
        {props.businessType === "INDIVIDUAL" ? (
          <KvRow
            label="세금"
            sub="원천징수한 뒤 입금하고 신고는 브랜드가 해요. 원천징수영수증은 정산 관리에서 받아요."
          >
            비사업자 · <b>2.2% 원천징수(사업소득)</b>
          </KvRow>
        ) : props.cashReceipt ? (
          <KvRow
            label="세금"
            sub={
              <>
                리워드가 <b>입금된 날</b> 발급하고, 파일은 <b>5일 안에</b> 올려
                주세요 — 브랜드가 2영업일 내에 확인하고, 지나면 자동으로
                확인돼요.
              </>
            }
          >
            사업자 · <b>지출증빙용 현금영수증 발급</b>
          </KvRow>
        ) : (
          <KvRow
            label="세금"
            sub="발행이 확인되면 지급돼요 — 발행 전에는 지급이 시작되지 않아요."
          >
            사업자 · <b>세금계산서 발행</b> · <b>부가세 포함</b>
          </KvRow>
        )}
        <KvRow
          label="원고료(고정 지급)"
          sub={
            <>
              계약서 기준이고 <b>정산에 포함되지 않아요</b>.
            </>
          }
        >
          브랜드가 직접 지급
        </KvRow>
      </KvList>
      <NoteBox>
        확정 금액 · 지급일 · 명세는{" "}
        <Link
          to="/settlement"
          className="font-semibold text-sz-accent-600 hover:underline"
        >
          정산 관리
        </Link>
        에서 확인해요. 이 화면은 <b>지급받을 정보</b>만 관리해요.
      </NoteBox>
    </InfoCard>
  )
}
