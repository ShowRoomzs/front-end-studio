import type { VisitHeatmap, VisitHeatmapDto } from "@/features/showroom/types"

const WEEKDAYS = [
  ["MONDAY", "월"],
  ["TUESDAY", "화"],
  ["WEDNESDAY", "수"],
  ["THURSDAY", "목"],
  ["FRIDAY", "금"],
  ["SATURDAY", "토"],
  ["SUNDAY", "일"],
] as const

/** 서버는 요일마다 시간대를 주고, 카드는 시간대마다 요일을 그린다 — 줄과 칸을 바꾼다 */
export function toVisitHeatmap(
  dto: VisitHeatmapDto | null | undefined
): VisitHeatmap | null {
  if (!dto) {
    return null
  }
  const visitsOf = new Map(dto.rows.map(row => [row.weekday, row.visits]))
  return {
    days: WEEKDAYS.map(([, label]) => label),
    slots: dto.slots,
    values: dto.slots.map((_, slot) =>
      WEEKDAYS.map(([weekday]) => visitsOf.get(weekday)?.[slot] ?? 0)
    ),
  }
}
