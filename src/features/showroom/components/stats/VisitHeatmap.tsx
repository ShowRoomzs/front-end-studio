import type { VisitHeatmap as VisitHeatmapData } from "@/features/showroom/types"

/**
 * 방문 많은 시간대(시안 11 R4 `.hm`) — 요일 7 × 시간대 7, 칸 진하기 = 방문 수(최댓값 대비).
 * 색은 인디고 한 가지에 불투명도만 바꾼다.
 */
export default function VisitHeatmap(props: { data: VisitHeatmapData }) {
  const { days, slots, values } = props.data
  const max = Math.max(1, ...values.flat())

  return (
    <>
      <div
        className="grid gap-[3px] text-[11px] text-sz-n-500"
        style={{ gridTemplateColumns: `34px repeat(${days.length}, 1fr)` }}
        role="table"
        aria-label="요일 × 시간대 방문 수"
      >
        <span />
        {days.map(day => (
          <span key={day} className="pb-0.5 text-center">
            {day}
          </span>
        ))}
        {slots.map((slot, slotIndex) => (
          <div key={slot} className="contents" role="row">
            <span className="flex items-center">{slot}</span>
            {days.map((day, dayIndex) => {
              const value = values[slotIndex]?.[dayIndex] ?? 0
              return (
                <span
                  key={day}
                  role="cell"
                  title={`${day} ${slot}시 · ${value.toLocaleString("ko-KR")}`}
                  className="h-[34px] rounded-[3px] bg-sz-accent-500"
                  style={{ opacity: Math.max(0.06, value / max) }}
                />
              )
            })}
          </div>
        ))}
      </div>
      <div className="mt-2.5 flex items-center justify-end gap-1.5 text-[11px] text-sz-n-500">
        적음
        {[0.1, 0.35, 0.6, 0.9].map(opacity => (
          <i
            key={opacity}
            className="inline-block h-2.5 w-3.5 rounded-[2px] bg-sz-accent-500"
            style={{ opacity }}
          />
        ))}
        많음
      </div>
    </>
  )
}
