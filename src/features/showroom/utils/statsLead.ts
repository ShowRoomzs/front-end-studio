import type {
  DistributionItem,
  ShowroomStats,
  VisitHeatmap,
} from "@/features/showroom/types"
import { formatRatio } from "@/features/showroom/utils/formatStats"

/*
  쇼룸 현황 카드 첫 줄 결론 문장(시안 11 R4) — AI 생성이 아닌 **고정 템플릿**.
  데이터가 없거나 「미확인」이 1위면 null(문장을 숨긴다 · S7).
  돌려주는 값은 [앞, 강조, 뒤] 조각들 — 화면이 강조 조각만 <b>(인디고)로 그린다.
*/

export type LeadPart = { text: string; strong?: boolean }

const UNKNOWN = "미확인"
const OTHER = "기타"

/** 「최근 30일」 → 「30일」 */
function periodSpan(periodLabel: string) {
  return periodLabel.replace(/^최근\s*/, "")
}

function topOf(items: Array<DistributionItem>, exclude: Array<string>) {
  const sorted = [...items].sort((a, b) => b.ratio - a.ratio)
  const top = sorted[0]
  // 제외 항목이 1위면(미확인이 가장 많으면) 결론을 내지 않는다
  if (!top || top.ratio <= 0 || exclude.includes(top.label)) {
    return null
  }
  return top
}

/** 한눈에 보기 — 「30일 동안 팔로워가 42명 늘었어요 · 방문자의 1.7%가 팔로우했어요」 */
export function summaryLead(stats: ShowroomStats): Array<LeadPart> | null {
  const { newFollowers } = stats.follower
  const rate = stats.reach.followConversionRate
  if (newFollowers <= 0 && (rate === null || rate <= 0)) {
    return null
  }
  const parts: Array<LeadPart> = [
    { text: `${periodSpan(stats.periodLabel)} 동안 팔로워가 ` },
    { text: `${newFollowers.toLocaleString("ko-KR")}명`, strong: true },
    { text: " 늘었어요" },
  ]
  if (rate !== null && rate > 0) {
    parts.push(
      { text: " · 방문자의 " },
      { text: formatRatio(rate), strong: true },
      { text: "가 팔로우했어요" }
    )
  }
  return parts
}

/** 팔로워 구성 — 「18–24세 여성이 가장 많아요」 */
export function compositionLead(
  ageGroups: Array<DistributionItem>,
  genders: Array<DistributionItem>
): Array<LeadPart> | null {
  const age = topOf(ageGroups, [UNKNOWN])
  const gender = topOf(genders, [UNKNOWN])
  if (!age || !gender) {
    return null
  }
  return [
    { text: `${age.label} ${gender.label}`, strong: true },
    { text: "이 가장 많아요" },
  ]
}

/**
 * 지역 — 상위 2개 합이 50% 이상이면 「서울 · 경기가 절반 이상이에요 (55%)」, 아니면 「서울이 가장 많아요」.
 * 「기타」는 여러 시 · 도를 접은 값이라 순위에서 뺀다.
 */
export function regionLead(
  items: Array<DistributionItem>
): Array<LeadPart> | null {
  const ranked = [...items]
    .filter(item => item.label !== OTHER && item.label !== UNKNOWN)
    .sort((a, b) => b.ratio - a.ratio)
  const [first, second] = ranked
  if (!first || first.ratio <= 0) {
    return null
  }
  if (second && first.ratio + second.ratio >= 50) {
    return [
      { text: `${first.label} · ${second.label}`, strong: true },
      {
        text: `가 절반 이상이에요 (${Math.round(first.ratio + second.ratio)}%)`,
      },
    ]
  }
  return [{ text: first.label, strong: true }, { text: "가 가장 많아요" }]
}

/** 수도권 · 비수도권 — 상위 5개 안에 서울 · 경기 · 인천이 다 있을 때만 정확히 나눌 수 있다 */
const METRO = ["서울", "경기", "인천"]
export function metroSplit(items: Array<DistributionItem>) {
  const known = items.filter(item => item.label !== UNKNOWN)
  const total = known.reduce((sum, item) => sum + item.ratio, 0)
  const metro = known.filter(item => METRO.includes(item.label))
  // 「기타」 안에 수도권이 섞여 있을 수 있으면 나누지 않는다(서버가 수도권 비율을 주면 그 값을 쓴다)
  const hasOther = known.some(item => item.label === OTHER)
  if (total <= 0 || (hasOther && metro.length < METRO.length)) {
    return null
  }
  const metroRatio =
    (metro.reduce((sum, item) => sum + item.ratio, 0) / total) * 100
  return { metro: metroRatio, nonMetro: 100 - metroRatio }
}

const WEEKDAY_INDEXES = [0, 1, 2, 3, 4]
const WEEKEND_INDEXES = [5, 6]

/** 방문 많은 시간대 — 「평일 21–24시에 방문이 가장 많아요」 */
export function heatmapLead(heatmap: VisitHeatmap): Array<LeadPart> | null {
  let best = -1
  let bestSlot = -1
  heatmap.values.forEach((row, slot) => {
    const total = row.reduce((sum, value) => sum + value, 0)
    if (total > best) {
      best = total
      bestSlot = slot
    }
  })
  if (bestSlot < 0 || best <= 0) {
    return null
  }
  const row = heatmap.values[bestSlot]
  const avg = (indexes: Array<number>) =>
    indexes.reduce((sum, index) => sum + (row[index] ?? 0), 0) / indexes.length
  const dayGroup =
    avg(WEEKDAY_INDEXES) >= avg(WEEKEND_INDEXES) ? "평일" : "주말"
  return [
    { text: `${dayGroup} ${heatmap.slots[bestSlot]}시`, strong: true },
    { text: "에 방문이 가장 많아요" },
  ]
}
