import { K3Group, K3Row } from "@/common/components/DetailLayout/DetailLayout"
import { usePolicyValues } from "@/common/hooks/usePolicyValues"
import {
  formatDateTimeShort,
  parseServerDateTime,
} from "@/common/utils/formatDate"
import { isRateReward, rewardText, unitRewardText } from "@/common/utils/reward"
import {
  fixedFeeTriggerLabel,
  settlementFlowText,
} from "@/features/contracts/constants/labels"
import {
  useCurrentEvidenceType,
  useCurrentTaxType,
} from "@/features/contracts/hooks/useCurrentEvidenceType"
import type {
  CreatorContractDetailResponse,
  CreatorContractItem,
} from "@/features/contracts/types"
import {
  postRetentionDaysOf,
  sampleOf,
} from "@/features/contracts/utils/devFill"
import {
  EVIDENCE_ROW,
  evidenceOf,
  evidenceValue,
} from "@/features/contracts/utils/evidence"
import {
  formatKRW,
  monthDayWeekTime,
  postDueText,
} from "@/features/contracts/utils/format"
import { shortProductNames } from "@/features/groupBuy/utils/view"

const rewardOf = (item: CreatorContractItem) => ({
  myRewardRate: item.myRewardRate,
  unitReward: item.expectedUnitReward,
  options: item.options,
})

/** 상품 줄 ⓘ — 정가 · 1개당 리워드. 옵션이 여럿이면 옵션마다 「단품 4,200원 · 200개」 */
function itemTip(item: CreatorContractItem): string {
  const regular =
    item.regularPrice !== null ? `정가 ${formatKRW(item.regularPrice)}` : null
  const options = item.options ?? []
  if (options.length > 1) {
    const lines = options.map(option =>
      [
        `${option.variantName ?? "기본 옵션"}${option.unitReward != null ? ` ${formatKRW(option.unitReward)}` : ""}`,
        option.brandSupplyQuantity !== null
          ? `${option.brandSupplyQuantity.toLocaleString("ko-KR")}개`
          : null,
      ]
        .filter(Boolean)
        .join(" · ")
    )
    return [regular, `1개당 리워드 · 물량: ${lines.join(" / ")}`]
      .filter(Boolean)
      .join(" · ")
  }
  const unit = unitRewardText(rewardOf(item))
  return [regular, unit && `1개당 리워드 ${unit}`].filter(Boolean).join(" · ")
}

/**
 * 계약 조건 — K3 정의 목록(시안 06 rev.30 `.ck-g` · `.ck-r`). 금액 · 콘텐츠 의무 · 공구 세 묶음, 「항목 — 값」 한 줄.
 * 설명은 값 아래 회색 한 줄이나 ⓘ로만 붙인다. 종료된 계약(`closed`)도 같은 행을 펼쳐 보여 주되 게시 유지 줄은 없다.
 */
export default function ContractConditions(props: {
  detail: CreatorContractDetailResponse
  closed?: boolean
}) {
  const { detail, closed = false } = props
  const { content, fixedFee, settlement, items, period } = detail
  const policy = usePolicyValues()
  const currentEvidence = useCurrentEvidenceType()
  const taxType = useCurrentTaxType()

  // 판매 리워드 — 「세럼 4,200원 ~ 8,700원 · 크림 2,640원」. 리워드율로 서명한 계약은 서명한 그대로 「세럼 15%」
  const names = shortProductNames(items.map(item => item.productName ?? "상품"))
  const rewards = items
    .map((item, index) => {
      const text = rewardText(rewardOf(item))
      return text && `${names[index]} ${text}`
    })
    .filter(Boolean)
    .join(" · ")
  const byRate = items.some(item => isRateReward(rewardOf(item)))

  const evidence = evidenceOf(settlement, currentEvidence)
  const triggerLabel = fixedFeeTriggerLabel(fixedFee)
  // 게시 유지 · 샘플(시안 06 rev.10 · 요청서 AC) — 서버 값 · 배포 전 옛 계약(null)은 줄을 숨긴다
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
          label="원고료(고정 지급)"
          sub={
            (fixedFee.amount ?? 0) > 0
              ? closed
                ? "계약이 종료돼 지급되지 않아요"
                : `${[
                    triggerLabel ?? "계약서 기재 시점에",
                    fixedFee.paymentBusinessDays
                      ? `${fixedFee.paymentBusinessDays}영업일 내에`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(
                      " "
                    )} 브랜드가 직접 지급 · SHOWROOMZ는 지급을 보증하지 않아요`
              : undefined
          }
        >
          {(fixedFee.amount ?? 0) > 0 ? formatKRW(fixedFee.amount) : "없음"}
        </K3Row>
        <K3Row
          label="판매 리워드"
          tip={
            byRate
              ? "확정 거래액(취소 · 반품 제외) × 상품별 리워드율 · 부가세 포함"
              : "1개당 리워드 × 확정 수량(취소 · 반품 제외) · 부가세 포함"
          }
        >
          {rewards || "—"}
        </K3Row>
        {evidence && (
          <K3Row label="리워드 세금" tip={EVIDENCE_ROW[evidence].tip}>
            {evidenceValue(evidence, taxType)}
          </K3Row>
        )}
        <K3Row label="정산" tip={settlementFlowText(policy)}>
          확정 후 {policy.settlementPayoutBusinessDays}영업일 내 지급
        </K3Row>
      </K3Group>

      <K3Group title="콘텐츠 의무">
        <K3Row label="게시물">{formats || "—"}</K3Row>
        <K3Row label="게시 완료">{postDueText(content.dueDate, period)}</K3Row>
        {!closed && retentionDays !== null && (
          <K3Row
            label="게시 유지"
            tip="이 기간에는 게시물을 지우거나 비공개로 바꿀 수 없어요 · 스토리는 해당하지 않아요"
          >
            공구 종료 후 {retentionDays}일
          </K3Row>
        )}
        <K3Row
          label="사전 검수"
          sub={
            content.preReview
              ? "초안을 스레드로 보내 승인받아 주세요"
              : undefined
          }
          tip={
            content.preReview
              ? "브랜드가 초안을 받은 날부터 3영업일 내에 답하지 않으면 승인된 것으로 봐요"
              : undefined
          }
        >
          {content.preReview === null
            ? "—"
            : content.preReview
              ? "있음"
              : "없음"}
        </K3Row>
        <K3Row label="2차 활용">{secondaryUse}</K3Row>
        {sample && (
          <K3Row
            label="샘플"
            sub={
              sample.provided
                ? [
                    sample.composition,
                    sample.fee === null
                      ? null
                      : sample.fee > 0
                        ? `${formatKRW(sample.fee)}(배송비 포함)`
                        : "무료",
                    sample.fee
                      ? "브랜드에 입금한 날부터 3영업일 내에 브랜드가 보내요"
                      : "계약이 성립한 날부터 3영업일 내에 브랜드가 보내요",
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
              ? closed
                ? `${formatDateTimeShort(period.startAt)} 오픈 예정이었음 · ${formatDateTimeShort(period.endAt)} 종료 예정이었음`
                : `${monthDayWeekTime(period.startAt)} 오픈 · ${monthDayWeekTime(period.endAt)} 종료`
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
            tip={itemTip(item) || undefined}
          >
            {[
              item.groupBuyPrice !== null
                ? formatKRW(item.groupBuyPrice)
                : null,
              rewardText(rewardOf(item)) &&
                `리워드 ${rewardText(rewardOf(item))}`,
              item.brandSupplyQuantity !== null
                ? `${item.brandSupplyQuantity.toLocaleString("ko-KR")}개`
                : null,
            ]
              .filter(Boolean)
              .join(" · ") || "—"}
          </K3Row>
        ))}
        {/* 비고도 계약서에 들어가는 합의다 — 서명 전에 꼭 보이도록 ⓘ가 아니라 줄로 둔다(rev.28) */}
        {content.note?.trim() && (
          <K3Row label="비고">
            <span className="whitespace-pre-line">{content.note.trim()}</span>
          </K3Row>
        )}
      </K3Group>
    </>
  )
}
