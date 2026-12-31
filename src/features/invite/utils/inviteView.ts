import dayjs from "dayjs"

import { parseServerDateTime } from "@/common/utils/formatDate"
import {
  PRICE_CONDITION,
  productIntroText,
  productSummaryText,
  proposalPeriodText,
  SALES_METHOD_LABEL,
  SAMPLE_PROVIDE_LABEL,
  sampleFeeParts,
  toSalesMethod,
} from "@/common/utils/proposalContent"
import { totalUnitRewardText, unitRewardText } from "@/common/utils/reward"
import type {
  InviteHead,
  InviteProduct,
  InviteRow,
  InviteView,
  ProposalInviteViewDto,
  ProposalSnapshotDto,
} from "@/features/invite/types/invite"

/*
  보낸 때 사본 → 01m I1 제안서 줄. 문장은 시안 01m v0.53과 같게 쓴다 — 비운 선택 칸은 줄째 빠진다.
*/

const num = (n: number) => n.toLocaleString("ko-KR")
const won = (n: number) => `${num(n)}원`
export const wonOrDash = (n: number | null) => (n === null ? "—" : won(n))

/** 제주 · 도서산간 추가 — 서버 PDF 문장(`ProposalPdfTemplate.surcharge`)과 같게 */
function surchargeLabel(jeju: number | undefined, remote: number | undefined) {
  const j = jeju !== undefined && jeju > 0
  const r = remote !== undefined && remote > 0
  if (j && r && jeju === remote) return `제주 · 도서산간 ${won(jeju)} 추가`
  if (j && r) return `제주 ${won(jeju)} · 도서산간 ${won(remote)} 추가`
  if (j) return `제주 ${won(jeju)} 추가`
  if (r) return `도서산간 ${won(remote)} 추가`
  return null
}

function shippingFeeLabel(shipping: ProposalSnapshotDto["shipping"]) {
  const fee = shipping?.deliveryFee
  if (fee === undefined) return "—"
  let label = fee <= 0 ? "무료" : won(fee)
  const threshold = shipping?.freeShippingThreshold
  if (fee > 0 && threshold !== undefined && threshold > 0) {
    label += ` (${won(threshold)} 이상 무료)`
  }
  const extra = surchargeLabel(
    shipping?.jejuSurcharge,
    shipping?.remoteAreaSurcharge
  )
  return extra ? `${label} · ${extra}` : label
}

/** 리워드율 범위 — 「12~15%」 */
function rateRange(snapshot: ProposalSnapshotDto): string | null {
  const conditions = snapshot.conditions
  let min = conditions?.rewardRateMin
  let max = conditions?.rewardRateMax
  if (min === undefined || max === undefined) {
    const rates = (snapshot.items ?? [])
      .map(item => item.rewardRate)
      .filter((rate): rate is number => rate !== undefined)
    if (rates.length === 0) return null
    min = Math.min(...rates)
    max = Math.max(...rates)
  }
  return Number(min) === Number(max)
    ? `${Number(min)}%`
    : `${Number(min)}~${Number(max)}%`
}

const row = (label: string, value: string | null | undefined): InviteRow[] =>
  value ? [{ label, value }] : []

/** 인플루언서가 먼저 볼 조건 — 값은 인디고, 뒤에 붙는 말(`rest`)은 보통 글자(12.29 결정 7-68) */
const keyRow = (
  label: string,
  value: string | null | undefined,
  rest = ""
): InviteRow[] => (value ? [{ label, value, rest, isKey: true }] : [])

function buildRows(snapshot: ProposalSnapshotDto) {
  const conditions = snapshot.conditions ?? {}
  const period = conditions.period
  const sample = conditions.sample

  // 3 진행 조건 — 리워드율로 보낸 옛 제안서는 보낸 그대로 % · 새 제안서는 옵션별 1개당 리워드의 범위(AK-114 · AK-115)
  const range = rateRange(snapshot)
  const unitReward = totalUnitRewardText(snapshot.items ?? [])
  const fee = sampleFeeParts(sample)
  const conditionRows: InviteRow[] = [
    ...keyRow(
      range ? "리워드율" : "판매 리워드",
      range ? `공구가의 ${range}` : unitReward && `1개당 ${unitReward}`,
      snapshot.priceNegotiable ? " · 협의 가능" : ""
    ),
    ...keyRow(
      "원고료(고정 지급)",
      conditions.fixedFeeAmount ? won(conditions.fixedFeeAmount) : null,
      " · 판매 리워드와 별도"
    ),
    ...keyRow(
      "희망 공구 기간",
      proposalPeriodText(period),
      period?.negotiable ? " · 조율 가능" : ""
    ),
    ...row(
      "샘플 제공",
      SAMPLE_PROVIDE_LABEL[sample?.type ?? ""] &&
        [SAMPLE_PROVIDE_LABEL[sample?.type ?? ""], sample?.composition]
          .filter(Boolean)
          .join(" · ")
    ),
    ...row("샘플 비용", fee && fee.filter(Boolean).join(" · ")),
    {
      label: "판매 방식",
      value: SALES_METHOD_LABEL[toSalesMethod(conditions.salesMethod)],
    },
  ]

  // 4 배송
  const shipping = snapshot.shipping
  const shippingRows: InviteRow[] = [
    { label: "배송비", value: shippingFeeLabel(shipping) },
    ...row(
      "발송 기한",
      shipping?.shippingLeadDays !== undefined
        ? `공구 종료 후 ${shipping.shippingLeadDays}영업일 이내`
        : null
    ),
    ...row(
      "준비 물량",
      shipping?.preparedQuantity ? `${num(shipping.preparedQuantity)}개` : null
    ),
  ]

  return { conditionRows, shippingRows }
}

type SnapshotItem = NonNullable<ProposalSnapshotDto["items"]>[number]

/** 상품 줄 리워드 — 「1개당 3,360원 ~ 11,010원」 · 옛 제안서는 「15% · 1개당 3,360원」 */
function itemReward(item: SnapshotItem): string | null {
  if (item.rewardRate == null) {
    const text = unitRewardText({ ...item, myRewardRate: null })
    return text && `1개당 ${text}`
  }
  const rate = `${Number(item.rewardRate)}%`
  return item.unitReward == null
    ? rate
    : `${rate} · 1개당 ${won(item.unitReward)}`
}

function toProduct(item: SnapshotItem): InviteProduct {
  const options = item.options ?? []
  return {
    detailId: item.detailAvailable === false ? null : (item.productId ?? null),
    name: item.name ?? "",
    imageUrl: item.thumbnailUrl ?? null,
    intro: productIntroText(item),
    listPrice: item.regularPrice ?? null,
    groupBuyPrice: item.groupBuyPrice ?? null,
    reward: itemReward(item),
    options:
      options.length < 2
        ? []
        : options.map(option => ({
            name: option.name ?? "",
            groupBuyPrice: option.groupBuyPrice ?? null,
            unitReward: option.unitReward ?? null,
          })),
  }
}

/** 조회 응답 → 화면 값 */
export function inviteFromDto(
  code: string,
  dto: ProposalInviteViewDto
): InviteView {
  // 브랜드도 모르는 링크는 마감 화면(I7)을 그릴 수 없다 — 잘못된 링크로 본다
  if (dto.state === "NOT_FOUND" || !dto.brand || !dto.proposal) {
    return { state: "notFound" }
  }
  const snapshot = dto.proposal
  const head: InviteHead = {
    replyDeadline: dto.replyDeadlineAt
      ? parseServerDateTime(dto.replyDeadlineAt).format("YYYY-MM-DD")
      : null,
    title: snapshot.title ?? "",
    brand: { name: dto.brand.name, profileImageUrl: dto.brand.logoUrl },
  }
  if (dto.state !== "OPEN") return { state: "closed", invite: head }

  const items = snapshot.items ?? []
  const contact = snapshot.contact
  return {
    state: "open",
    invite: {
      ...head,
      code,
      snapshotId: dto.snapshotId ?? null,
      salesMethod: toSalesMethod(snapshot.conditions?.salesMethod),
      productSummary: productSummaryText(items.map(item => item.name ?? "")),
      manager:
        [contact?.name, contact?.email, contact?.phone]
          .filter(Boolean)
          .join(" · ") || null,
      brandIntro: snapshot.brand?.intro ?? "",
      brandIntroRows: [
        ...row("대표 실적", snapshot.brand?.achievements),
        ...row("공식 채널", snapshot.brand?.siteUrl),
      ],
      products: items.map(toProduct),
      priceRows: [
        { label: "가격 조건", value: PRICE_CONDITION },
        ...row("소비자 혜택", snapshot.consumerBenefit),
      ],
      ...buildRows(snapshot),
      note: snapshot.note ?? null,
    },
  }
}

/** 회신 기한 날짜(KST · YYYY-MM-DD) → 「12.29」 */
export const mmddOf = (date: string) => dayjs(date).format("MM.DD")
