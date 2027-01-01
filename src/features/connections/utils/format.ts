import { parseServerDateTime } from "@/common/utils/formatDate"
import dayjs from "dayjs"

/** 시안 표기 그대로 — "245KB", "1.8MB", "18.4MB", 딱 떨어지면 "218MB" */
export function formatBytes(bytes: number) {
  if (bytes < 1024) {
    return `${bytes}B`
  }
  const kb = bytes / 1024
  if (kb < 1024) {
    return `${Math.round(kb)}KB`
  }
  const mb = kb / 1024
  if (mb < 1024) {
    return `${mb.toFixed(1).replace(".0", "")}MB`
  }
  return `${(mb / 1024).toFixed(1).replace(".0", "")}GB`
}

/** 영상 재생시간 — "0:42", "1:05:30" */
export function formatDuration(seconds: number) {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const rest = Math.floor(seconds % 60)
  const paddedSeconds = String(rest).padStart(2, "0")

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${paddedSeconds}`
  }
  return `${minutes}:${paddedSeconds}`
}

/** 메시지 전송 시각 — "14:02" */
export function formatMessageTime(date: string) {
  return parseServerDateTime(date).format("HH:mm")
}

/** 날짜 구분선 — "2026.08.05" */
export function formatDayMark(date: string) {
  return parseServerDateTime(date).format("YYYY.MM.DD")
}

/**
 * 왼쪽 목록 시각(연결·소통 · 이슈 스레드 · Y-21) — 알림 창과 같은 규칙.
 * 오늘 「N분 전 · N시간 전」(1분이 안 되면 「1분 전」) · 어제 「어제」 · 그 전 「MM.DD」.
 * 「방금」 · 「N일 전」은 쓰지 않는다.
 */
export function formatListTime(date: string | null) {
  if (!date) {
    return ""
  }

  const target = parseServerDateTime(date)
  const now = dayjs()
  const dayDiff = now.startOf("day").diff(target.startOf("day"), "day")

  if (dayDiff <= 0) {
    const minutes = Math.max(now.diff(target, "minute"), 1)
    if (minutes < 60) {
      return `${minutes}분 전`
    }
    return `${now.diff(target, "hour")}시간 전`
  }
  if (dayDiff === 1) {
    return "어제"
  }
  return target.format("MM.DD")
}

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"]

/** 「12.15」 */
export function formatMonthDay(date: string) {
  return parseServerDateTime(date).format("MM.DD")
}

/** 「08.21 (금)」 — 회신 기한 */
export function formatMonthDayWeekday(date: string) {
  const target = parseServerDateTime(date)
  return `${target.format("MM.DD")} (${WEEKDAYS[target.day()]})`
}

/** 「2027.01.19(화)」 — 제안서 공구 기간 */
export function formatDateWeekday(date: string) {
  const target = parseServerDateTime(date)
  return `${target.format("YYYY.MM.DD")}(${WEEKDAYS[target.day()]})`
}

/** 금액 — "1,240,000원" */
export function formatWon(amount: number) {
  return `${amount.toLocaleString("ko-KR")}원`
}

/** 카드 머리 · 종결 시각(이벤트 시각 — UTC 순간을 로컬로) — "2026.08.29 09:00" */
export function formatDateTime(date: string) {
  return parseServerDateTime(date).format("YYYY.MM.DD HH:mm")
}

/**
 * 합의 기한 — "2026.09.12". 서버가 한국 날짜 「그날 23:59:59」를 UTC 순간으로 바꿔 내린다(BE 58 2단계)
 * — 이벤트 시각 · 정산 관리와 같이 로컬 시각으로 읽는다. 자동 해제 · 이의 신청 기한도 같다.
 */
export function formatDeadline(date: string) {
  return parseServerDateTime(date).format("YYYY.MM.DD")
}

/** D-1 안내의 마감 — "2026.09.12 23:59" */
export function formatDeadlineTime(date: string) {
  return parseServerDateTime(date).format("YYYY.MM.DD HH:mm")
}

/** 증감 — "186,000원 감액" · "180,000원 증액" · 같으면 "변동 없음" */
export function formatDelta(delta: number) {
  if (delta === 0) {
    return "변동 없음"
  }
  return `${formatWon(Math.abs(delta))} ${delta > 0 ? "증액" : "감액"}`
}
