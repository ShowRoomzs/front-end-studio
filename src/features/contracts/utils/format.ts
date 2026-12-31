import {
  formatDateTimeShort,
  parseServerDateTime,
} from "@/common/utils/formatDate"

export function formatKRW(value: number | null | undefined): string {
  return value === null || value === undefined
    ? "—"
    : `${value.toLocaleString("ko-KR")}원`
}

/** 단위 없는 금액 · 수량 — "28,000" */
export function formatNumber(value: number | null | undefined): string {
  return value === null || value === undefined
    ? "—"
    : value.toLocaleString("ko-KR")
}

/** 리워드율 · 수수료율 — "15%" / "12.5%" / "3.52%". 소수 둘째 자리까지, 끝의 0은 지운다 */
export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined) {
    return "—"
  }
  return `${Number(value.toFixed(2))}%`
}

/** "2026.08.24 10:00 ~ 2026.08.31 23:55" — 어느 한쪽이 없으면 null */
export function periodText(
  startAt: string | null,
  endAt: string | null
): string | null {
  if (!startAt || !endAt) {
    return null
  }
  return `${formatDateTimeShort(startAt)} ~ ${formatDateTimeShort(endAt)}`
}

/** 스텝퍼 `.who`용 — "08.13 16:40" */
export function formatMonthDayTime(value: string | null): string {
  if (!value) {
    return "—"
  }
  return parseServerDateTime(value).format("MM.DD HH:mm")
}

export function formatMonthDay(value: string | null): string {
  if (!value) {
    return "—"
  }
  return parseServerDateTime(value).format("MM.DD")
}

export function formatFileSize(bytes: number | null): string {
  if (bytes === null) {
    return "—"
  }
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)}MB`
  }
  return `${Math.max(1, Math.round(bytes / 1024))}KB`
}

const WEEKDAY = ["일", "월", "화", "수", "목", "금", "토"]

/** 「08.31 (월)」 */
export function monthDayWeek(value: string | null) {
  if (!value) return "—"
  const date = parseServerDateTime(value)
  return `${date.format("MM.DD")} (${WEEKDAY[date.day()]})`
}

/** 「08.31 (월) 23:55」 */
export function monthDayWeekTime(value: string | null) {
  if (!value) return "—"
  return `${monthDayWeek(value)} ${parseServerDateTime(value).format("HH:mm")}`
}

/**
 * 게시 완료(시안 06 rev.22 · AK-110) — 이제 모든 계약이 「공동구매 종료 이전까지」다. 공구 종료일과 다른 날짜로
 * 이미 서명한 계약은 서명한 그대로 그 날짜를 보여 준다.
 */
export function postDueText(
  dueDate: string | null,
  period: { endAt: string | null }
): string {
  const endDate = period.endAt
    ? parseServerDateTime(period.endAt).format("YYYY-MM-DD")
    : null
  return dueDate && dueDate !== endDate
    ? `${monthDayWeek(dueDate)}까지`
    : "공동구매 종료 이전까지"
}
