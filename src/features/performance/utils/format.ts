import { parseServerDateTime } from "@/common/utils/formatDate"
import dayjs from "dayjs"
import type { GenderRatio } from "@/features/performance/types"

/*
  성과 화면 표기 — 값이 없으면(null) 「—」이고 0은 측정된 0이라 그대로 적는다(§47-2 빈 KPI).
  비율은 서버가 % 숫자(소수 1자리)로 준다 — 반올림을 다시 하지 않고 소수 1자리로만 맞춘다.
*/

export const DASH = "—"

export function formatNumber(value: number) {
  return value.toLocaleString("ko-KR")
}

export function formatWon(value: number) {
  return `${formatNumber(value)}원`
}

export function formatWonOrDash(value: number | null | undefined) {
  return value === null || value === undefined ? DASH : formatWon(value)
}

/** +14,472원 · −15,585원 · 0원 */
export function formatSignedWon(value: number) {
  if (value === 0) return "0원"
  return value > 0 ? `+${formatWon(value)}` : `−${formatWon(Math.abs(value))}`
}

/** +312 · −20 · 0 */
export function formatSigned(value: number) {
  if (value === 0) return "0"
  return value > 0
    ? `+${formatNumber(value)}`
    : `−${formatNumber(Math.abs(value))}`
}

/** 5.8 → "5.8%" · 93 → "93.0%" · 100 → "100%"(시안 퍼널 막대 기준 행) */
export function formatRate(value: number | null | undefined) {
  if (value === null || value === undefined) return DASH
  if (value === 100) return "100%"
  return `${value.toFixed(1)}%`
}

/** 성별 비율(시안 09 「84%」) — 소수가 0이면 떼고 쓴다 */
export function formatWholeRate(value: number | null | undefined) {
  return formatRate(value).replace(/\.0%$/, "%")
}

/** 집계 중 처리를 기다리는 반품 수 — 서버는 안내 문장(「미처리 반품 3건이 남아 있습니다」)으로만 준다. 없으면 null */
export function pendingReturnCount(detail: {
  notice: { text: string } | null
}): number | null {
  const count = detail.notice?.text.match(/미처리 반품 (\d+)건/)?.[1]
  return count ? Number(count) : null
}

/** 서버 비율이 없을 때(옛 서버) 화면이 나누는 비율 — 퍼널 구간 1 · 신규 소비자 비중. 분모 0이면 null */
export function ratio(numerator: number, denominator: number) {
  if (denominator <= 0) return null
  return Math.round((numerator / denominator) * 1000) / 10
}

/** 막대 너비(%) — 0 ~ 100으로 자른다 */
export function barWidth(numerator: number, denominator: number) {
  if (denominator <= 0) return 0
  return Math.max(0, Math.min(100, (numerator / denominator) * 100))
}

// ------------------------------------------------------------------ 날짜

/** 목록 08.24 ~ 08.31 · 상세 2026.08.24 ~ 08.31(해가 바뀌면 끝에도 연도) — 공구 시작 · 종료(UTC 순간) */
export function formatPeriod(start: string, end: string, withYear = false) {
  const s = parseServerDateTime(start)
  const e = parseServerDateTime(end)
  if (!withYear) return `${s.format("MM.DD")} ~ ${e.format("MM.DD")}`
  const tail =
    s.year() === e.year() ? e.format("MM.DD") : e.format("YYYY.MM.DD")
  return `${s.format("YYYY.MM.DD")} ~ ${tail}`
}

/** 합의 기한 09.16 — 한국 날짜 23:59:59를 UTC 순간으로 내린다 */
export function formatKstMonthDay(value: string | null) {
  return value ? parseServerDateTime(value).format("MM.DD") : DASH
}

/** 제안 · 합의 시각 09.07 — 서버 now()(UTC 순간) */
export function formatEventMonthDay(value: string | null) {
  return value ? parseServerDateTime(value).format("MM.DD") : DASH
}

/** 요약 기간(LocalDate) 2026.05.01 */
export function formatLocalDate(value: string) {
  return dayjs(value).format("YYYY.MM.DD")
}

/** 인원 — 5명 미만은 숫자 대신 「5명 미만」(시안 09 rev.3 · 특정 개인이 드러나지 않게) */
export const HEADCOUNT_FLOOR = 5

export function formatHeadcount(value: number) {
  return value < HEADCOUNT_FLOOR ? "5명 미만" : `${formatNumber(value)}명`
}

/** 숫자 · 영문 끝 글자를 읽을 때 받침이 있는가(일 · 삼 · 엘 · 엠 …) */
const BATCHIM_TAIL = new Set([..."0136781lmnr"])

/** 주어 조사만 — 「데일리 선크림 50ml」이 · 「25–34세 여성」이 · 「리필 세트」가 */
export function subjectJosa(word: string) {
  const tail = word.replace(/[^0-9A-Za-z가-힣]+$/, "").slice(-1)
  if (!tail) return "이(가)"
  const code = tail.charCodeAt(0)
  const hasBatchim =
    code >= 0xac00 && code <= 0xd7a3
      ? (code - 0xac00) % 28 !== 0
      : BATCHIM_TAIL.has(tail.toLowerCase())
  return hasBatchim ? "이" : "가"
}

/** 성비 라벨 — 큰 쪽을 앞에(시안 「여 83 : 남 17」). 남성이 크면 라벨도 뒤집는다 */
export function genderLabel(ratio: GenderRatio | null) {
  return ratio?.majorFirst === "MALE" ? "성비 (남 : 여)" : "성비 (여 : 남)"
}
