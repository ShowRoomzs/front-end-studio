import { K3Group, K3Row } from "@/common/components/DetailLayout/DetailLayout"
import { usePolicyValues } from "@/common/hooks/usePolicyValues"
import { parseServerDateTime } from "@/common/utils/formatDate"
import { FIXED_FEE_TRIGGER_DEFINITION } from "@/features/contracts/constants/labels"
import type {
  CreatorContractDetailResponse,
  EvidenceType,
} from "@/features/contracts/types"
import {
  formatKRW,
  formatPercent,
  monthDayWeek,
  monthDayWeekTime,
} from "@/features/contracts/utils/format"

/** 세금 행(시안 06 rev.8) — 값 · ⓘ 문구. 증빙은 「파일을 올려 주세요」(승인번호 입력 폐기 · 12.09) */
const TAX_ROW: Record<EvidenceType, { value: string; tip: string }> = {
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
    tip: "정산이 확정되면 브랜드 사업자등록번호로 지출증빙용 현금영수증을 발급하고 파일을 올려 주세요 · 브랜드 확인 후 지급",
  },
}

/**
 * 계약 조건 — K3 정의 목록(시안 06 rev.7 `.ck-g` · `.ck-r`). 금액 · 콘텐츠 의무 · 공구 세 묶음, 「항목 — 값」 한 줄.
 * 설명은 값 아래 회색 한 줄이나 ⓘ로만 붙인다. 진행 중 계약은 카드로, 종결 계약은 접힌 「계약 조건」 안에서 같은 행을 쓴다.
 */
export default function ContractConditions(props: {
  detail: CreatorContractDetailResponse
}) {
  const { detail } = props
  const { content, fixedFee, settlement, items, period } = detail
  const policy = usePolicyValues()

  // 판매 리워드 — 「세럼 15% · 크림 12%」. 상품명이 길면 그대로 둔다(행이 줄바꿈된다)
  const rates = items
    .filter(item => item.myRewardRate !== null)
    .map(item =>
      items.length > 1
        ? `${item.productName ?? "상품"} ${formatPercent(item.myRewardRate)}`
        : formatPercent(item.myRewardRate)
    )
    .join(" · ")

  const triggerDefinition =
    (fixedFee.trigger && FIXED_FEE_TRIGGER_DEFINITION[fixedFee.trigger]) ??
    fixedFee.triggerDescription ??
    null
  // 세금 행 3갈래(rev.8) — 서버 `evidenceType`이 오기 전엔 원천징수 / 세금계산서 둘만 갈린다
  const evidence: EvidenceType | null =
    settlement.evidenceType ??
    (settlement.withholdingType === "TAX_INVOICE"
      ? "TAX_INVOICE"
      : settlement.withholdingType === "WITHHOLDING_3_3"
        ? "WITHHOLDING"
        : null)

  const formats = [
    content.feedCount ? `피드 ${content.feedCount}` : null,
    content.reelsCount ? `릴스 ${content.reelsCount}` : null,
    content.storyCount ? `스토리 ${content.storyCount}` : null,
  ]
    .filter(Boolean)
    .join(" · ")

  const secondaryUse =
    content.secondaryUseAllowed === null
      ? "—"
      : content.secondaryUseAllowed
        ? content.secondaryUsePeriodType === "FIXED"
          ? `허용 · ${content.secondaryUseMonths ?? "—"}개월`
          : content.secondaryUsePeriodType === "UNLIMITED"
            ? "허용 · 무기한"
            : "허용"
        : "불허"

  return (
    <>
      <K3Group title="금액">
        <K3Row
          label="고정 지급비"
          sub={
            (fixedFee.amount ?? 0) > 0
              ? `브랜드가 ${fixedFee.triggerLabel ?? "계약서 기재 시점"}에 직접 지급 · SHOWROOMZ는 지급을 보증하지 않아요`
              : undefined
          }
          tip={triggerDefinition ?? undefined}
        >
          {(fixedFee.amount ?? 0) > 0 ? formatKRW(fixedFee.amount) : "없음"}
        </K3Row>
        <K3Row
          label="판매 리워드"
          tip="확정 거래액(취소 · 반품 제외) × 상품별 리워드율"
        >
          {rates || "—"}
        </K3Row>
        {evidence && (
          <K3Row label="세금" tip={TAX_ROW[evidence].tip}>
            {TAX_ROW[evidence].value}
          </K3Row>
        )}
        <K3Row
          label="정산"
          tip={`주문 종결 → ${policy.settlementReviewBusinessDays}영업일 확인 → 자동 확정 → ${policy.settlementPayoutBusinessDays}영업일 후`}
        >
          확정 후 {policy.settlementPayoutBusinessDays}영업일 지급
        </K3Row>
      </K3Group>

      <K3Group title="콘텐츠 의무">
        <K3Row
          label="게시물"
          tip={
            content.storyCount
              ? `스토리 ${content.storyCount}회는 공구 기간 중 나눠서 게시`
              : undefined
          }
        >
          {formats || "—"}
        </K3Row>
        <K3Row label="게시 기한">
          {content.dueDate ? `${monthDayWeek(content.dueDate)}까지` : "—"}
        </K3Row>
        <K3Row
          label="사전 검수"
          sub={
            content.preReview
              ? "초안을 스레드로 보내 승인받아야 해요 · 승인 없이 올리면 이행으로 보지 않아요"
              : undefined
          }
        >
          {content.preReview === null
            ? "—"
            : content.preReview
              ? "있음"
              : "없음"}
        </K3Row>
        <K3Row label="2차 활용" tip={content.note ?? undefined}>
          {secondaryUse}
        </K3Row>
      </K3Group>

      <K3Group title="공구">
        <K3Row
          label="기간"
          tip={
            period.startAt && period.endAt
              ? `${monthDayWeekTime(period.startAt)} 오픈 · ${monthDayWeekTime(period.endAt)} 종료`
              : undefined
          }
        >
          {period.startAt && period.endAt
            ? `${parseServerDateTime(period.startAt).format("MM.DD")} – ${parseServerDateTime(period.endAt).format("MM.DD")}${period.days ? ` (${period.days}일)` : ""}`
            : "—"}
        </K3Row>
        {items.map(item => (
          <K3Row
            key={item.contractItemId}
            label={item.productName ?? "상품"}
            tip={[
              item.regularPrice !== null
                ? `정가 ${formatKRW(item.regularPrice)}`
                : null,
              item.expectedUnitReward !== null
                ? `개당 리워드 ${formatKRW(item.expectedUnitReward)}`
                : null,
              ...(item.options ?? [])
                .filter(option => option.variantName)
                .map(
                  option =>
                    `${option.variantName} ${formatKRW(option.salePrice)} · ${option.brandSupplyQuantity ?? "—"}개`
                ),
            ]
              .filter(Boolean)
              .join(" · ")}
          >
            {[
              item.groupBuyPrice !== null
                ? formatKRW(item.groupBuyPrice)
                : null,
              item.myRewardRate !== null
                ? `리워드 ${formatPercent(item.myRewardRate)}`
                : null,
              item.brandSupplyQuantity !== null
                ? `${item.brandSupplyQuantity.toLocaleString("ko-KR")}개`
                : null,
            ]
              .filter(Boolean)
              .join(" · ") || "—"}
          </K3Row>
        ))}
      </K3Group>
    </>
  )
}
