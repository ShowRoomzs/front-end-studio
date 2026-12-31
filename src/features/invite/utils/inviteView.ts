import dayjs, { type Dayjs } from "dayjs"

import { parseServerDateTime } from "@/common/utils/formatDate"
import { totalUnitRewardText, unitRewardText } from "@/common/utils/reward"
import type {
  InviteDetail,
  InviteRow,
  ProposalInviteViewDto,
  ProposalSnapshotDto,
} from "@/features/invite/types/invite"

/*
  보낸 때 사본(`ProposalSnapshotContent`) → 01m I1 제안서 줄.
  문장은 시안 01m I1(= 파트너센터 03a P3a 제안서 문서)과 같게 쓴다 — 파트너센터 `snapshotToContent` ·
  `buildSchedule` · `ProposalDocument`와 같은 규칙(비운 선택 칸은 줄째 빠짐 · 일정 간격은 직접 정한 값만 쓰고 아니면 기본값).
*/

/** 일정 기본 간격 — 파트너센터 `SCHEDULE_DEFAULTS`와 같다 */
const SCHEDULE_DEFAULTS = { sample: 3, draft: 4, contract: 3 } as const

const SAMPLE_LABEL = {
  ADVANCE: "먼저 보내 드려요",
  AFTER_CONFIRM: "공구 확정 뒤 보내요",
  NONE: "없음",
} as const

const POST_TIMING_LABEL = {
  OPEN_DAY: "오픈 당일",
  DAY_BEFORE: "오픈 하루 전",
  FREE: "공구 기간 안에 자유롭게",
} as const

const TEASER_LABEL = {
  TWO_DAYS_BEFORE: "오픈 2일 전",
  DAY_BEFORE: "오픈 하루 전",
} as const

const PRICE_DISCLOSURE_LABEL = {
  ALLOWED: "게시물에 적어도 돼요",
  LINK_ONLY: "링크에서만 보여 주세요",
} as const

const num = (n: number) => n.toLocaleString("ko-KR")
const won = (n: number) => `${num(n)}원`
const mmdd = (date: Dayjs | string) => dayjs(date).format("MM.DD")

/** 옵션 이름 요약 — 셋까지는 모두, 넘으면 「… 외 N개」(파트너센터 `optionSummary`) */
function optionSummary(names: string[]): string | null {
  if (names.length === 0) return null
  if (names.length <= 3) return names.join(" · ")
  return `${names.slice(0, 3).join(" · ")} 외 ${names.length - 3}개`
}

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

/** 회신 기한 「12.29까지」 — 서버가 준 날짜만 쓴다(기한이 없으면 null) */
const replyText = (replyDeadline: string | null): string | null =>
  replyDeadline ? `${mmdd(replyDeadline)}까지` : null

function buildRows(
  snapshot: ProposalSnapshotDto,
  replyDeadline: string | null
) {
  const conditions = snapshot.conditions ?? {}
  const period = conditions.period ?? {}
  const sample = conditions.sample
  const schedule = snapshot.schedule ?? {}
  const guide = snapshot.content ?? {}

  const start =
    period.type === "DATES" && period.start ? dayjs(period.start) : null
  const end = period.type === "DATES" && period.end ? dayjs(period.end) : null
  const days =
    period.type === "DAYS"
      ? (period.days ?? null)
      : start && end
        ? end.diff(start, "day") + 1
        : null

  // 4 진행 조건
  const range = rateRange(snapshot)
  const periodText =
    start && end
      ? `${mmdd(start)} ~ ${mmdd(end)} · ${days}일`
      : period.type === "DAYS" && days
        ? `${days}일 · 날짜는 협의해요`
        : null
  // 리워드율로 보낸 옛 제안서는 보낸 그대로 % · 새 제안서는 옵션별 1개당 리워드의 범위(AK-114 · AK-115)
  const unitReward = totalUnitRewardText(snapshot.items ?? [])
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
    ...keyRow("공구 기간", periodText, period.negotiable ? " · 조율 가능" : ""),
    ...row(
      "샘플",
      sample?.type &&
        (sample.type !== "NONE" && sample.composition
          ? `${SAMPLE_LABEL[sample.type]} · ${sample.composition}`
          : SAMPLE_LABEL[sample.type])
    ),
    {
      label: "판매 방식",
      value: "쇼룸 링크로 판매 · 결제 · 주문 · 교환 · 반품 응대는 브랜드",
    },
  ]

  // 5 진행 일정(예정) — 간격은 직접 정한 값만 쓰고 아니면 기본값(파트너센터 `scheduleValue`)
  const beforeOpen = (n: number) =>
    start ? `${mmdd(start.subtract(n, "day"))}까지` : `오픈 ${n}일 전까지`
  const sampleDays =
    (schedule.sampleOffsetCustom ? schedule.sampleOffsetDays : undefined) ??
    SCHEDULE_DEFAULTS.sample
  const draftDays =
    (schedule.draftCustom ? schedule.draftDaysBefore : undefined) ??
    SCHEDULE_DEFAULTS.draft
  const contractDays =
    (schedule.contractCustom ? schedule.contractDaysBefore : undefined) ??
    SCHEDULE_DEFAULTS.contract
  const postTiming = guide.postTiming ?? "OPEN_DAY"
  const postWhen = !period.type
    ? null
    : postTiming === "FREE"
      ? "공구 기간 안에"
      : start
        ? `${mmdd(postTiming === "DAY_BEFORE" ? start.subtract(1, "day") : start)} ${POST_TIMING_LABEL[postTiming]}`
        : POST_TIMING_LABEL[postTiming]
  const teaser =
    guide.teaserStory && guide.teaserStory !== "NONE"
      ? start
        ? `예고 스토리 ${mmdd(start.subtract(guide.teaserStory === "TWO_DAYS_BEFORE" ? 2 : 1, "day"))}`
        : `예고 스토리 ${TEASER_LABEL[guide.teaserStory]}`
      : null
  const scheduleRows: InviteRow[] = [
    ...row("회신", replyText(replyDeadline)),
    ...row(
      "샘플 발송",
      sample?.type && sample.type !== "NONE"
        ? `${sample.type === "AFTER_CONFIRM" ? "계약 뒤" : "회신 뒤"} ${sampleDays}일 안`
        : null
    ),
    ...row("초안 공유", guide.preReview ? beforeOpen(draftDays) : null),
    { label: "계약", value: beforeOpen(contractDays) },
    ...row(
      "콘텐츠 게시",
      postWhen && (teaser ? `${postWhen} · ${teaser}` : postWhen)
    ),
    ...row(
      "공구",
      start && end
        ? `${mmdd(start)} ~ ${mmdd(end)}`
        : period.type === "DAYS" && days
          ? `${days}일 · 날짜 협의`
          : null
    ),
    { label: "리워드 지급", value: "공구 종료 후" },
  ]

  // 6 콘텐츠 가이드
  const quantity = [
    guide.feed ? `피드 ${guide.feed}` : null,
    guide.reels ? `릴스 ${guide.reels}` : null,
    guide.story ? `스토리 ${guide.story}` : null,
  ]
    .filter(Boolean)
    .join(" · ")
  const contentGuideRows: InviteRow[] = [
    { label: "수량", value: quantity || "—" },
    ...row(
      "게시 유지",
      guide.postRetentionDays
        ? `공구 종료 후 ${guide.postRetentionDays}일`
        : null
    ),
    ...row("강조할 점", guide.highlights),
    ...row("꼭 넣을 것", guide.mustInclude),
    {
      label: "구매 링크",
      value: "스토리 링크 스티커 · 프로필 링크에 쇼룸 링크",
    },
    ...row(
      "초안 수정",
      guide.preReview
        ? guide.revisionCount
          ? `초안 확인 뒤 수정 요청 ${guide.revisionCount}회`
          : "초안 확인 뒤 수정 요청"
        : null
    ),
    ...row("피할 표현", guide.avoidExpressions),
    {
      label: "가격 공개",
      value: PRICE_DISCLOSURE_LABEL[guide.priceDisclosure ?? "ALLOWED"],
    },
    ...row(
      "2차 활용",
      guide.secondaryUse
        ? guide.secondaryUseMonths
          ? `${guide.secondaryUseMonths}개월`
          : "브랜드 채널 · 광고 · 상세페이지"
        : null
    ),
  ]

  // 7 배송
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

  return { conditionRows, scheduleRows, contentGuideRows, shippingRows }
}

/** 상품 줄 리워드 — 「1개당 3,360원 ~ 11,010원」 · 옛 제안서는 「15% · 1개당 3,360원」 */
function itemReward(
  item: NonNullable<ProposalSnapshotDto["items"]>[number]
): string | null {
  if (item.rewardRate == null) {
    const text = unitRewardText({ ...item, myRewardRate: null })
    return text && `1개당 ${text}`
  }
  const rate = `${Number(item.rewardRate)}%`
  return item.unitReward == null
    ? rate
    : `${rate} · 1개당 ${won(item.unitReward)}`
}

/** 조회 응답 → 화면 값. 닫힌 링크(CLOSED)는 null — I7 */
export function inviteFromDto(
  code: string,
  dto: ProposalInviteViewDto
): InviteDetail | null {
  if (dto.state === "CLOSED" || !dto.brand || !dto.proposal || !dto.kind) {
    return null
  }
  const snapshot = dto.proposal
  const replyDeadline = dto.replyDeadlineAt
    ? parseServerDateTime(dto.replyDeadlineAt).format("YYYY-MM-DD")
    : null
  const items = snapshot.items ?? []

  return {
    code,
    linkKind: dto.kind,
    status: dto.state === "CLAIMED_BY_OTHER" ? "TAKEN" : "OPEN",
    canDecline: dto.canDecline,
    canApply: dto.canApply,
    snapshotId: dto.snapshotId ?? null,
    replyDeadline,
    title: snapshot.title ?? "",
    brand: { name: dto.brand.name, profileImageUrl: dto.brand.logoUrl },
    brandIntro: snapshot.brand?.intro ?? "",
    brandIntroRows: [
      ...row("대표 실적", snapshot.brand?.achievements),
      ...row("공식 채널", snapshot.brand?.siteUrl),
    ],
    productIntros: items
      .map(item => ({
        name: item.name ?? "",
        imageUrl: item.thumbnailUrl ?? null,
        points: (item.features ?? []).filter(line => line.trim()),
      }))
      .filter(item => item.points.length > 0),
    productPrices: items.map(item => {
      const options = item.options ?? []
      const names =
        options.length <= 1 && options.every(option => !option.name)
          ? []
          : options.map(option => option.name ?? "")
      return {
        name: item.name ?? "",
        imageUrl: item.thumbnailUrl ?? null,
        composition: optionSummary(names),
        listPrice: item.regularPrice ?? null,
        groupBuyPrice: item.groupBuyPrice ?? null,
        variesByOption: item.optionPricesDiffer === true,
        reward: itemReward(item),
      }
    }),
    priceRows: [
      { label: "가격 조건", value: "공구 기간 최저가" },
      ...row("소비자 혜택", snapshot.consumerBenefit),
    ],
    ...buildRows(snapshot, replyDeadline),
    note: snapshot.note ?? null,
  }
}

/** 머리 「12.29까지 회신」 — 기한이 없으면 null */
export function inviteReplyHeadline(invite: InviteDetail): string | null {
  if (invite.replyDeadline) return `${mmdd(invite.replyDeadline)}까지 회신`
  return null
}

/** 회신 기한 날짜(KST · YYYY-MM-DD) → 「12.29」 */
export const mmddOf = (date: string) => mmdd(date)

/** 요약 카드 두 줄 — 회신 기한이 없는 링크면 제안서 줄만 */
export function inviteSummaryRows(
  invite: InviteDetail
): Array<{ label: string; value: string }> {
  const reply = replyText(invite.replyDeadline)
  return [
    { label: "제안서", value: invite.title },
    ...(reply ? [{ label: "회신 기한", value: reply }] : []),
  ]
}
