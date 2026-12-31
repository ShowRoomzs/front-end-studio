import { formatKRW, formatPercent } from "@/features/contracts/utils/format"

/*
  판매 리워드 표시(12.31 · AK-114 · AK-115) — 리워드는 옵션마다 「1개당 N원」으로 정한다.
  이미 리워드율(%)로 서명한 계약과 그 공구 · 정산 · 성과는 서명한 그대로 %를 보여 준다: 서버가 율을 주면 %,
  율이 null이면 옵션별 `unitReward`(원)를 쓴다. 12.31 서버의 이름은 확정 전이라 여기 한곳에서만 읽는다.
*/

export interface RewardOption {
  variantId?: number | null
  unitReward?: number | null
}

export interface RewardItem {
  /** 리워드율(%) — 옛 계약만 값이 있다 */
  myRewardRate: number | null | undefined
  /** 상품(기본 옵션) 1개당 리워드 — 옵션 금액이 없을 때만 쓴다 */
  unitReward?: number | null
  options?: ReadonlyArray<RewardOption>
}

/** 옵션 금액의 범위 — 「4,200원 ~ 8,700원」 · 모두 같으면 「2,640원」 · 없으면 null */
export function rewardRangeText(
  values: ReadonlyArray<number | null | undefined>
): string | null {
  const amounts = values.filter(
    (value): value is number => value !== null && value !== undefined
  )
  if (amounts.length === 0) return null
  const min = Math.min(...amounts)
  const max = Math.max(...amounts)
  return min === max ? formatKRW(min) : `${formatKRW(min)} ~ ${formatKRW(max)}`
}

/** 상품 하나의 1개당 리워드(원) — 옵션 금액이 있으면 그 범위 */
export function unitRewardText(item: RewardItem): string | null {
  return (
    rewardRangeText((item.options ?? []).map(option => option.unitReward)) ??
    rewardRangeText([item.unitReward])
  )
}

/** 여러 상품을 합친 1개당 리워드의 범위 — 「1,630원 ~ 11,010원」 */
export function totalUnitRewardText(
  items: ReadonlyArray<Omit<RewardItem, "myRewardRate">>
): string | null {
  return rewardRangeText(
    items.flatMap(item => {
      const amounts = (item.options ?? [])
        .map(option => option.unitReward)
        .filter(amount => amount != null)
      return amounts.length > 0 ? amounts : [item.unitReward]
    })
  )
}

/** 리워드율로 서명한 상품인가 */
export function isRateReward(item: RewardItem): boolean {
  return item.myRewardRate !== null && item.myRewardRate !== undefined
}

/** 상품 하나의 리워드 — 율로 서명했으면 「15%」, 아니면 「4,200원 ~ 8,700원」 · 둘 다 없으면 null */
export function rewardText(item: RewardItem): string | null {
  return isRateReward(item)
    ? formatPercent(item.myRewardRate)
    : unitRewardText(item)
}

/** 표 머리 · 줄 이름 — 율로 서명한 계약이면 「리워드율」, 아니면 「1개당 리워드」 */
export function rewardLabel(items: ReadonlyArray<RewardItem>): string {
  return items.some(isRateReward) ? "리워드율" : "1개당 리워드"
}
