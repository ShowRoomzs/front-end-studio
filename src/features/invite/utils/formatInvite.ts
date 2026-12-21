import dayjs from "dayjs"

/** 브랜드명 + 주격 조사 — 받침이 있으면 「이」, 없으면 「가」(한글이 아니면 「가」) */
export function withSubjectParticle(name: string): string {
  const last = name.trim().charCodeAt(name.trim().length - 1)
  const isHangul = last >= 0xac00 && last <= 0xd7a3
  const hasFinal = isHangul && (last - 0xac00) % 28 !== 0
  return `${name}${hasFinal ? "이" : "가"}`
}

/** 회신 기한(날짜만 · KST) → 「12.29」 — 시안 「12.29까지 회신」 */
export function formatInviteDate(date: string): string {
  const parsed = dayjs(date)
  return parsed.isValid() ? parsed.format("MM.DD") : date
}
