import { DS_SELECT_CLASS } from "@/common/styles/formControls"
import {
  SELECT_CHEVRON_STYLE,
  STATS_PERIOD_OPTIONS,
} from "@/features/showroom/constants/params"
import type { StatsPeriod } from "@/features/showroom/types"
import { cn } from "@/lib/utils"

export type ShowroomTab = "profile" | "stats"

/** 탭 순서 현황 → 프로필(시안 11 · 2026.12.08) — 사이드바 「쇼룸 관리」는 현황 탭이 기본으로 열린다 */
const TABS: Array<{ value: ShowroomTab; label: string }> = [
  { value: "stats", label: "쇼룸 현황" },
  { value: "profile", label: "쇼룸 프로필" },
]

interface ShowroomTabsProps {
  tab: ShowroomTab
  onTabChange: (tab: ShowroomTab) => void
  period: StatsPeriod
  onPeriodChange: (period: StatsPeriod) => void
}

/**
 * 탭 2종(밑줄 · 배타적 단일선택) + 우측 기간 셀렉트.
 *
 * 기간 셀렉트는 시안에서 페이지 헤더(H1 우측)에 있지만, 스튜디오 셸이 H1을 직접
 * 그려서 화면이 그 자리에 손댈 수 없다. 시안 CSS의 `.tabs .period{margin-left:auto}`가
 * 같은 배치를 이미 예비해 둔 자리라 여기에 붙인다.
 *
 * 기간은 **쇼룸 현황 탭에서만** 의미가 있어 프로필 탭에서는 렌더링하지 않는다 —
 * 프로필에 아무 영향이 없는 컨트롤이 떠 있으면 무엇에 걸리는 값인지 알 수 없다.
 */
export default function ShowroomTabs(props: ShowroomTabsProps) {
  const { tab, onTabChange, period, onPeriodChange } = props

  return (
    <div className="mb-4 flex shrink-0 items-center border-b border-sz-n-200">
      {TABS.map(item => {
        const isActive = tab === item.value

        return (
          <button
            key={item.value}
            type="button"
            onClick={() => onTabChange(item.value)}
            className={cn(
              "mr-4 border-b-2 px-1 py-2 text-[12px]",
              isActive
                ? "border-sz-accent-500 font-medium text-sz-accent-500"
                : "border-transparent text-sz-n-500 hover:text-sz-n-700"
            )}
          >
            {item.label}
          </button>
        )
      })}

      {tab === "stats" && (
        <select
          aria-label="조회 기간"
          value={period}
          onChange={event => onPeriodChange(event.target.value as StatsPeriod)}
          style={SELECT_CHEVRON_STYLE}
          className={cn(DS_SELECT_CLASS, "mb-1.5 ml-auto")}
        >
          {STATS_PERIOD_OPTIONS.map(option => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </div>
  )
}
