import { HEADER_HEIGHT } from "@/common/components/MainLayout/config"
import ProfileMenu from "@/common/components/MainLayout/ProfileMenu"
import NotificationBell from "@/features/home/components/NotificationBell/NotificationBell"
import { useState } from "react"

interface HeaderProps {
  /** 현재 화면명 (시안 `.crumb`) — GNB 라벨 */
  title?: string
  /** 메뉴 아래 화면명 (시안 `.crumb-s`) — 없으면 crumb는 메뉴 라벨 하나로 끝난다 */
  subtitle?: string | null
  /** 하위 이름을 「메뉴 › 이름」으로 같은 굵기로 잇는다(시안 09 성과 상세) */
  isCrumbPath?: boolean
  /** 메뉴와 하위 이름 사이 기호 — 시안 08 게시물만 「›」 */
  separator?: "/" | "›"
  /** 프로필 칩 이름 — 쇼룸 프로필 조회 전에 쓰는 경량 값 */
  showroomName?: string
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
    isCrumbPath = false,
    separator = "/",
    showroomName,
    isSuspended = false,
  } = props
  const [openMenu, setOpenMenu] = useState<"bell" | "profile" | null>(null)

  return (
    <header
      className="flex shrink-0 items-center justify-between gap-3 border-b border-sz-n-200 bg-white px-6"
      style={{ height: `${HEADER_HEIGHT}px` }}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        {/* 시안 `.crumb` — 16px/600 */}
        <div className="min-w-0 truncate text-[16px] font-semibold text-sz-n-900">
          {title}
          {subtitle && isCrumbPath && ` › ${subtitle}`}
          {subtitle && !isCrumbPath && (
            // 시안 `.crumb .c-sub` — 12px/400 --n-500 · 「/ 계약서」
            <span className="ml-1.5 text-[12px] font-normal text-sz-n-500">
              {separator} {subtitle}
            </span>
          )}
        </div>
      </div>

      {/* 시안 `.sz-tr` — 벨 · 세로선 · 프로필 간격 14px */}
      <div className="relative flex shrink-0 items-center gap-3.5">
        {/* 시안 03 H1a — 알림 창은 종이 아니라 머리말 오른쪽 끝에 맞춘다 */}
        <NotificationBell
          className="static"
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
