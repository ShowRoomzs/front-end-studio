import { parseServerDateTime } from "@/common/utils/formatDate"
import type {
  AgeGroup,
  CreatorPerformanceDetail,
  DailyContentMetric,
  HourlyContentMetric,
  OptionRow,
  ProductRow,
} from "@/features/performance/types"

/*
  서버가 아직 주지 않는 값(09 성과 관리 개편 · 2026-12-09) — 화면은 전부 그리고,
  **개발 서버(`pnpm dev`)에서만** 목업 값으로 채운다. 배포본은 「준비 중」이고 가짜 숫자를 보이지 않는다
  (`common/utils/devMock.ts`와 같은 규칙). 서버에 값이 생기면 그 값을 먼저 쓴다.

  - 연령대 안 여 · 남 인원(`AgeGroup.femaleCount` · `maleCount`) — 서버는 전체 대비 %만 준다
  - 진행 단계 · 이력의 날짜(집계 완료 · 정산 확정 · 지급) — 서버 응답에 시각이 없다
  - [성과 보고서 다운로드] — 보고서 API가 없다(요청서 AD · 설계서 63)
  - 콘텐츠 성과의 게시물 제목 · 등록 시각 · 날짜별 · 시간대별 조회 · 주문(AD A · B · C)
  - 상품 · 옵션별 성과의 옵션 줄(AD J)
*/

const DEV = import.meta.env.DEV

export const NOT_READY = "준비 중"

/**
 * 연령대 안 여 · 남 인원. 서버 값 → (개발 서버) % × 표본으로 만든 목업 → (배포본) null = 「준비 중」.
 */
export function ageGenderCounts(
  group: AgeGroup,
  sampleSize: number
): { female: number; male: number } | null {
  if (group.femaleCount !== undefined && group.maleCount !== undefined) {
    return { female: group.femaleCount, male: group.maleCount }
  }
  if (!DEV) return null
  const toCount = (percent: number | null) =>
    Math.round(((percent ?? 0) * sampleSize) / 100)
  return { female: toCount(group.female), male: toCount(group.male) }
}

export interface StageDates {
  /** 주문 전부 종결 · 집계 완료 */
  collectedAt: string
  /** 정산 확정 */
  confirmedAt: string
  /** 리워드 지급 */
  paidAt: string
}

/**
 * 단계 날짜(MM.DD). 서버에 없어 개발 서버만 공구 종료일 기준 목업(+12 · +15 · +17일) · 배포본은 null(표시하지 않음).
 */
export function stageDates(
  detail: CreatorPerformanceDetail
): StageDates | null {
  if (!DEV) return null
  const end = parseServerDateTime(detail.groupBuy.periodEndAt)
  return {
    collectedAt: end.add(12, "day").format("MM.DD"),
    confirmedAt: end.add(15, "day").format("MM.DD"),
    paidAt: end.add(17, "day").format("MM.DD"),
  }
}

/**
 * 성과 보고서(R1 · AD) — 서버 PDF API(`GET /v1/creator/performance/{id}/report`)가 아직 없다.
 * 개발 서버만 [성과 보고서 다운로드]가 화면 미리보기(시안 R1 견본 4쪽 틀 · 인쇄로 PDF 저장)를 열고,
 * 배포본은 「준비 중」으로 잠근다 — 서버 API가 생기면 그 파일을 내려받는다.
 */
export const REPORT_AVAILABLE = DEV

// ------------------------------------------------------------------ 콘텐츠 성과(AD A · B · C)

/** 개발 목업 날짜별 비중(시안 D1 데일리 선크림 7일 1,099 · 779 · 504 · 412 · 366 · 504 · 916) */
const DAY_SHAPE = [0.24, 0.17, 0.11, 0.09, 0.08, 0.11, 0.2]
/** 개발 목업 시간대 모양(0 ~ 23시 · 21시 최다 — 시안 D1) */
const HOUR_SHAPE = [
  13, 8, 4, 3, 3, 6, 13, 27, 40, 44, 47, 54, 71, 63, 49, 45, 48, 56, 70, 85,
  105, 122, 89, 34,
]

/** 배분 — 합이 total이 되도록 큰 나머지부터 1씩 */
function distribute(total: number, weights: Array<number>) {
  const sum = weights.reduce((a, b) => a + b, 0) || 1
  const raw = weights.map(w => (total * w) / sum)
  const out = raw.map(Math.floor)
  let rest = total - out.reduce((a, b) => a + b, 0)
  const order = raw
    .map((value, index) => ({ index, frac: value - Math.floor(value) }))
    .sort((a, b) => b.frac - a.frac)
  for (let i = 0; rest > 0; i = (i + 1) % order.length, rest -= 1) {
    out[order[i].index] += 1
  }
  return out
}

/** 공구 기간의 날짜(KST LocalDate) */
function periodDays(detail: CreatorPerformanceDetail) {
  const start = parseServerDateTime(detail.groupBuy.periodStartAt).startOf(
    "day"
  )
  const end = parseServerDateTime(detail.groupBuy.periodEndAt).startOf("day")
  const days: Array<string> = []
  for (
    let d = start;
    !d.isAfter(end) && days.length < 31;
    d = d.add(1, "day")
  ) {
    days.push(d.format("YYYY-MM-DD"))
  }
  return days
}

/** 게시물 제목 · 등록 시각. 서버 값 → (개발 서버) 목업 → (배포본) null */
export function postMeta(detail: CreatorPerformanceDetail) {
  const post = detail.traffic.post
  if (!post) return null
  if (post.title !== undefined && post.title !== null) {
    return { title: post.title, postedAt: post.postedAt ?? null }
  }
  if (!DEV) return null
  return {
    title: `${detail.groupBuy.groupBuyTitle.replace(/ 공구$/, "")}, 일주일만 열어요(목업)`,
    postedAt: parseServerDateTime(detail.groupBuy.periodStartAt)
      .subtract(3, "day")
      .hour(20)
      .minute(10)
      .toISOString(),
  }
}

/** 날짜별 조회 · 주문. 서버 값 → (개발 서버) 게시물 합계를 날짜에 나눈 목업 → (배포본) null */
export function contentDaily(
  detail: CreatorPerformanceDetail
): Array<DailyContentMetric> | null {
  if (detail.traffic.daily) return detail.traffic.daily
  const post = detail.traffic.post
  if (!DEV || !post) return null
  const days = periodDays(detail)
  const shape = days.map((_, i) => DAY_SHAPE[i % DAY_SHAPE.length])
  const views = distribute(post.impressions, shape)
  const orders = distribute(detail.funnel.orderCount, shape)
  const sales = distribute(
    Math.round(
      detail.sales.products.reduce((t, p) => t + p.confirmedAmount, 0) / 10000
    ),
    shape
  )
  return days.map((date, i) => ({
    date,
    postViews: views[i],
    orders: orders[i],
    confirmedSalesAmount: sales[i] * 10000,
  }))
}

/** 시간대별 조회 · 주문. 서버 값 → (개발 서버) 날짜별 값을 시간 모양으로 나눈 목업 → (배포본) null */
export function contentHourly(
  detail: CreatorPerformanceDetail
): Array<HourlyContentMetric> | null {
  if (detail.traffic.hourly) return detail.traffic.hourly
  const daily = contentDaily(detail)
  if (!DEV || !daily) return null
  return daily.map(day => ({
    date: day.date,
    views: distribute(day.postViews, HOUR_SHAPE),
    orders: distribute(day.orders, HOUR_SHAPE),
  }))
}

// ------------------------------------------------------------------ 옵션별 성과(AD J)

/**
 * 상품의 옵션 줄. 서버 값 → (개발 서버) 첫 상품만 두 옵션 60 : 40 목업 → (배포본) null(옵션 줄 없이 상품 줄만).
 */
export function productOptions(
  product: ProductRow,
  index: number
): Array<OptionRow> | null {
  if (product.options) return product.options
  if (!DEV || index !== 0 || product.confirmedQuantity < 2) return null
  const split = (value: number) => {
    const first = Math.round(value * 0.6)
    return [first, value - first]
  }
  const [q1, q2] = split(product.confirmedQuantity)
  const [o1, o2] = split(product.orders)
  const unit = product.confirmedQuantity
    ? product.confirmedAmount / product.confirmedQuantity
    : 0
  const row = (name: string, orders: number, quantity: number): OptionRow => {
    const amount = Math.round(unit * quantity)
    return {
      optionName: name,
      extraPrice: 0,
      orders,
      confirmedQuantity: quantity,
      confirmedAmount: amount,
      rewardRate: product.rewardRate,
      rewardAmount: Math.floor((amount * product.rewardRate) / 100),
    }
  }
  return [row("옵션 A(목업)", o1, q1), row("옵션 B(목업)", o2, q2)]
}
