import dayjs from "dayjs"
import type {
  ProposalDocument,
  ProposalKv,
  ProposalPriceRow,
  ProposalSendDetail,
  ReceivedProposal,
} from "@/features/connections/services/proposalService"
import { parseServerDateTime } from "@/common/utils/formatDate"
import { totalUnitRewardText } from "@/common/utils/reward"

/*
  제안서 사본(`ProposalSnapshotContent` · 61 설계서 3-6) → 화면 문서.
  차례 · 줄 이름 · 문장은 서버 PDF 템플릿(`ProposalPdfTemplate` · `ProposalScheduleCalculator`)과 같게 옮겼다 — PDF와 화면이
  같은 말을 하도록. 사본은 모르는 칸을 무시하고 없는 칸은 빠진다(JSON NON_NULL)라 전부 선택 값이다.
*/

export interface ProposalSnapshotContent {
  schemaVersion?: number
  proposalId?: number
  title?: string
  replyDays?: number
  contact?: { name?: string; email?: string; phone?: string } | null
  brand?: {
    marketId?: number
    name?: string
    logoUrl?: string
    siteUrl?: string
    /** 소개 전부(1,000자) */
    intro?: string
    achievements?: string
  } | null
  items?: Array<{
    productId?: number
    name?: string
    thumbnailUrl?: string
    regularPrice?: number
    groupBuyPrice?: number
    discountRate?: number
    rewardRate?: number
    unitReward?: number
    features?: Array<string>
    options?: Array<{
      variantId?: number
      name?: string
      optionPrice?: number
      regularPrice?: number
      groupBuyPrice?: number
      unitReward?: number
      representative?: boolean
    }>
    optionPricesDiffer?: boolean
  }> | null
  priceNegotiable?: boolean
  consumerBenefit?: string
  conditions?: {
    rewardRateMin?: number
    rewardRateMax?: number
    fixedFeeAmount?: number
    period?: {
      /** DATES · DAYS */
      type?: string
      start?: string
      end?: string
      days?: number
      negotiable?: boolean
    } | null
    sample?: {
      /** ADVANCE · AFTER_CONFIRM · NONE */
      type?: string
      composition?: string
    } | null
  } | null
  schedule?: {
    sampleOffsetDays?: number
    draftDaysBefore?: number
    contractDaysBefore?: number
  } | null
  content?: {
    feed?: number
    reels?: number
    story?: number
    /** OPEN_DAY · DAY_BEFORE · FREE */
    postTiming?: string
    /** NONE · TWO_DAYS_BEFORE · DAY_BEFORE */
    teaserStory?: string
    postRetentionDays?: number
    highlights?: string
    mustInclude?: string
    preReview?: boolean
    revisionCount?: number
    avoidExpressions?: string
    /** ALLOWED · LINK_ONLY */
    priceDisclosure?: string
    secondaryUse?: boolean
    secondaryUseMonths?: number
  } | null
  shipping?: {
    deliveryFee?: number
    freeShippingThreshold?: number
    jejuSurcharge?: number
    remoteAreaSurcharge?: number
    shippingLeadDays?: number
    preparedQuantity?: number
  } | null
  note?: string
}

/** 백엔드 enum 라벨(`ProposalSampleType` · `ProposalPostTiming` · `ProposalPriceDisclosure`) */
const SAMPLE_LABEL: Record<string, string> = {
  ADVANCE: "먼저 보내 드려요",
  AFTER_CONFIRM: "공구 확정 뒤 보내 드려요",
  NONE: "없어요",
}
const POST_TIMING_LABEL: Record<string, string> = {
  OPEN_DAY: "공구 오픈 당일",
  DAY_BEFORE: "공구 오픈 하루 전",
  FREE: "공구 기간 안에 자유롭게",
}
const PRICE_DISCLOSURE_LABEL: Record<string, string> = {
  ALLOWED: "콘텐츠에 공구가를 적어도 돼요",
  LINK_ONLY: "가격은 구매 링크에서만",
}
const TEASER_LABEL: Record<string, string> = {
  TWO_DAYS_BEFORE: "오픈 2일 전",
  DAY_BEFORE: "오픈 하루 전",
}

/** 사본에 일정 간격이 없을 때(`ProposalSnapshotFactory` 기본값) */
const DEFAULT_SAMPLE_OFFSET_DAYS = 3
const DEFAULT_DRAFT_DAYS_BEFORE = 4
const DEFAULT_CONTRACT_DAYS_BEFORE = 3

const won = (value: number | null | undefined) =>
  value == null ? "" : value.toLocaleString("ko-KR")

/** 서버 `range` — 같으면 하나, 다르면 「12~15」 */
const range = (min: number, max: number | undefined) =>
  max == null || min === max ? `${min}` : `${min}~${max}`

const stripScheme = (url: string | undefined) =>
  url?.replace(/^https?:\/\//, "").replace(/\/$/, "")

/** LocalDate → dayjs(날짜만) */
const localDate = (date: string) => dayjs(date.slice(0, 10))

function kvs(...rows: Array<ProposalKv | null>): Array<ProposalKv> {
  return rows.filter(
    (row): row is ProposalKv => row !== null && row.value.trim() !== ""
  )
}

function kv(
  label: string,
  value: string | null | undefined
): ProposalKv | null {
  return value == null || value.trim() === ""
    ? null
    : { label, value: value.trim() }
}

/** 옵션마다 한 줄 — 1개당 리워드로 정한 제안서에 옵션이 둘 이상일 때(기본 옵션이 첫 줄) */
function optionRows(
  item: NonNullable<ProposalSnapshotContent["items"]>[number]
): ProposalPriceRow["optionRows"] {
  const options = item.options ?? []
  if (item.rewardRate != null || options.length < 2) return null
  return [...options]
    .sort(
      (a, b) => Number(b.representative ?? 0) - Number(a.representative ?? 0)
    )
    .map(option => ({
      name: option.name ?? "",
      groupBuyPrice: option.groupBuyPrice ?? null,
      rewardPerUnit: option.unitReward ?? null,
    }))
}

function optionsText(
  options: NonNullable<ProposalSnapshotContent["items"]>[number]["options"]
) {
  if (!options || options.length <= 1) return null
  const names = options
    .map(option => option.name)
    .filter((name): name is string => Boolean(name))
  const head = names.slice(0, 3).join(" · ")
  return `구성 ${head}${names.length > 3 ? ` 외 ${names.length - 3}개` : ""}`
}

function periodKv(
  period: NonNullable<ProposalSnapshotContent["conditions"]>["period"]
): ProposalKv | null {
  if (!period) return null
  const sub = period.negotiable ? "조율할 수 있어요" : null
  if (period.type === "DATES" && period.start && period.end) {
    const start = localDate(period.start)
    const end = localDate(period.end)
    const days = end.diff(start, "day") + 1
    const endText =
      end.year() === start.year()
        ? end.format("MM.DD")
        : end.format("YYYY.MM.DD")
    return {
      label: "공구 기간",
      value: `${start.format("YYYY.MM.DD")} ~ ${endText} (${days}일)`,
      sub,
    }
  }
  return period.days == null
    ? null
    : { label: "공구 기간", value: `${period.days}일 · 날짜는 협의`, sub }
}

function sampleKv(
  sample: NonNullable<ProposalSnapshotContent["conditions"]>["sample"]
): ProposalKv | null {
  const type = sample?.type
  if (!type || !(type in SAMPLE_LABEL)) return null
  return type === "NONE"
    ? { label: "샘플", value: "없어요" }
    : {
        label: "샘플",
        value: SAMPLE_LABEL[type],
        sub: sample?.composition ?? null,
      }
}

function contentGuide(content: ProposalSnapshotContent["content"]) {
  if (!content) return []
  const counts = [
    content.feed ? `피드 ${content.feed}` : null,
    content.reels ? `릴스 ${content.reels}` : null,
    content.story ? `스토리 ${content.story}` : null,
  ].filter(Boolean)
  return kvs(
    counts.length > 0
      ? { label: "콘텐츠 · 수량", value: counts.join(" · ") }
      : null,
    kv(
      "게시 시점",
      content.postTiming ? POST_TIMING_LABEL[content.postTiming] : null
    ),
    kv(
      "게시 유지",
      content.postRetentionDays == null
        ? null
        : `공구 종료 후 ${content.postRetentionDays}일`
    ),
    kv("강조할 점", content.highlights),
    kv("꼭 넣어 주세요", content.mustInclude),
    kv(
      "초안 수정",
      content.preReview
        ? `초안 확인 뒤 수정 요청 ${content.revisionCount ?? 1}회`
        : null
    ),
    kv("피해야 할 표현", content.avoidExpressions),
    kv(
      "가격 공개",
      content.priceDisclosure
        ? PRICE_DISCLOSURE_LABEL[content.priceDisclosure]
        : null
    ),
    kv(
      "2차 활용",
      content.secondaryUse
        ? content.secondaryUseMonths == null
          ? "원해요"
          : `${content.secondaryUseMonths}개월`
        : null
    )
  )
}

function surcharge(jeju: number | undefined, remote: number | undefined) {
  const j = jeju != null && jeju > 0
  const r = remote != null && remote > 0
  if (j && r && jeju === remote) return `제주 · 도서산간 ${won(jeju)}원 추가`
  if (j && r) return `제주 ${won(jeju)}원 · 도서산간 ${won(remote)}원 추가`
  if (j) return `제주 ${won(jeju)}원 추가`
  if (r) return `도서산간 ${won(remote)}원 추가`
  return null
}

function deliveryFeeText(shipping: ProposalSnapshotContent["shipping"]) {
  if (!shipping || shipping.deliveryFee == null) return null
  let fee =
    shipping.deliveryFee <= 0 ? "무료" : `${won(shipping.deliveryFee)}원`
  if (
    shipping.deliveryFee > 0 &&
    shipping.freeShippingThreshold != null &&
    shipping.freeShippingThreshold > 0
  ) {
    fee += ` (${won(shipping.freeShippingThreshold)}원 이상 무료)`
  }
  const extra = surcharge(shipping.jejuSurcharge, shipping.remoteAreaSurcharge)
  return extra ? `${fee} · ${extra}` : fee
}

function shippingRows(shipping: ProposalSnapshotContent["shipping"]) {
  if (!shipping) return []
  return kvs(
    kv("배송비", deliveryFeeText(shipping)),
    kv(
      "발송 기한",
      shipping.shippingLeadDays == null
        ? null
        : `공구 종료 후 ${shipping.shippingLeadDays}영업일 이내 (주말 · 공휴일 빼고)`
    ),
    kv(
      "준비 물량",
      shipping.preparedQuantity == null
        ? null
        : `${won(shipping.preparedQuantity)}개 (상품 합계)`
    )
  )
}

/** 진행 일정(예정) — 서버 `ProposalScheduleCalculator.rows`와 같은 줄 */
function scheduleRows(
  content: ProposalSnapshotContent,
  replyDeadlineAt: string | null
): ProposalDocument["schedule"] {
  const rows: ProposalDocument["schedule"] = []
  const schedule = content.schedule
  const conditions = content.conditions
  const period = conditions?.period ?? null
  const isDates = period?.type === "DATES"
  const start = isDates && period?.start ? localDate(period.start) : null
  const end = isDates && period?.end ? localDate(period.end) : null
  const beforeOpen = (days: number) =>
    start
      ? `${start.subtract(days, "day").format("MM.DD")}까지`
      : `오픈 ${days}일 전까지`

  rows.push({
    label: "제안 검토 · 회신",
    date: replyDeadlineAt
      ? `${parseServerDateTime(replyDeadlineAt).format("MM.DD")}까지`
      : content.replyDays == null
        ? "협의"
        : `받은 날부터 ${content.replyDays}일`,
    note: null,
  })

  const sampleType = conditions?.sample?.type
  if (sampleType && sampleType !== "NONE" && sampleType in SAMPLE_LABEL) {
    const offset = schedule?.sampleOffsetDays ?? DEFAULT_SAMPLE_OFFSET_DAYS
    rows.push({
      label: "샘플 발송",
      date: `${sampleType === "ADVANCE" ? "회신 뒤 " : "계약 뒤 "}${offset}일 안`,
      note: conditions?.sample?.composition ?? null,
    })
  }
  if (content.content?.preReview) {
    rows.push({
      label: "콘텐츠 초안 공유",
      date: beforeOpen(schedule?.draftDaysBefore ?? DEFAULT_DRAFT_DAYS_BEFORE),
      note: "올리기 전에 보내 주세요",
    })
  }
  rows.push({
    label: "계약",
    date: beforeOpen(
      schedule?.contractDaysBefore ?? DEFAULT_CONTRACT_DAYS_BEFORE
    ),
    note: "전자 서명",
  })

  const timing = content.content?.postTiming
  const posting =
    timing === "OPEN_DAY"
      ? start
        ? `${start.format("MM.DD")} 오픈 당일`
        : "오픈 당일"
      : timing === "DAY_BEFORE"
        ? start
          ? `${start.subtract(1, "day").format("MM.DD")} 오픈 하루 전`
          : "오픈 하루 전"
        : timing === "FREE"
          ? "공구 기간 안에"
          : "협의"
  const teaser = content.content?.teaserStory
  const teaserNote =
    teaser && teaser in TEASER_LABEL
      ? start
        ? `예고 스토리 ${start
            .subtract(teaser === "TWO_DAYS_BEFORE" ? 2 : 1, "day")
            .format("MM.DD")}`
        : `예고 스토리 ${TEASER_LABEL[teaser]}`
      : null
  rows.push({ label: "콘텐츠 게시", date: posting, note: teaserNote })

  if (period) {
    const days =
      start && end ? end.diff(start, "day") + 1 : (period.days ?? null)
    rows.push({
      label: "공구 오픈 ~ 마감",
      date:
        start && end
          ? `${start.format("MM.DD")} ~ ${end.format("MM.DD")}`
          : "날짜는 협의",
      note: days == null ? null : `${days}일`,
    })
  }
  rows.push({
    label: "리워드 지급",
    date: "공구 종료 후",
    note: "정산이 확정되면 지급",
  })
  return rows
}

/** 사본 → 문서(S19) */
export function buildProposalDocument(
  content: ProposalSnapshotContent,
  detail: Pick<ProposalSendDetail, "sentAt" | "replyDeadlineAt">
): ProposalDocument {
  const brand = content.brand
  const items = content.items ?? []
  const conditions = content.conditions
  const prices: Array<ProposalPriceRow> = items.map(item => {
    const rows = optionRows(item)
    return {
      name: item.name ?? "",
      options: rows ? null : optionsText(item.options),
      listPrice: item.regularPrice ?? null,
      groupBuyPrice: item.groupBuyPrice ?? null,
      optionPriced: !rows && Boolean(item.optionPricesDiffer),
      discountRate: item.discountRate ?? null,
      rewardRate: item.rewardRate == null ? null : `${item.rewardRate}`,
      rewardPerUnit: item.unitReward ?? item.options?.[0]?.unitReward ?? null,
      optionRows: rows,
    }
  })
  const unitReward = totalUnitRewardText(items)
  const contact = content.contact
  return {
    recipientName: null,
    proposedOn: detail.sentAt,
    manager: contact?.name
      ? `${contact.name}${contact.email ? ` · ${contact.email}` : ""}`
      : null,
    greeting: null,
    brandIntro: kvs(
      kv("소개", brand?.intro),
      kv("대표 실적", brand?.achievements),
      kv("공식 채널", stripScheme(brand?.siteUrl))
    ),
    products: items.map(item => ({
      name: item.name ?? "",
      tagline: null,
      points: (item.features ?? []).filter(
        feature => feature && feature.trim() !== ""
      ),
    })),
    prices,
    priceNote: prices.some(price => price.optionPriced)
      ? "옵션마다 가격이 달라요. 표의 공구가는 기본 옵션 기준이에요."
      : null,
    priceExtras:
      items.length === 0
        ? []
        : kvs(
            kv(
              "가격 조건",
              content.priceNegotiable
                ? conditions?.rewardRateMin == null
                  ? "공구가 · 리워드는 협의할 수 있어요"
                  : "공구가 · 리워드율은 협의할 수 있어요"
                : null
            ),
            kv("소비자 혜택", content.consumerBenefit)
          ),
    conditions: kvs(
      conditions?.rewardRateMin == null
        ? unitReward
          ? {
              label: "판매 리워드",
              value: `1개당 ${unitReward}`,
              sub: "상품별 금액은 위 표",
            }
          : null
        : {
            label: "리워드율",
            value: `공구가의 ${range(conditions.rewardRateMin, conditions.rewardRateMax)}%`,
            sub: "상품별 리워드율은 위 표",
          },
      conditions?.fixedFeeAmount == null || conditions.fixedFeeAmount <= 0
        ? null
        : {
            label: "원고료(고정 지급)",
            value: `${won(conditions.fixedFeeAmount)}원`,
            sub: "판매 리워드와 별도로 드려요",
          },
      periodKv(conditions?.period ?? null),
      sampleKv(conditions?.sample ?? null),
      {
        label: "판매 방식",
        value: "쇼룸 링크로 판매",
        sub: "결제 · 주문 수집 · 교환 · 반품 응대는 브랜드가 해요",
      }
    ),
    schedule: scheduleRows(content, detail.replyDeadlineAt),
    contentGuide: contentGuide(content.content ?? null),
    shipping: shippingRows(content.shipping ?? null),
    remarks: content.note?.trim() ? content.note.trim() : null,
  }
}

/** 패널 요약 · 확인 창 줄(S15 · S16) — 사본에서 만든다 */
export function buildProposalSummary(
  content: ProposalSnapshotContent
): ReceivedProposal["summary"] {
  const items = content.items ?? []
  const first = items[0]?.name ?? ""
  const product = items.length > 1 ? `${first} 외 ${items.length - 1}종` : first

  const prices = items
    .map(item => item.groupBuyPrice)
    .filter((price): price is number => price != null)
  const discounts = items
    .map(item => item.discountRate)
    .filter((rate): rate is number => rate != null)
  const minPrice = prices.length > 0 ? Math.min(...prices) : null
  const maxDiscount = discounts.length > 0 ? Math.max(...discounts) : null
  const price =
    minPrice == null
      ? "-"
      : items.length > 1
        ? `${won(minPrice)}원부터${maxDiscount ? ` · 정가 대비 최대 ${maxDiscount}% 할인` : ""}`
        : `${won(minPrice)}원${maxDiscount ? ` · 정가 대비 ${maxDiscount}% 할인` : ""}`

  const conditions = content.conditions
  const unitReward = totalUnitRewardText(items)
  const reward = [
    conditions?.rewardRateMin == null
      ? unitReward && `1개당 ${unitReward}`
      : `판매 금액의 ${range(conditions.rewardRateMin, conditions.rewardRateMax)}%`,
    conditions?.fixedFeeAmount && conditions.fixedFeeAmount > 0
      ? `원고료(고정 지급) ${won(conditions.fixedFeeAmount)}원`
      : null,
  ]
    .filter(Boolean)
    .join(" + ")

  const sampleType = conditions?.sample?.type
  const sample =
    !sampleType || sampleType === "NONE"
      ? null
      : (conditions?.sample?.composition ?? SAMPLE_LABEL[sampleType] ?? null)

  const shipping = content.shipping
  const fee = deliveryFeeText(shipping ?? null)
  const shippingText = [
    fee === "무료" ? "무료배송" : fee ? `배송비 ${fee}` : null,
    shipping?.shippingLeadDays == null
      ? null
      : `공구 종료 후 ${shipping.shippingLeadDays}영업일 이내 발송`,
  ]
    .filter(Boolean)
    .join(" · ")

  return {
    product,
    price,
    reward: reward || "-",
    sample,
    shipping: shippingText || null,
  }
}
