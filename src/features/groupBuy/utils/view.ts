import {
  formatDateTimeShort,
  parseServerDateTime,
} from "@/common/utils/formatDate"
import type { CreatorGroupBuyDetailResponse } from "@/features/groupBuy/types"
import {
  SETTLEMENT_STATUS_LABEL,
  SETTLEMENT_STATUS_TONE,
} from "@/features/settlement/constants/params"
import type {
  SettlementStatus,
  SettlementTone,
} from "@/features/settlement/types"
import dayjs from "dayjs"

export type Detail = CreatorGroupBuyDetailResponse

/*
  상세 화면 분기 — 서버가 상태·요청·통지·권한을 판정해 내려주고, FE는 그 값으로
  시안 B1~B13 중 어느 화면인지를 고른다. 조건을 새로 만들지 않고 응답 값만 읽는다.
*/

export function num(value: number | null | undefined): string {
  return value === null || value === undefined
    ? "—"
    : value.toLocaleString("ko-KR")
}

export function won(value: number | null | undefined): string {
  return value === null || value === undefined
    ? "—"
    : `${value.toLocaleString("ko-KR")}원`
}

/** "08.14 10:00" — 이력 · 진행 단계 */
export function md(value: string | null | undefined): string {
  return value ? parseServerDateTime(value).format("MM.DD HH:mm") : "—"
}

/** "08.14" */
export function mdDate(value: string | null | undefined): string {
  return value ? parseServerDateTime(value).format("MM.DD") : "—"
}

export const dt = (value: string | null | undefined) =>
  formatDateTimeShort(value ?? null)

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"]

/** 「08.20 (목)」 — 시안 기한 · 일정 표기 */
export function mdw(value: string | null | undefined): string {
  if (!value) {
    return "—"
  }
  const date = parseServerDateTime(value)
  return `${date.format("MM.DD")} (${WEEKDAYS[date.day()]})`
}

/** 「08.24 (월) 10:00」 */
export function mdwt(value: string | null | undefined): string {
  if (!value) {
    return "—"
  }
  const date = parseServerDateTime(value)
  return `${date.format("MM.DD")} (${WEEKDAYS[date.day()]}) ${date.format("HH:mm")}`
}

/** 오늘부터 그 시각이 있는 날까지 달력 날짜 수 — 오늘 0 · 지난 날은 음수 */
export function calendarDaysUntil(value: string): number {
  return parseServerDateTime(value)
    .startOf("day")
    .diff(dayjs().startOf("day"), "day")
}

/** 서버 LocalDate(yyyy-MM-dd) — 시간대와 무관한 날짜 · 「08.21」 */
export function localMonthDay(value: string | null | undefined): string {
  return value ? dayjs(value).format("MM.DD") : "—"
}

/** 서버 LocalDate — 「08.20 (목)」 */
export function localMdw(value: string | null | undefined): string {
  if (!value) {
    return "—"
  }
  const date = dayjs(value)
  return `${date.format("MM.DD")} (${WEEKDAYS[date.day()]})`
}

export function isSelling(detail: Detail) {
  return (
    detail.groupBuy.status === "IN_PROGRESS" ||
    detail.groupBuy.status === "SUSPENSION_SCHEDULED"
  )
}

/** 상품명 끝의 용량·구성 표기 — 「50ml」 「120매」 「2개입」 「SPF50+」 「기획」 「리필」 */
const NAME_TAIL_TOKEN =
  /^(\d+(\.\d+)?\s*(ml|l|g|kg|mg|매|개입|개|입|ea|p)|spf\d+\+*|pa\+*|기획|세트|리필|단품|본품|대용량|미니)$/i

/** 두 단어가 한 품목인 이름 — 「클렌징 폼」을 「폼」으로 줄이면 무슨 상품인지 알 수 없다 */
const COMPOUND_ITEM_NAMES = new Set([
  "클렌징 폼",
  "클렌징 오일",
  "클렌징 워터",
  "클렌징 밤",
  "토너 패드",
  "선 크림",
  "선 스틱",
  "선 쿠션",
  "아이 크림",
  "핸드 크림",
  "립 밤",
  "립 틴트",
  "시트 마스크",
  "슬리핑 마스크",
  "바디 로션",
  "바디 워시",
])

/**
 * KPI 한 줄용 짧은 상품명 — 시안 「세럼 130 · 크림 88」(수분진정 세럼 30ml → 세럼).
 * 서버는 전체 상품명만 내리므로 끝의 용량·구성 표기를 떼고 품목 단어만 남긴다.
 */
export function shortProductName(name: string): string {
  const words = name
    .replace(/\[[^\]]*\]|\([^)]*\)/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  while (words.length > 1 && NAME_TAIL_TOKEN.test(words[words.length - 1])) {
    words.pop()
  }
  if (words.length === 0) {
    return name
  }
  const lastTwo = words.slice(-2).join(" ")
  if (words.length >= 2 && COMPOUND_ITEM_NAMES.has(lastTwo)) {
    return lastTwo
  }
  return words[words.length - 1]
}

/** 여러 상품의 짧은 이름 — 줄인 이름이 겹치면(수분 크림 · 영양 크림) 어느 상품인지 모르니 전체 이름을 쓴다 */
export function shortProductNames(names: ReadonlyArray<string>): string[] {
  const shorts = names.map(shortProductName)
  return shorts.map((short, index) =>
    shorts.indexOf(short) === shorts.lastIndexOf(short) ? short : names[index]
  )
}

/** 판매 수량 합계와 상품별 내역 — 「세럼 130 · 크림 88」 */
export function quantityText(detail: Detail) {
  const quantities = detail.sales?.itemQuantities ?? []
  const total = quantities.reduce((sum, item) => sum + item.quantity, 0)
  const names = quantities.map(
    item =>
      detail.items.find(product => product.productId === item.productId)
        ?.productName ?? "상품"
  )
  const shortNames = shortProductNames(names)
  // 상품이 하나면 수량이 위 숫자와 같다 — 이름만 쓴다(시안 B8 · B9)
  if (quantities.length === 1) {
    // 끝의 용량 · 묶음 낱말은 뺀다(「헤어 에센스 150ml」 → 「헤어 에센스」)
    const words = names[0].trim().split(/\s+/)
    while (words.length > 1 && NAME_TAIL_TOKEN.test(words[words.length - 1])) {
      words.pop()
    }
    return { total, breakdown: words.join(" ") }
  }
  const breakdown = quantities
    .map(
      (item, index) =>
        `${shortNames[index]} ${item.quantity.toLocaleString("ko-KR")}`
    )
    .join(" · ")
  return { total, breakdown }
}

/**
 * 진행중에 무엇이 걸려 있는지 — 시안 B5 변종을 하나만 고른다.
 * 노출 중지 > 직권 중단 예고 > 검토 중 요청 > 연장 요청 응답 대기 순이다.
 */
export type SellingSituation =
  | "suspendedPost"
  | "notice"
  | "brandRequest"
  | "myRequest"
  | "extensionPending"
  | "none"

export function sellingSituation(detail: Detail): SellingSituation {
  if (detail.post.status === "EXPOSURE_SUSPENDED") {
    return "suspendedPost"
  }
  if (
    detail.groupBuy.status === "SUSPENSION_SCHEDULED" &&
    detail.adminSuspension
  ) {
    return "notice"
  }
  if (detail.activeRequest) {
    return detail.activeRequest.mine ? "myRequest" : "brandRequest"
  }
  if (detail.extension?.status === "PENDING") {
    return "extensionPending"
  }
  return "none"
}

/** 시안 09 B11 「정산으로 이관」 — 종료 공구에 생긴 정산 */
export interface EndedSettlement {
  settlementId: number
  status: SettlementStatus
  statusLabel: string
  statusTone: SettlementTone
  reviewDueAt: string | null
  ordersClosedAt: string | null
}

/**
 * 종료(ENDED) 공구의 정산 — 서버가 정산이 생기면 종료 공구에도 `settlement`(상태 · 라벨 · 톤 · 확인 기한 ·
 * 주문 종결 시각)를 내린다(BE 11-15 B-10). 라벨 · 톤은 정산 관리와 같게 상태 코드로 덮는다
 * (서버 「분배 실패」 → 「지급 실패」 · 「지급 예정」 회색 → 파랑 · 1220 Z-8 · Y-17).
 * 정산이 아직 없으면(10분 배치 전) null — B7 그대로.
 */
export function endedSettlement(detail: Detail): EndedSettlement | null {
  const settlement = detail.settlement
  if (
    detail.groupBuy.status !== "ENDED" ||
    !settlement ||
    settlement.settlementId === null ||
    !settlement.status
  ) {
    return null
  }
  return {
    settlementId: settlement.settlementId,
    status: settlement.status,
    statusLabel:
      SETTLEMENT_STATUS_LABEL[settlement.status] ??
      settlement.statusLabel ??
      "",
    statusTone:
      SETTLEMENT_STATUS_TONE[settlement.status] ??
      settlement.statusTone ??
      "NEUTRAL",
    reviewDueAt: settlement.reviewDueAt ?? null,
    ordersClosedAt: settlement.ordersClosedAt ?? null,
  }
}

/** 판매 집계 기준 — 서버 `sales.basis`가 없으면(판매 모듈 없음) 상태로 고른다 */
export type SalesBasis =
  "LIVE" | "PROVISIONAL" | "CONFIRMED" | "SETTLED" | "SUSPENDED"

export function salesBasis(
  detail: Detail,
  settlement: EndedSettlement | null
): SalesBasis {
  switch (detail.groupBuy.status) {
    case "SETTLED":
      return "SETTLED"
    case "SUSPENDED":
      return "SUSPENDED"
    case "ENDED":
      return settlement ? "CONFIRMED" : "PROVISIONAL"
    default:
      return "LIVE"
  }
}

/**
 * 상세 헤더 `.page-d` — 「○○ 브랜드 · GB-… · 시작까지 6일」. 세부 상태는 패널이 말하고 여기는 한 줄 요약만.
 * `settlementHandedOff` — 종료 공구에 정산이 생겼다(B11 「정산으로 이관」)
 */
export function headerMeta(detail: Detail, settlementHandedOff = false) {
  const { groupBuy, timeline, brand, post } = detail
  const head = [brand.name, groupBuy.groupBuyNumber]
  const startText =
    timeline.daysUntilStart !== null && !timeline.startOverdue
      ? `시작까지 ${timeline.daysUntilStart}일`
      : "시작 시각 지남"

  switch (groupBuy.status) {
    case "PREPARING":
      if (post.status === "PENDING_APPROVAL") {
        return [...head, "게시물 검토 중", startText].join(" · ")
      }
      if (post.status === "REJECTED") {
        return [...head, "승인 반려", startText].join(" · ")
      }
      return [...head, startText].join(" · ")
    case "READY":
      return [...head, startText].join(" · ")
    case "IN_PROGRESS":
    case "SUSPENSION_SCHEDULED": {
      const situation = sellingSituation(detail)
      const tail =
        situation === "suspendedPost"
          ? `게시물 노출 중지 ${post.hidden?.hiddenDays ?? "—"}일차`
          : situation === "notice"
            ? `중단 예정 ${md(detail.adminSuspension?.executeScheduledAt)}`
            : // 요청 검토 중은 오른쪽 진행 단계가 말한다(시안 07 rev.22)
              situation === "brandRequest" || situation === "myRequest"
              ? null
              : situation === "extensionPending"
                ? "연장 요청 도착"
                : timeline.daysUntilEnd !== null
                  ? `종료까지 ${timeline.daysUntilEnd}일`
                  : null
      return [...head, `진행 ${timeline.elapsedDays}일차`, tail]
        .filter(Boolean)
        .join(" · ")
    }
    case "ENDED":
      // 시안 B7 · B11 — 정산이 생기기 전에는 주문 종결 대기
      return [
        ...head,
        `${mdDate(groupBuy.endedAt)} 종료`,
        settlementHandedOff ? "정산으로 이관" : "주문 완료 대기",
      ].join(" · ")
    case "SETTLED":
      return [
        ...head,
        `${mdDate(groupBuy.settledAt ?? detail.settlement?.settledAt)} 정산 완료`,
      ].join(" · ")
    case "SUSPENDED":
      return [...head, `${mdDate(groupBuy.endedAt)} 중단`].join(" · ")
    case "TERMINATED":
      return [...head, `${mdDate(groupBuy.endedAt)} 계약 해지`].join(" · ")
    default:
      return head.join(" · ")
  }
}

/** 상품 행에 옵션가가 있는 옵션이 있는가 — 있으면 상품 단위 금액을 공구가로 셀 수 없다 */
export function hasPricedOptions(item: Detail["items"][number]): boolean {
  return (item.options ?? []).some(
    option =>
      option.salePrice !== null &&
      item.groupBuyPrice !== null &&
      option.salePrice !== item.groupBuyPrice
  )
}

/** 옵션마다 1개당 리워드가 다른가 — 다르면 상품 수량만으로 리워드를 셀 수 없다 */
function hasMixedRewards(item: Detail["items"][number]): boolean {
  return (item.options ?? []).some(
    option => option.unitReward != null && option.unitReward !== item.unitReward
  )
}

/**
 * 상품별 판매 금액 · 리워드 — 서버는 상품별 수량만 내린다(`sales.itemQuantities`).
 * 상품이 하나면 합계가 곧 그 행이고, 옵션가가 없는 상품은 공구가 · 개당 리워드 × 수량이 서버 계산과 같다.
 * 옵션가가 있는 상품은 옵션별 수량을 몰라 셀 수 없다 — null(「준비 중」)
 */
export function itemSales(detail: Detail, index: number) {
  const item = detail.items[index]
  const sales = detail.sales
  const sold = sales?.itemQuantities.find(
    row => row.productId === item.productId
  )
  const quantity = sold?.quantity ?? (sales ? 0 : null)
  if (!sales || quantity === null) {
    return { quantity: null, amount: null, reward: null }
  }
  if (typeof sold?.amount === "number" && typeof sold.myReward === "number") {
    return { quantity, amount: sold.amount, reward: sold.myReward }
  }
  if (detail.items.length === 1) {
    return { quantity, amount: sales.amount, reward: sales.myReward }
  }
  if (
    hasPricedOptions(item) ||
    hasMixedRewards(item) ||
    item.groupBuyPrice === null ||
    item.unitReward === null
  ) {
    return { quantity, amount: null, reward: null }
  }
  return {
    quantity,
    amount: item.groupBuyPrice * quantity,
    reward: item.unitReward * quantity,
  }
}
