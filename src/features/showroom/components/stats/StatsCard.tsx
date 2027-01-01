import { cn } from "@/lib/utils"
import type { ReactNode } from "react"

/**
 * 쇼룸 현황 카드(시안 11 R4 `.v3c`) — 제목 14/600 + 오른쪽 회색 보조 · 첫 줄 결론 문장(15/600, 핵심 값만 인디고)
 * · 본문 · 아래 회색 한 줄. 결론 문장은 데이터가 없으면 숨긴다(S7).
 * 2열에 놓이면 `fill`로 높이를 맞추고 아래 한 줄을 바닥에 붙인다(`.two.eq`).
 */
export function StatsCard(props: {
  title: string
  meta?: ReactNode
  lead?: ReactNode
  foot?: ReactNode
  fill?: boolean
  children: ReactNode
}) {
  const { title, meta, lead, foot, fill, children } = props

  return (
    <section
      className={cn(
        "rounded-[8px] border border-sz-n-200 bg-white",
        fill && "flex flex-col"
      )}
    >
      <div className="flex items-center justify-between gap-3 px-5 pt-3.5">
        <h3 className="m-0 text-[14px] font-semibold text-sz-n-900">{title}</h3>
        {meta && <span className="text-[12px] text-sz-n-500">{meta}</span>}
      </div>
      <div className={cn("px-5 pt-3 pb-4", fill && "flex flex-1 flex-col")}>
        {lead && (
          <p className="mt-0 mb-3 text-[15px] leading-[1.45] font-semibold text-sz-n-900 [&_b]:font-semibold [&_b]:text-sz-accent-600">
            {lead}
          </p>
        )}
        {children}
        {foot && (
          <div
            className={cn(
              "text-[11px] leading-[1.5] text-sz-n-500",
              fill ? "mt-auto pt-2.5" : "mt-2.5"
            )}
          >
            {foot}
          </div>
        )}
      </div>
    </section>
  )
}

/** 소제목(연령대 · 성별 · 시 · 도) */
export function StatsSubTitle(props: { children: ReactNode }) {
  return (
    <div className="my-1 text-[12px] font-semibold text-sz-n-600">
      {props.children}
    </div>
  )
}

/** 순위형 가로 막대(`.hb`) — 「미확인」 · 「기타」는 회색 */
export function HorizontalBars(props: {
  rows: Array<{ label: string; ratio: number }>
}) {
  return (
    <div>
      {props.rows.map(row => {
        const muted = row.label === "미확인" || row.label === "기타"
        return (
          <div
            key={row.label}
            className="grid grid-cols-[76px_1fr_40px] items-center gap-2.5 py-[5px] text-[13px]"
          >
            <span className={muted ? "text-sz-n-500" : "text-sz-n-700"}>
              {row.label}
            </span>
            <span className="h-2 overflow-hidden rounded-[4px] bg-sz-n-100">
              <i
                className={cn(
                  "block h-full rounded-[4px]",
                  muted ? "bg-sz-n-300" : "bg-sz-accent-500"
                )}
                style={{ width: `${Math.max(0, Math.min(100, row.ratio))}%` }}
              />
            </span>
            <span
              className={cn(
                "text-right font-medium tabular-nums",
                muted ? "text-sz-n-500" : "text-sz-n-900"
              )}
            >
              {Math.round(row.ratio)}%
            </span>
          </div>
        )
      })}
    </div>
  )
}

/** 합 100% 지표(성별 · 수도권)의 한 줄 누적 막대 + 범례(`.stk` · `.lg`) */
export function StackedBar(props: {
  parts: Array<{ label: string; ratio: number; color: string }>
}) {
  const parts = props.parts.filter(part => part.ratio > 0)
  return (
    <>
      <div className="my-1.5 flex h-2.5 gap-0.5 overflow-hidden rounded-[5px]">
        {parts.map(part => (
          <i
            key={part.label}
            className="block h-full"
            style={{ width: `${part.ratio}%`, background: part.color }}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-3.5 gap-y-1 text-[12px] text-sz-n-700">
        {props.parts.map(part => (
          <span key={part.label} className="inline-flex items-center gap-1.5">
            <i
              className="inline-block size-2 rounded-[2px]"
              style={{ background: part.color }}
            />
            {part.label}{" "}
            <b className="font-semibold text-sz-n-900 tabular-nums">
              {Math.round(part.ratio)}%
            </b>
          </span>
        ))}
      </div>
    </>
  )
}

/** 데이터가 없을 때 카드 가운데 한 줄(S7) */
export function StatsEmptyLine(props: { children: ReactNode }) {
  return (
    <div className="flex flex-1 items-center justify-center py-7 text-center text-[12px] leading-[1.6] text-sz-n-500">
      {props.children}
    </div>
  )
}
