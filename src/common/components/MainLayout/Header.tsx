import { HEADER_HEIGHT } from "@/common/components/MainLayout/config"
import ProfileMenu from "@/common/components/MainLayout/ProfileMenu"
import NotificationBell from "@/features/home/components/NotificationBell/NotificationBell"
import { useState } from "react"

interface HeaderProps {
  /** 현재 화면명 (시안 `.crumb`) — GNB 라벨 */
  title?: string
  /** 메뉴 아래 화면명 (시안 `.crumb-s`) — 없으면 crumb는 메뉴 라벨 하나로 끝난다 */
  subtitle?: string | null
  /** 프로필 칩 이름 — 쇼룸 프로필 조회 전에 쓰는 경량 값 */
  showroomName?: string
  isSidebarOpen: boolean
  onToggleSidebar: () => void
  /** 계정 이용 정지(ui-studio-13) — 프로필 칩 활동명 옆 「정지」 */
  isSuspended?: boolean
}

/**
 * 쇼룸 스튜디오 탑바 — 시안 `.top`. 사이드바 **우측에만** 걸친다(높이 56px).
 * 로고는 여기가 아니라 사이드바 상단(`.side-brand`)에 있다.
 *
 * 오른쪽 묶음(DS v1.4) = 알림 벨 · 세로선 · 프로필 칩을 **한 컨테이너**로 오른쪽 끝에 붙인다.
 * 로그아웃은 프로필 메뉴 안으로 옮겼다(ui-studio-16). 벨과 프로필 메뉴는 하나만 열린다.
 */
export default function Header(props: HeaderProps) {
  const {
    title,
    subtitle,
    showroomName,
    isSidebarOpen,
    onToggleSidebar,
    isSuspended = false,
  } = props
  const [openMenu, setOpenMenu] = useState<"bell" | "profile" | null>(null)

  return (
    <header
      className="flex shrink-0 items-center justify-between gap-3 border-b border-sz-n-200 bg-white px-6"
      style={{ height: `${HEADER_HEIGHT}px` }}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="-ml-2 shrink-0 cursor-pointer rounded-[6px] p-1.5 text-sz-n-500 transition-colors hover:bg-sz-n-100 hover:text-sz-n-700"
          aria-label={isSidebarOpen ? "사이드바 접기" : "사이드바 펼치기"}
        >
          <svg
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 6h16M4 12h16M4 18h16"
            />
          </svg>
        </button>

        {/* 시안 `.crumb` — 16px/600 */}
        <div className="min-w-0 truncate text-[16px] font-semibold text-sz-n-900">
          {title}
          {subtitle && (
            // 시안 `.crumb .c-sub` — 12px/400 --n-500 · 「/ 계약서」
            <span className="ml-1.5 text-[12px] font-normal text-sz-n-500">
              / {subtitle}
            </span>
          )}
        </div>
      </div>

      {/* 시안 `.sz-tr` — 벨 · 세로선 · 프로필 간격 14px */}
      <div className="relative flex shrink-0 items-center gap-3.5">
        <NotificationBell
          open={openMenu === "bell"}
          onOpenChange={open => setOpenMenu(open ? "bell" : null)}
        />
        <span aria-hidden className="h-[18px] w-px bg-sz-n-200" />
        <ProfileMenu
          showroomName={showroomName}
          isSuspended={isSuspended}
          open={openMenu === "profile"}
          onOpenChange={open => setOpenMenu(open ? "profile" : null)}
        />
      </div>
    </header>
  )
}
