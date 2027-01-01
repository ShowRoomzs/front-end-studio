import dayjs from "dayjs"

import { parseServerDateTime } from "@/common/utils/formatDate"
import {
  PRICE_CONDITION,
  proposalPeriodText,
  SALE_METHOD_LABEL,
  SAMPLE_PROVIDE_LABEL,
  sampleFeeParts,
} from "@/common/utils/proposalContent"
import type {
  InviteAnswer,
  InviteHead,
  InviteProduct,
  InviteRow,
  InviteView,
  ProposalInviteViewDto,
  ProposalSnapshotDto,
} from "@/features/invite/types/invite"

/*
  조회 응답(`ProposalInviteViewResponse`) → 01m 화면 값. 비운 선택 칸은 줄째 빠진다.
*/

const num = (n: number) => n.toLocaleString("ko-KR")
const won = (n: number) => `${num(n)}원`
export const wonOrDash = (n: number | null) => (n === null ? "—" : won(n))
/** 날짜(KST · YYYY-MM-DD) → 「12.29」 */
export const mmddOf = (date: string) => dayjs(date).format("MM.DD")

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

function conditionRowsOf(
  snapshot: ProposalSnapshotDto,
  saleMethod: InviteHead["saleMethod"]
): InviteRow[] {
  const conditions = snapshot.conditions ?? {}
  const { period, sample } = conditions
  const range = rateRange(snapshot)
  const provide = SAMPLE_PROVIDE_LABEL[sample?.type ?? ""]
  const fee = sampleFeeParts(sample)
  return [
    ...keyRow(
      "리워드율",
      range && `공구가의 ${range}`,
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
      provide && [provide, sample?.composition].filter(Boolean).join(" · ")
    ),
    ...row("샘플 비용", fee && fee.filter(Boolean).join(" · ")),
    { label: "판매 방식", value: SALE_METHOD_LABEL[saleMethod ?? "SHOWROOM"] },
  ]
}

function shippingRowsOf(
  shipping: ProposalSnapshotDto["shipping"]
): InviteRow[] {
  return [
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
}

function toProduct(
  item: NonNullable<ProposalSnapshotDto["items"]>[number],
  products: ProposalInviteViewDto["products"]
): InviteProduct {
  const options = item.options ?? []
  const canOpen = products?.some(
    product => product.productId === item.productId && product.detailAvailable
  )
  return {
    detailId: canOpen ? (item.productId ?? null) : null,
    name: item.name ?? "",
    imageUrl: item.thumbnailUrl ?? null,
    intro: item.introduction?.trim() || null,
    listPrice: item.regularPrice ?? null,
    groupBuyPrice: item.groupBuyPrice ?? null,
    reward:
      [
        item.rewardRate !== undefined && `${Number(item.rewardRate)}%`,
        item.unitReward !== undefined && `1개당 ${won(item.unitReward)}`,
      ]
        .filter(Boolean)
        .join(" · ") || null,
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

function answerOf(dto: ProposalInviteViewDto): InviteAnswer | null {
  // CONTACT_LEFT(연락처로 수락)는 연락처 화면을 열 때 함께 붙인다 — 지금은 이 화면에서 연락처를 받지 않는다
  if (dto.viewerState === "NONE" || dto.viewerState === "CONTACT_LEFT") {
    return null
  }
  return {
    kind: dto.viewerState,
    date: dto.answeredAt
      ? parseServerDateTime(dto.answeredAt).format("MM.DD")
      : null,
    threadId: dto.threadId,
  }
}

/** 조회 응답 → 화면 값 */
export function inviteFromDto(dto: ProposalInviteViewDto): InviteView {
  if (dto.state === "NOT_FOUND" || !dto.brand) return { state: "notFound" }
  const head: InviteHead = {
    title: dto.proposalName ?? "",
    brand: { name: dto.brand.name, profileImageUrl: dto.brand.logoUrl },
    replyDeadline: dto.replyDeadlineAt
      ? parseServerDateTime(dto.replyDeadlineAt).format("YYYY-MM-DD")
      : null,
    saleMethod: dto.saleMethod,
    answer: answerOf(dto),
  }
  const snapshot = dto.proposal
  if (dto.state !== "OPEN" || !snapshot) {
    return { state: "closed", invite: head }
  }

  return {
    state: "open",
    invite: {
      ...head,
      manager:
        [
          snapshot.contact?.name,
          snapshot.contact?.email,
          snapshot.contact?.phone,
        ]
          .filter(Boolean)
          .join(" · ") || null,
      brandIntro: snapshot.brand?.intro ?? "",
      brandIntroRows: [
        ...row("대표 실적", snapshot.brand?.achievements),
        ...row(
          "공식 채널",
          snapshot.brand?.siteUrl
            ?.replace(/^https?:\/\//, "")
            .replace(/\/$/, "")
        ),
      ],
      products: (snapshot.items ?? []).map(item =>
        toProduct(item, dto.products)
      ),
      priceRows: [
        { label: "가격 조건", value: PRICE_CONDITION },
        ...row("소비자 혜택", snapshot.consumerBenefit),
      ],
      conditionRows: conditionRowsOf(snapshot, head.saleMethod),
      shippingRows: shippingRowsOf(snapshot.shipping),
      note: snapshot.note ?? null,
    },
  }
}

/** 초대 띠 둘째 줄 — 제안서 이름에서 상품만(「수분 크림 60ml 외 2종」) */
export const productSummaryOf = (invite: InviteHead) =>
  invite.title.replace(/ 공구 제안$/, "")
