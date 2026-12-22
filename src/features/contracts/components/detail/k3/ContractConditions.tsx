import { K3Group, K3Row } from "@/common/components/DetailLayout/DetailLayout"
import { usePolicyValues } from "@/common/hooks/usePolicyValues"
import { parseServerDateTime } from "@/common/utils/formatDate"
import {
  FIXED_FEE_TRIGGER_DEFINITION,
  fixedFeeTriggerLabel,
} from "@/features/contracts/constants/labels"
import { useCurrentEvidenceType } from "@/features/contracts/hooks/useCurrentEvidenceType"
import type { CreatorContractDetailResponse } from "@/features/contracts/types"
import {
  postRetentionDaysOf,
  sampleOf,
} from "@/features/contracts/utils/devFill"
import { EVIDENCE_ROW, evidenceOf } from "@/features/contracts/utils/evidence"
import {
  formatKRW,
  formatPercent,
  monthDayWeek,
  monthDayWeekTime,
} from "@/features/contracts/utils/format"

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
  const currentEvidence = useCurrentEvidenceType()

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
  const evidence = evidenceOf(settlement, currentEvidence)
  const triggerLabel = fixedFeeTriggerLabel(fixedFee)
  // 게시 유지 · 샘플(시안 06 rev.10 · 요청서 AC) — 서버에 칸이 생기기 전에는 개발 서버만 목업, 배포본은 줄을 숨긴다
  const retentionDays = postRetentionDaysOf(content)
  const sample = sampleOf(content)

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
              ? `브랜드가 ${triggerLabel ?? "계약서 기재 시점에"} 직접 지급 · SHOWROOMZ는 지급을 보증하지 않아요`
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
          <K3Row label="세금" tip={EVIDENCE_ROW[evidence].tip}>
            {EVIDENCE_ROW[evidence].value}
          </K3Row>
        )}
        <K3Row
          label="정산"
          tip={`주문 종결 → ${policy.settlementReviewBusinessDays}영업일 확인 → 자동 확정 → ${policy.settlementPayoutBusinessDays}영업일 후 지급`}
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
        {retentionDays !== null && (
          <K3Row
            label="게시 유지"
            sub="이 기간에는 게시물을 지우거나 비공개로 바꿀 수 없어요 · 스토리는 해당하지 않아요"
          >
            공구 종료 후 {retentionDays}일
          </K3Row>
        )}
        <K3Row
          label="사전 검수"
          sub={
            content.preReview
              ? "초안을 대화방으로 보내 승인받아야 해요 · 승인 없이 올리면 이행으로 보지 않아요"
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
        {sample && (
          <K3Row
            label="샘플"
            sub={
              sample.provided
                ? [
                    sample.composition,
                    "계약이 성립한 날부터 3영업일 안에 브랜드가 보내요",
                  ]
                    .filter(Boolean)
                    .join(" · ")
                : undefined
            }
          >
            {sample.provided ? "제공" : "제공 안 함"}
          </K3Row>
        )}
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
