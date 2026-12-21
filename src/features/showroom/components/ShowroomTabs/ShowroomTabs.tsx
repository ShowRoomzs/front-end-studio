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
}

/**
 * 탭 2종(밑줄 · 배타적 단일선택).
 *
 * 기간 셀렉트는 시안 11 rev.3대로 제목 줄 [사용 가이드] 오른쪽에 있다(`ShowroomManagementPage`).
 */
export default function ShowroomTabs(props: ShowroomTabsProps) {
  const { tab, onTabChange } = props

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
    </div>
  )
}
