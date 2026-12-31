import StatusBadge from "@/common/components/StatusBadge/StatusBadge"
import { PERFORMANCE_TONE_VARIANT } from "@/features/performance/constants/params"
import type { PerformanceTone } from "@/features/performance/types"
import { cn } from "@/lib/utils"
import type { ReactNode } from "react"
import { LIST_TD_CLASS, LIST_TH_CLASS } from "@/common/styles/table"

/*
  ui-studio-09 목록 공용 원자 — 시안 `.page-h` · `.kpi .k` · 표 칸. 상세(P3)는 공용 K3(DetailLayout)를 쓴다.
  값(크기 · 색 · 간격)은 시안 CSS 그대로다.
*/

/**
 * 화면 루트 — 시안 body `line-height:1.6`(셸 기본 1.5면 카드 · 표 행마다 1~2px씩 줄어든다 — 정산 관리와 같은 판단).
 */
export const PERFORMANCE_PAGE_CLASS = "leading-[1.6]"

/** 시안 `thead td` · `tbody td` */
export const TH_CLASS = LIST_TH_CLASS
export const TD_CLASS = cn("border-t border-sz-n-100", LIST_TD_CLASS)
export const TD_NUM = cn(TD_CLASS, "text-center tabular-nums")

/** 시안 `.page-h` — 셸 H1 대신 화면이 제목 · 설명을 그린다 */
export function PageHeader(props: {
  title: string
  description: ReactNode
  right?: ReactNode
}) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[20px] font-semibold text-sz-n-900">
          {props.title}
        </h1>
        <div className="mt-0.5 text-[12px] text-sz-n-600">
          {props.description}
        </div>
      </div>
      {props.right}
    </div>
  )
}

export function ToneBadge(props: {
  tone: PerformanceTone
  children: ReactNode
  className?: string
}) {
  return (
    <span className={props.className}>
      <StatusBadge variant={PERFORMANCE_TONE_VARIANT[props.tone]}>
        {props.children}
      </StatusBadge>
    </span>
  )
}

/** KPI 숫자 옆 단위 — 시안 `<span style="font-size:12px;font-weight:400"> 원</span>` */
export function Unit({ children }: { children: ReactNode }) {
  return <span className="text-[12px] font-normal"> {children}</span>
}

/** 시안 `.kpi .k` — `hi`는 화면의 주인공 카드(인디고 바탕) */
export function KpiTile(props: {
  label: string
  value: ReactNode
  sub: ReactNode
  hi?: boolean
  dim?: boolean
}) {
  const { label, value, sub, hi = false, dim = false } = props
  return (
    <div
      className={cn(
        "min-w-0 rounded-[6px] border px-3.5 py-3",
        hi ? "border-sz-accent-100 bg-sz-accent-50" : "border-sz-n-200 bg-white"
      )}
    >
      <div
        className={cn(
          "text-[11px]",
          hi ? "text-sz-accent-600" : "text-sz-n-600"
        )}
      >
        {label}
      </div>
      <div
        className={cn(
          "mt-1.5 text-[19px] font-semibold leading-[1.2] tabular-nums",
          dim ? "text-sz-n-500" : hi ? "text-sz-accent-600" : "text-sz-n-900"
        )}
      >
        {value}
      </div>
      <div className="mt-[5px] text-[11px] tabular-nums text-sz-n-500">
        {sub}
      </div>
    </div>
  )
}

/** 시안 `.tip b` 등 본문 강조 */
export function B({ children }: { children: ReactNode }) {
  return <b className="font-semibold">{children}</b>
}
