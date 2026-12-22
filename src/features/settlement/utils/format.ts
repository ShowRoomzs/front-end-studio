import { parseServerDateTime } from "@/common/utils/formatDate"
import dayjs from "dayjs"

/**
 * 서버 날짜 — `LocalDate`("2026-10-12")는 그대로, `LocalDateTime`("…Z")은 로컬 시각으로 읽는다.
 * 날짜만 있는 값을 UTC로 읽으면 자정 경계에서 하루가 밀릴 수 있어 둘을 가른다.
 */
function toDay(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? dayjs(value)
    : parseServerDateTime(value)
}

export function formatWon(value: number) {
  return `${value.toLocaleString("ko-KR")}원`
}

/** KPI · 금액 칸 — null(건수 0)은 0원이 아니라 「—」 */
export function formatWonOrDash(value: number | null) {
  return value === null ? "—" : formatWon(value)
}

/** 차감 행 — 0원은 부호 없이 */
export function formatMinusWon(value: number) {
  return value === 0 ? "0원" : `−${formatWon(value)}`
}

export function formatPlusWon(value: number) {
  return `+${formatWon(value)}`
}

/** 증감 — +40,614원 · −15,585원 · 0원 */
export function formatSignedWon(value: number) {
  if (value === 0) return "0원"
  return value > 0 ? formatPlusWon(value) : formatMinusWon(-value)
}

/** 08.31 */
export function formatMonthDay(date: string | null) {
  return date ? toDay(date).format("MM.DD") : "—"
}

/** 09.24 23:59 — 정산 확인 기간 마감 */
export function formatMonthDayTime(date: string | null) {
  return date ? toDay(date).format("MM.DD HH:mm") : "—"
}

/** 2026.08.31 */
export function formatFullDate(date: string | null) {
  return date ? toDay(date).format("YYYY.MM.DD") : "—"
}

/** 2026.09.02 10:40 */
export function formatFullDateTime(date: string | null) {
  return date ? toDay(date).format("YYYY.MM.DD HH:mm") : "—"
}

/** 목록 08.20 ~ 08.26 · 상세 2026.08.20 ~ 08.26 */
export function formatPeriod(start: string, end: string, withYear = false) {
  const head = withYear ? formatFullDate(start) : formatMonthDay(start)
  const sameYear = toDay(start).year() === toDay(end).year()
  const tail = withYear && !sameYear ? formatFullDate(end) : formatMonthDay(end)
  return `${head} ~ ${tail}`
}

/** 퍼센트 숫자 — 15 → "15%" · 3.3 → "3.3%" · 소수 둘째 자리까지 */
export function formatPercent(rate: number) {
  return `${Number(rate.toFixed(2))}%`
}

/** 서버 소수 율(0.033) → "3.3%" — 원천징수 · 부가세 율은 소수로 온다 */
export function formatRatio(ratio: number) {
  return formatPercent(Math.round(ratio * 10000) / 100)
}

/** 입력칸 표시 — 숫자만 남기고 천 단위 쉼표 */
export function formatAmountInput(raw: string) {
  const digits = raw.replace(/\D/g, "").replace(/^0+(?=\d)/, "")
  return digits ? Number(digits).toLocaleString("ko-KR") : ""
}

export function parseAmountInput(text: string): number | null {
  const digits = text.replace(/\D/g, "")
  return digits ? Number(digits) : null
}

/** 증감 숫자 — 조정 내역의 「+29,472」(원 없이) · 0은 부호 없이 */
export function formatSignedNumber(value: number) {
  if (value === 0) return "0"
  const text = Math.abs(value).toLocaleString("ko-KR")
  return value > 0 ? `+${text}` : `−${text}`
}

/** 오늘부터 그 날까지 남은 날(달력 기준) — 지났으면 음수 */
export function daysUntil(date: string) {
  return toDay(date).startOf("day").diff(dayjs().startOf("day"), "day")
}

/** 그 날 다음 날 — 「요청이 없으면 다음 날 자동 확정」(시안 D1 「09.25 확정」) */
export function nextDay(date: string) {
  return toDay(date).add(1, "day").format("YYYY-MM-DD")
}

/** 그 날에서 달력 기준 N일 뒤(음수면 앞) — 「YYYY-MM-DD」 · 주말 · 공휴일도 센다 */
export function addDays(date: string, days: number) {
  return toDay(date).add(days, "day").format("YYYY-MM-DD")
}

/** 오늘(로컬 날짜) — 「YYYY-MM-DD」 */
export function today() {
  return dayjs().format("YYYY-MM-DD")
}

/** 원천징수 신고 · 납부일 — 지급 다음 달 10일(시안 D4 「09.02 지급 → 10.10 신고 · 납부」) */
export function filingMonthDay(paidAt: string) {
  return toDay(paidAt).add(1, "month").date(10).format("MM.DD")
}

/** 시각 순 정렬용 */
export function toTime(date: string) {
  return toDay(date).valueOf()
}
