import type { BaseParams, PageResponse } from "@/common/types/page"

/*
  쇼룸 스튜디오 성과 관리(ui-studio-09 rev.3 · P3) — 서버 DTO 그대로.

  원본: back-end origin/main `api/creator/performance/dto/CreatorPerformanceDto.java`
  · enum `api/creator/performance/type/*` · `domain/performance/type/PerformanceTone`
  · `domain/member/creator/type/CreatorBusinessType`. 이름 · nullable을 서버와 맞춘다.

  값 규칙(서버): 값이 없으면 null(화면 「—」)이고 0은 측정된 0이다. 비율은 % 숫자(소수 1자리 · 5.8 = 5.8%)
  · 금액은 원 · 리워드는 세전. 돈은 정산 행 그대로라 FE가 계산하지 않는다.

  날짜(BE 58 2단계 · 10-29)
  - 시각(LocalDateTime)은 전부 UTC 순간 + "Z"(`parseServerDateTime`): 공구 시작 · 종료(`periodStartAt` · `periodEndAt`)
    · 합의 기한(`adjustmentDeadlineAt` — 한국 날짜 23:59:59) · 제안 · 합의 시각(`Offer.at` · `Adjustment.agreedAt` — 서버 now())
  - LocalDate(한국 날짜 그대로): 요약의 `periodFrom` · `periodTo`
*/

/**
 * 스튜디오 성과 상태 — 공통 5종을 인플루언서 관점으로 접은 값(저장하지 않는다).
 * `PAYOUT_FAILED`(지급 실패 · 2026-11-10 서버 추가)는 금액은 확정이고 지급만 다시 한다(RewardStage CONFIRMED).
 * 화면은 「정산 완료」로 묶는다 — 지급 여부는 정산 관리에서만 본다(1220 Z-8 ⑤ · 시안 09 rev.4 ⑥). 서비스가
 * 응답을 받자마자 SETTLED로 바꾸므로 컴포넌트에는 오지 않는다(`utils/status.ts`).
 */
export const CREATOR_PERFORMANCE_STATUSES = [
  "COLLECTING",
  "ADJUSTING",
  "SETTLED",
  "PAYOUT_FAILED",
] as const

export type CreatorPerformanceStatus =
  (typeof CREATOR_PERFORMANCE_STATUSES)[number]

export const CREATOR_PERFORMANCE_SORTS = [
  "ENDED_DESC",
  "REWARD_DESC",
  "CONVERSION_DESC",
] as const

export type CreatorPerformanceSort = (typeof CREATOR_PERFORMANCE_SORTS)[number]

/** 서버가 받는 조회 기간(개월) — 그 밖의 값은 400 */
export const PERFORMANCE_MONTHS = [3, 6, 12] as const

export type PerformanceMonths = (typeof PERFORMANCE_MONTHS)[number]

/** 성과 화면은 조치 화면이 아니라 정보색이 없다 · DANGER는 지급 실패(PAYOUT_FAILED)에만 */
export type PerformanceTone = "NEUTRAL" | "WARNING" | "SUCCESS" | "DANGER"

/** 돈의 세 상태 — 숫자를 단정하는 것은 CONFIRMED뿐이다 */
export type RewardStage = "AFTER_SETTLEMENT" | "AFTER_AGREEMENT" | "CONFIRMED"

export type CreatorBusinessType = "INDIVIDUAL" | "BUSINESS"

// ------------------------------------------------------------------ 목록 · 요약

export interface CreatorPerformanceListItem {
  groupBuyId: number
  groupBuyNumber: string
  groupBuyTitle: string
  brandName: string
  marketId: number
  /** UTC 순간 */
  periodStartAt: string
  /** UTC 순간 — 조기 마감이면 실제 종료 시각 */
  periodEndAt: string
  status: CreatorPerformanceStatus
  statusLabel: string
  statusTone: PerformanceTone
  /** 집계 중이면 null */
  confirmedSalesAmount: number | null
  confirmedQuantity: number | null
  conversionRate: number | null
  rewardStage: RewardStage
  /** CONFIRMED에서만 값 */
  myRewardAmount: number | null
}

export type CreatorPerformanceListPage =
  PageResponse<CreatorPerformanceListItem>

/** 성비(정수 %) — 미확인 제외 · 두 값의 합은 100 · 큰 쪽을 앞에 */
export interface GenderRatio {
  majorFirst: "FEMALE" | "MALE"
  female: number
  male: number
}

/** KPI 8장 — 모집단은 정산 완료 공구만. 정산 완료 0건이면 settledCount만 0이고 나머지는 null */
export interface CreatorPerformanceKpi {
  totalReward: number | null
  averageReward: number | null
  settledCount: number
  averageConversionRate: number | null
  averageRepeatRate: number | null
  averageFollowerBuyerRate: number | null
  averagePostImpressions: number | null
  genderRatio: GenderRatio | null
}

/** 목록 머리 · KPI · 상태 칩 — 기간만 따르고 검색어 · 칩과 무관 */
export interface CreatorPerformanceSummary {
  /** LocalDate */
  periodFrom: string
  /** LocalDate */
  periodTo: string
  periodLabel: string
  kpi: CreatorPerformanceKpi
  /** 서버는 모든 키를 준다(0 포함) — 옛 서버 · 목업은 PAYOUT_FAILED가 없다 */
  statusCounts: Partial<Record<CreatorPerformanceStatus, number>>
  /** false면 빈 상태(L2) */
  hasAnyEnded: boolean
}

// ------------------------------------------------------------------ 상세

export interface CreatorPerformanceHeader {
  groupBuyId: number
  groupBuyNumber: string
  groupBuyTitle: string
  brandName: string
  marketId: number
  /** [계약서 보기] */
  contractId: number
  periodStartAt: string
  periodEndAt: string
  status: CreatorPerformanceStatus
  statusLabel: string
  statusTone: PerformanceTone
}

export type PerformanceNoticeLink = "ISSUE_THREAD" | "ISSUE_THREAD_HISTORY"

export interface CreatorPerformanceNotice {
  /** NEUTRAL | WARNING */
  tone: PerformanceTone
  /** 서버 문장 그대로 */
  text: string
  link: PerformanceNoticeLink | null
  threadId: number | null
}

/** 금액 칸 — stage가 CONFIRMED가 아니면 amount = null이고 금액 대신 stage 라벨을 그린다 */
export interface CreatorPerformanceMoney {
  stage: RewardStage
  amount: number | null
  /** 판매 리워드의 원래 금액(정산 전이면 예정액) — 원고료(고정 지급) · 합계 칸은 null */
  originalAmount: number | null
  note: string | null
}

export interface CreatorPerformanceRewardBar {
  salesReward: CreatorPerformanceMoney
  fixedFee: CreatorPerformanceMoney
  totalReward: CreatorPerformanceMoney
}

/** 금액 지표 — estimated면 「예정」 태그 */
export interface AmountFigure {
  value: number | null
  basis: string
  estimated: boolean
}

/** 비율 지표(%) — 분모가 0이면 null */
export interface RateFigure {
  value: number | null
  basis: string
  estimated: boolean
}

export interface FollowerDelta {
  /** 음수 가능 */
  delta: number
  countAtEnd: number
}

export interface CreatorPerformanceDetailKpi {
  myReward: CreatorPerformanceMoney
  confirmedSales: AmountFigure
  conversionRate: RateFigure
  repeatRate: RateFigure
  followerDelta: FollowerDelta
  genderRatio: GenderRatio | null
  genderEstimated: boolean
}

/** 유입 경로 — 09 개편(2026-12-09)에서 화면에서 뺐다(서버는 그대로 준다) */
export type TrafficSource =
  "INTERNAL" | "PROFILE_LINK" | "POST_LINK" | "PRODUCT_LINK"

export interface SourceItem {
  source: TrafficSource
  label: string
  visitors: number
  ratio: number | null
}

export interface PostBlock {
  postId: number
  impressions: number
  uniqueViewers: number
  productViews: number
  productViewRate: number | null
  orders: number
  orderRate: number | null
  likes: number
  /** 앱에 공유 이벤트가 없어 항상 null(「—」) · 화면에서 뺐다(12.15) */
  shares: number | null
  /** 제목 · 등록 시각 · 노출 기간(설계서 63 C) */
  info: PerformancePostInfo
}

/*
  콘텐츠 성과의 날짜별 · 시간대별 값 — back-end `api/common/performance/dto/PerformanceDailyDto.java`
  (설계서 63 A · B · 파트너 12와 같은 모양). 날짜 · 시는 KST · 주문과 거래액은 주문일(결제 시각) 기준.
*/

/** 공구 게시물 기본 정보 */
export interface PerformancePostInfo {
  title: string
  /** 등록 시각(UTC 순간) */
  publishedAt: string | null
  /** 노출 시작 = 공구 시작과 등록 중 늦은 쪽(UTC 순간) */
  exposedFrom: string
  /** 노출 끝 = 공구 종료(UTC 순간) */
  exposedTo: string
}

/** 1시간(0 ~ 23 · KST) */
export interface PerformanceHour {
  hour: number
  /** 게시물 조회(회) — 날짜별로 낼 수 없으면 null */
  postImpressions: number | null
  /** 결제 완료 하위주문 전체 */
  orders: number
  /** 그중 게시물에서 이어진 주문 — 화면의 시간대별 막대 */
  postOrders: number
}

/** 하루 */
export interface PerformanceDay {
  /** LocalDate(KST) */
  date: string
  /** 게시물 조회(회) — `postViewsAvailable`이 false면 null */
  postImpressions: number | null
  /** 결제 완료 하위주문 전체 */
  orders: number
  /** 그중 게시물에서 이어진 주문 — 화면의 날짜별 막대 */
  postOrders: number
  /** 그날 주문한 건 중 구매확정분(원) — 날짜 합 = 공구 확정 거래액 */
  confirmedSales: number
  /** 확정 거래액 비중(%) — 거래액 0이면 null */
  salesRatio: number | null
  peakViewHour: number | null
  peakOrderHour: number | null
  /** 0 ~ 23시 24칸 */
  hours: Array<PerformanceHour>
}

export interface PerformanceDaily {
  /** 확정 거래액이 예정값인가(집계 중) */
  estimated: boolean
  /** 게시물 조회를 날짜별로 낼 수 있는가 — 게시물이 없거나 옛 공구면 false(조회 칸 null) */
  postViewsAvailable: boolean
  /** 공구 기간 하루 1줄 */
  days: Array<PerformanceDay>
}

/** 옵션 한 줄(설계서 63 J) — 조회는 상품 단위로만 집계해 없다(「–」) · 리워드율은 상품의 율 */
export interface OptionRow {
  /** 지워진 옵션은 null */
  variantId: number | null
  optionName: string
  /** 공구가에 더해지는 금액(원) 「+0원」 */
  extraPrice: number | null
  /** 한 주문에 두 옵션이 들면 둘 다 센다 */
  orders: number
  confirmedQuantity: number
  confirmedAmount: number
  /** 계약 기준 */
  rewardAmount: number
  /** 옵션 1개당 리워드(원) — 옛 서버에는 없다 */
  unitReward?: number | null
  /** 상품 안 비중(%) = 확정 수량 ÷ 그 상품 확정 수량 */
  ratioInProduct: number | null
}

export interface CreatorPerformanceTraffic {
  visitorCount: number
  /** 항상 4행 */
  sources: Array<SourceItem>
  /** 게시물이 없으면 null */
  post: PostBlock | null
}

export interface CreatorPerformanceFunnel {
  visitorCount: number
  orderCount: number
  nonOrderVisitors: number
  confirmedOrderCount: number
  cancelCount: number
  returnCount: number
  deliveryExceptionCount: number
  confirmedRate: number | null
  finalConversionRate: number | null
  /** 구간 2가 예정값인가 */
  estimated: boolean
  /** 주문 전환율(%) = 주문 ÷ 쇼룸 방문 — 방문 0이면 null(BE 58 5-9) · 옛 서버는 없다 */
  orderVisitRate?: number | null
}

export interface ProductRow {
  productId: number
  productName: string
  detailViews: number
  orders: number
  confirmedQuantity: number
  confirmedAmount: number
  /** % (BigDecimal — 12.0) · 12.31 뒤 1개당 금액으로 서명한 계약은 null일 수 있다 */
  rewardRate: number | null
  /** 1개당 리워드(원) — 옵션마다 다르면 null이고 옵션 줄에 온다. 옛 서버에는 없다 */
  unitReward?: number | null
  rewardAmount: number
  /** 정가(원) — 계약 때 값 */
  regularPrice: number | null
  /** 공구가(원) */
  groupBuyPrice: number | null
  /** 할인율(% 정수) */
  discountRate: number | null
  /** 수량 비중(%) = 확정 수량 ÷ 전체 확정 수량 */
  quantityRatio: number | null
  /** 옵션별 — 옵션이 하나뿐인 상품은 [] */
  options: Array<OptionRow>
}

export interface Highlight {
  productId: number
  productName: string
  /** 서버 문장 그대로 */
  basis: string
}

export interface Highlights {
  mostViewed: Highlight | null
  bestConversion: Highlight | null
  topReward: Highlight | null
}

export interface CreatorPerformanceSales {
  estimated: boolean
  products: Array<ProductRow>
  /** 상품별 리워드 합 = 계약 기준 판매 리워드 */
  contractRewardAmount: number | null
  /** 합의 반영 차액(D4만) — 상품에 배분하지 않는다 */
  adjustmentDelta: number | null
  highlights: Highlights
}

export interface GenderSplit {
  female: number | null
  male: number | null
  femaleCount: number
  maleCount: number
  unknownCount: number
}

export interface AgeGroup {
  /** 서버 구간 라벨(18–24세 · 25–34세 · 35–44세 · 45세 이상 · 미확인 · 기타) */
  label: string
  count: number
  /** 구간 비율(%) — 분모는 전체 구매 소비자 */
  total: number | null
  /** 구간 안 여성 — 전체 대비 % */
  female: number | null
  male: number | null
  /**
   * 구간 안 여성 · 남성 인원(명)
   */
  femaleCount?: number
  maleCount?: number
}

export interface Distribution {
  /** true면 genders = null · ageGroups = [] */
  suppressed: boolean
  sampleSize: number
  minimumSampleSize: number
  genders: GenderSplit | null
  ageGroups: Array<AgeGroup>
}

export interface CreatorPerformanceConsumers {
  estimated: boolean
  buyerCount: number
  newBuyerCount: number
  repeatBuyerCount: number
  followerBuyerCount: number
  followerBuyerRate: number | null
  distribution: Distribution
  /** 신규 소비자 비중(%) = 신규 ÷ 구매 소비자 — 구매 0이면 null(BE 58 5-9) · 옛 서버는 없다 */
  newBuyerRate?: number | null
}

export interface FollowerSide {
  visitors: number
  postViewers: number
  orders: number
  confirmedOrders: number
  conversionRate: number | null
}

export interface CreatorPerformanceFollowers {
  follower: FollowerSide
  nonFollower: FollowerSide
  countAtEnd: number
  delta: number
  followerVisitorRate: number | null
  /** 구매전환율 열만 예정값인가 */
  conversionEstimated: boolean
}

export interface Offer {
  amount: number
  /** UTC 순간(now()) */
  at: string
}

export interface Adjustment {
  /** 합의 금액 − 원래 금액(음수 가능) */
  delta: number
  /** UTC 순간(now()) */
  agreedAt: string
  /** 「브랜드 제안」 | 「내 요청」 | 「합의」 */
  agreedProposalLabel: string
}

export interface Payout {
  businessType: CreatorBusinessType
  /** CONFIRMED에서만 */
  amount: number | null
  note: string
  /** 내 몫 지급 시각(UTC) — 지급이 끝났을 때만 */
  paidAt?: string | null
}

export interface CreatorPerformanceReward {
  stage: RewardStage
  confirmedSalesAmount: number | null
  originalRewardAmount: number | null
  myRequest: Offer | null
  /** 정산 조정을 요청한 시각(UTC) — 정산이 끝난 뒤에도 온다 · 옛 서버에는 없다 */
  adjustmentRequestedAt?: string | null
  counterProposal: Offer | null
  adjustment: Adjustment | null
  finalRewardAmount: number | null
  fixedFeeAmount: number
  totalRewardAmount: number | null
  payout: Payout
  settlementId: number | null
  settlementStatusLabel: string | null
  adjustmentThreadId: number | null
  /** 한국 날짜 23:59:59 · UTC 순간 — ADJUSTING에서만 */
  adjustmentDeadlineAt: string | null
}

export interface Recollaboration {
  marketId: number
  /** 브랜드 ↔ 인플루언서 1:1 스레드 — 없으면 null */
  threadId: number | null
}

export interface CreatorPerformanceDetail {
  groupBuy: CreatorPerformanceHeader
  notice: CreatorPerformanceNotice | null
  rewardBar: CreatorPerformanceRewardBar
  kpi: CreatorPerformanceDetailKpi
  traffic: CreatorPerformanceTraffic
  funnel: CreatorPerformanceFunnel
  sales: CreatorPerformanceSales
  consumers: CreatorPerformanceConsumers
  followers: CreatorPerformanceFollowers
  reward: CreatorPerformanceReward
  recollaboration: Recollaboration
  /** 콘텐츠 성과 — 날짜별 · 시간대별 조회와 주문 */
  daily: PerformanceDaily
  /** 주문이 전부 종결된 시각(UTC 순간) — 집계 중이면 null */
  ordersClosedAt: string | null
  /** 정산 확정 시각(UTC 순간) — 확정 전이면 null */
  settlementConfirmedAt: string | null
  /** [성과 보고서 다운로드] 활성 — 정산 완료에서만 · `GET /v1/creator/performance/{groupBuyId}/report` */
  reportAvailable: boolean
}

// ------------------------------------------------------------------ 화면 상태(URL)

/** 서버에는 `toListSearchParams`로 바꿔 보낸다 — 칩이 전부 켜지면 status 생략 */
export interface PerformanceListParams extends BaseParams {
  /** URL은 문자열이라 숫자로 읽어 3 · 6 · 12만 보낸다 */
  months: number
  status: Array<CreatorPerformanceStatus>
  keyword: string
  sort: CreatorPerformanceSort
}
