import { QUERY_KEYS } from "@/common/constants/queryKeys"
import { notify } from "@/common/lib/notify"
import { openGuide } from "@/common/utils/guide"
import { logout } from "@/common/utils/logout"
import { showroomService } from "@/features/showroom/services/showroomService"
import { cn } from "@/lib/utils"
import { useQuery } from "@tanstack/react-query"
import { useEffect, useRef, type KeyboardEvent } from "react"

/** 시안 `.av` — 사진이 없으면 쇼룸명 첫 글자 + 인디고 원(P3) */
function Avatar(props: { src?: string | null; name: string; large?: boolean }) {
  const { src, name, large = false } = props
  const size = large ? "size-10 text-[15px]" : "size-7 text-[12px]"
  if (src) {
    return (
      <img
        src={src}
        alt="프로필 사진"
        className={cn("shrink-0 rounded-full bg-sz-n-200 object-cover", size)}
      />
    )
  }
  return (
    <span
      role="img"
      aria-label="프로필 사진"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-sz-accent-500 font-semibold text-white",
        size
      )}
    >
      {name.trim().charAt(0) || "S"}
    </span>
  )
}

async function copyText(text: string, done: string) {
  try {
    await navigator.clipboard.writeText(text)
    notify.info(done)
  } catch {
    notify.warning("복사하지 못했어요", {
      message:
        "브라우저가 클립보드 사용을 막았어요. 직접 선택해 복사해 주세요.",
    })
  }
}

/**
 * 탑바 프로필 칩 + 메뉴 — 시안 ui-studio-16 rev.2 · DS v1.4.
 *
 * 칩 = 원형 사진 28 + 쇼룸명 + ▾(테두리 없음 · 올리거나 열리면 연회색). 메뉴 264px:
 * 내 쇼룸 보기 ↗(새 탭) · 쇼룸 링크 복사 · 연결코드 복사(코드 표시) · 사용 가이드 · 로그아웃.
 * 사이드바에 있는 메뉴(쇼룸 관리 · 기본정보 관리)와 운영팀 문의는 중복이라 넣지 않는다.
 * 바깥 클릭 · Esc로 닫히고 ↑↓로 항목을 옮긴다. 알림 드롭다운과 동시에 열리지 않는다(Header가 제어).
 */
export default function ProfileMenu(props: {
  showroomName?: string
  isSuspended: boolean
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { showroomName, isSuspended, open, onOpenChange } = props
  const rootRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  // 부모가 매 렌더 새 함수를 넘겨도 열릴 때 한 번만 포커스를 옮기도록 ref로 든다
  const onOpenChangeRef = useRef(onOpenChange)
  useEffect(() => {
    onOpenChangeRef.current = onOpenChange
  })

  // 쇼룸 관리(11)와 같은 조회 · 같은 캐시 — 사진 · 주소 · 연결코드가 함께 온다
  const { data: profile } = useQuery({
    queryKey: [QUERY_KEYS.SHOWROOM_PROFILE],
    queryFn: showroomService.getProfile,
    staleTime: 5 * 60 * 1000,
  })

  const name = profile?.showroomName ?? showroomName ?? ""

  useEffect(() => {
    if (!open) {
      return
    }
    const handlePointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        onOpenChangeRef.current(false)
      }
    }
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        onOpenChangeRef.current(false)
      }
    }
    document.addEventListener("mousedown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)
    // 열리면 첫 항목에 포커스 — ↑↓ 이동의 시작점
    menuRef.current
      ?.querySelector<HTMLButtonElement>("[role=menuitem]")
      ?.focus()
    return () => {
      document.removeEventListener("mousedown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [open])

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") {
      return
    }
    event.preventDefault()
    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>(
        "[role=menuitem]:not(:disabled)"
      ) ?? []
    )
    const index = items.indexOf(document.activeElement as HTMLButtonElement)
    const next =
      event.key === "ArrowDown"
        ? (index + 1) % items.length
        : (index - 1 + items.length) % items.length
    items[next]?.focus()
  }

  const run = (action: () => void) => () => {
    onOpenChange(false)
    action()
  }

  const itemClass =
    "flex w-full cursor-pointer items-center justify-between px-3.5 py-2 text-left text-[13px] text-sz-n-900 outline-none hover:bg-sz-n-50 focus-visible:bg-sz-n-50 disabled:cursor-default disabled:text-sz-n-400 disabled:hover:bg-transparent"

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => onOpenChange(!open)}
        className={cn(
          "inline-flex h-[34px] cursor-pointer items-center gap-2 rounded-[6px] pl-[3px] pr-1.5 text-[13px] font-medium text-sz-n-900 hover:bg-sz-n-100",
          open && "bg-sz-n-100"
        )}
      >
        <Avatar src={profile?.profileImageUrl} name={name} />
        <span className="max-w-[180px] truncate">{name}</span>
        {isSuspended && (
          // 시안 `.pf .stp` — 정지 중이면 활동명 옆 「정지」
          <span className="rounded-[6px] bg-sz-danger-bg px-1.5 py-px text-[11px] font-semibold text-sz-danger-text">
            정지
          </span>
        )}
        <svg
          viewBox="0 0 12 12"
          aria-hidden
          className={cn(
            "size-3 text-sz-n-400 transition-transform duration-150",
            open && "rotate-180"
          )}
        >
          <path
            d="M3 4.5 6 7.5 9 4.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open && (
        <div
          ref={menuRef}
          role="menu"
          onKeyDown={handleMenuKeyDown}
          className="absolute right-0 top-11 z-40 w-[264px] rounded-[8px] border border-sz-n-200 bg-white py-1.5 text-left shadow-[0_8px_24px_rgba(26,27,31,0.10)]"
        >
          <div className="flex items-center gap-2.5 border-b border-sz-n-100 px-3.5 pb-3 pt-2.5">
            <Avatar src={profile?.profileImageUrl} name={name} large />
            <div className="min-w-0 flex-1">
              <b className="block truncate text-[13px] font-semibold text-sz-n-900">
                {name}
              </b>
              {profile?.showroomUrl && (
                <span
                  title={profile.showroomUrl}
                  className="mt-[3px] block truncate text-[11px] text-sz-n-500"
                >
                  {profile.showroomUrl.replace(/^https?:\/\//, "")}
                </span>
              )}
            </div>
          </div>
          <div className="py-1">
            <button
              type="button"
              role="menuitem"
              disabled={!profile?.showroomUrl}
              onClick={run(() =>
                window.open(profile?.showroomUrl, "_blank", "noopener")
              )}
              className={itemClass}
            >
              내 쇼룸 보기
              <small className="text-[12px] text-sz-n-400">↗</small>
            </button>
            <button
              type="button"
              role="menuitem"
              disabled={!profile?.showroomUrl}
              onClick={run(() =>
                copyText(profile!.showroomUrl, "쇼룸 링크를 복사했어요")
              )}
              className={itemClass}
            >
              쇼룸 링크 복사
            </button>
            <button
              type="button"
              role="menuitem"
              disabled={!profile?.connectionCode}
              onClick={run(() =>
                copyText(profile!.connectionCode, "연결코드를 복사했어요")
              )}
              className={itemClass}
            >
              연결코드 복사
              {profile?.connectionCode && (
                <small className="text-[12px] tracking-[.5px] text-sz-n-500 tabular-nums">
                  {profile.connectionCode}
                </small>
              )}
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={run(openGuide)}
              className={itemClass}
            >
              사용 가이드
            </button>
          </div>
          <div className="border-t border-sz-n-100 py-1">
            <button
              type="button"
              role="menuitem"
              onClick={run(() => void logout())}
              className={cn(itemClass, "text-sz-n-600")}
            >
              로그아웃
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
