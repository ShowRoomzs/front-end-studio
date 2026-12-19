import { Link } from "react-router-dom"
import { issuesCashReceipt, type TaxType } from "@/common/constants/taxType"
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
 * 세금 줄만 사업자 구분(+ 12.10 과세유형)으로 갈린다. 확인 기간 · 지급 영업일(기-10 「자동 확정일 + N영업일」)은 공용 정책값 API(BE 58 6-1).
 * 12.10 — 원천징수의무자는 브랜드(SHOWROOMZ는 위임받아 계산 · 입금) · 「SHOWROOMZ가 신고 · 납부」는 쓰지 않는다(신고 주체 자문 대기).
 */
export default function SettlementGuideCard(props: {
  businessType: CreatorBusinessType
  /** 사업자 과세유형 — 간이(발급 불가)면 현금영수증 줄. 서버에 없어 DEV 목업에서만 넘어온다 */
  taxType?: TaxType | null
}) {
  const policy = usePolicyValues()
  return (
    <InfoCard title="정산은 이렇게 진행됩니다">
      <KvList>
        <KvRow
          label="확정 시점"
          sub="확인 기간에 금액이 맞지 않으면 정산 조정을 요청할 수 있습니다."
        >
          주문 종결 후 {policy.settlementReviewBusinessDays}영업일 확인 → 자동
          확정
        </KvRow>
        <KvRow
          label="지급"
          sub={
            <>
              리워드는 <b>브랜드가 지급</b>하고 SHOWROOMZ가 위임받아 대신
              입금합니다.
            </>
          }
        >
          자동 확정일 + {policy.settlementPayoutBusinessDays}영업일
        </KvRow>
        {props.businessType === "INDIVIDUAL" ? (
          <KvRow
            label="세금"
            sub="브랜드의 위임으로 원천징수한 뒤 입금하며, 원천징수영수증은 정산 관리에서 받습니다."
          >
            비사업자 · <b>3.3% 원천징수(사업소득)</b>
          </KvRow>
        ) : issuesCashReceipt(props.taxType) ? (
          <KvRow
            label="세금"
            sub="브랜드가 확인하면 지급됩니다 — 제출 후 2영업일 안에 확인이 없으면 자동으로 확인됩니다."
          >
            사업자 · <b>지출증빙용 현금영수증 발급</b>
          </KvRow>
        ) : (
          <KvRow
            label="세금"
            sub="발행이 확인되면 지급됩니다 — 발행 전에는 지급이 시작되지 않습니다."
          >
            사업자 · <b>세금계산서 발행</b> · <b>부가세 포함</b>
          </KvRow>
        )}
        <KvRow
          label="고정 지급비"
          sub={
            <>
              계약서 기준이며 <b>정산에 포함되지 않습니다</b>.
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
        에서 확인합니다. 이 화면은 <b>지급받을 정보</b>만 관리합니다.
      </NoteBox>
    </InfoCard>
  )
}
