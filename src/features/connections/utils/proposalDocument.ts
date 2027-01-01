import type {
  ProposalDocument,
  ProposalKv,
  ProposalPriceRow,
  ProposalSendDetail,
  ReceivedProposal,
} from "@/features/connections/services/proposalService"
import {
  PRICE_CONDITION,
  proposalPeriodText,
  SALE_METHOD_LABEL,
  SAMPLE_PROVIDE_LABEL,
  sampleFeeParts,
  type ProposalPeriod,
  type SaleMethod,
} from "@/common/utils/proposalContent"

/*
  제안서 사본(`ProposalSnapshotContent` · 61 설계서 3-6) → 화면 문서.
  차례 · 줄 이름 · 문장은 서버 PDF 템플릿(`ProposalPdfTemplate`)과 같게 옮겼다 — PDF와 화면이
  같은 말을 하도록. 없는 칸은 빠지므로(JSON NON_NULL) 전부 선택 값이다. 1230 이전 사본도 서버가 읽을 때 이 모양으로 옮겨 준다.
*/

export interface ProposalSnapshotContent {
  schemaVersion?: number
  proposalId?: number
  /** 제안서 이름 — 담은 상품으로 만든다(「수분 크림 60ml 외 2종 공구 제안」) */
  name?: string
  saleMethod?: SaleMethod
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
    /** 상품 소개 — 줄바꿈이 있을 수 있다 */
    introduction?: string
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
    period?: ProposalPeriod | null
    sample?: {
      /** ADVANCE · AFTER_CONFIRM · NONE */
      type?: string
      composition?: string
      /** 샘플 비용(원 · 배송비 포함) — 0이면 무료 */
      fee?: number
    } | null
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

const won = (value: number | null | undefined) =>
  value == null ? "" : value.toLocaleString("ko-KR")

/** 서버 `range` — 같으면 하나, 다르면 「12~15」 */
const range = (min: number, max: number | undefined) =>
  max == null || min === max ? `${min}` : `${min}~${max}`

const stripScheme = (url: string | undefined) =>
  url?.replace(/^https?:\/\//, "").replace(/\/$/, "")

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

function optionsText(
  options: NonNullable<ProposalSnapshotContent["items"]>[number]["options"]
) {
  const names = (options ?? [])
    .map(option => option.name)
    .filter((name): name is string => Boolean(name))
  if (names.length === 0) return null
  const head = names.slice(0, 3).join(" · ")
  return `구성 ${head}${names.length > 3 ? ` 외 ${names.length - 3}개` : ""}`
}

function periodKv(
  period: NonNullable<ProposalSnapshotContent["conditions"]>["period"]
): ProposalKv | null {
  const value = proposalPeriodText(period)
  return value === null
    ? null
    : {
        label: "희망 공구 기간",
        value,
        sub: period?.negotiable ? "조율할 수 있어요" : null,
        tone: "bold",
      }
}

function sampleKv(
  sample: NonNullable<ProposalSnapshotContent["conditions"]>["sample"]
): ProposalKv | null {
  const value = SAMPLE_PROVIDE_LABEL[sample?.type ?? ""]
  return value
    ? {
        label: "샘플 제공",
        value,
        sub: sample?.composition ?? null,
        tone: "bold",
      }
    : null
}

function sampleFeeKv(
  sample: NonNullable<ProposalSnapshotContent["conditions"]>["sample"]
): ProposalKv | null {
  const fee = sampleFeeParts(sample)
  return fee && { label: "샘플 비용", value: fee[0], sub: fee[1], tone: "bold" }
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
  const free = shipping.deliveryFee <= 0
  const notes = [
    !free && shipping.freeShippingThreshold
      ? `${won(shipping.freeShippingThreshold)}원 이상 무료`
      : null,
    surcharge(shipping.jejuSurcharge, shipping.remoteAreaSurcharge),
  ].filter(Boolean)
  const fee = free ? "무료" : `${won(shipping.deliveryFee)}원`
  return notes.length > 0 ? `${fee} (${notes.join(" · ")})` : fee
}

function shippingRows(shipping: ProposalSnapshotContent["shipping"]) {
  if (!shipping) return []
  return kvs(
    kv("배송비", deliveryFeeText(shipping)),
    kv(
      "발송 기한",
      shipping.shippingLeadDays == null
        ? null
        : `공구 종료 후 ${shipping.shippingLeadDays}영업일 이내`
    ),
    kv(
      "준비 물량",
      shipping.preparedQuantity == null
        ? null
        : `${won(shipping.preparedQuantity)}개 (상품 합계)`
    )
  )
}

/** 사본 → 문서(S19) */
export function buildProposalDocument(
  content: ProposalSnapshotContent,
  detail: Pick<ProposalSendDetail, "sentAt">
): ProposalDocument {
  const brand = content.brand
  const items = content.items ?? []
  const conditions = content.conditions
  const prices: Array<ProposalPriceRow> = items.map(item => ({
    name: item.name ?? "",
    imageUrl: item.thumbnailUrl ?? null,
    introduction: item.introduction?.trim() || null,
    options: optionsText(item.options),
    listPrice: item.regularPrice ?? null,
    groupBuyPrice: item.groupBuyPrice ?? null,
    optionPriced: Boolean(item.optionPricesDiffer),
    discountRate: item.discountRate ?? null,
    rewardRate: item.rewardRate == null ? null : `${item.rewardRate}`,
    rewardPerUnit: item.unitReward ?? null,
  }))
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
    prices,
    priceNote: items.some(item => item.optionPricesDiffer)
      ? "옵션마다 가격이 달라요. 표의 공구가는 기본 옵션 기준이에요."
      : null,
    priceExtras:
      items.length === 0
        ? []
        : kvs(
            kv("가격 조건", PRICE_CONDITION),
            kv("소비자 혜택", content.consumerBenefit)
          ),
    conditions: kvs(
      conditions?.rewardRateMin == null
        ? null
        : {
            label: "리워드율",
            value: `공구가의 ${range(conditions.rewardRateMin, conditions.rewardRateMax)}%`,
            sub: content.priceNegotiable
              ? "상품별 리워드율은 위 표 · 협의할 수 있어요"
              : "상품별 리워드율은 위 표",
            tone: "key",
          },
      conditions?.fixedFeeAmount == null || conditions.fixedFeeAmount <= 0
        ? null
        : {
            label: "원고료(고정 지급)",
            value: `${won(conditions.fixedFeeAmount)}원`,
            sub: "판매 리워드와 별도로 드려요",
            tone: "key",
          },
      periodKv(conditions?.period ?? null),
      sampleKv(conditions?.sample ?? null),
      sampleFeeKv(conditions?.sample ?? null),
      {
        label: "판매 방식",
        value: SALE_METHOD_LABEL[content.saleMethod ?? "SHOWROOM"],
        tone: "bold",
      }
    ),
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
  const reward = [
    conditions?.rewardRateMin == null
      ? null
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
      : (conditions?.sample?.composition ??
        SAMPLE_PROVIDE_LABEL[sampleType] ??
        null)

  const shipping = content.shipping
  const fee = deliveryFeeText(shipping ?? null)
  const shippingText = [
    fee?.startsWith("무료") ? "무료배송" : fee ? `배송비 ${fee}` : null,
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
