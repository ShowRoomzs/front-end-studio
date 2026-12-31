import { useNow } from "@/features/home/hooks/useNow"
import {
  useGetNotifications,
  useGetNotificationSummary,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
} from "@/features/home/hooks/useNotifications"
import type { NotificationItem } from "@/features/home/types"
import { formatRelative } from "@/features/home/utils/date"
import { notificationDestination } from "@/features/home/utils/navigation"
import { cn } from "@/lib/utils"
import { Bell } from "lucide-react"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { useNavigate } from "react-router-dom"

/** 분류 그림(시안 03 H1a `.nd-ic`) — 서버 분류 태그(계약 · 공구 · 연결 · 정산) */
const CATEGORY_ICON: Record<string, ReactNode> = {
  계약: (
    <>
      <path d="M7 3h7l4 4v14H7z" />
      <path d="M14 3v4h4M10 12h5M10 16h5" />
    </>
  ),
  공구: (
    <>
      <path d="M5 8h14l-1 12H6z" />
      <path d="M9 8a3 3 0 0 1 6 0" />
    </>
  ),
  연결: (
    <>
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
      <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
    </>
  ),
  정산: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M8.5 9l1.8 6 1.7-4.5 1.7 4.5 1.8-6M8 12h8" />
    </>
  ),
}

/** 제목 안의 `emphasis`(상대 이름 · 공구명 · 금액)만 굵게 — 시안 `.nd-tt b` */
function Title(props: { item: NotificationItem }) {
  const { title, emphasis, read } = props.item
  const index = emphasis ? title.indexOf(emphasis) : -1
  if (index < 0 || !emphasis) return title
  return (
    <>
      {title.slice(0, index)}
      <b
        className={
          read ? "font-medium text-sz-n-700" : "font-semibold text-sz-n-900"
        }
      >
        {emphasis}
      </b>
      {title.slice(index + emphasis.length)}
    </>
  )
}

function Row(props: {
  item: NotificationItem
  now: number
  onSelect: (item: NotificationItem) => void
}) {
  const { item, now, onSelect } = props

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      className="flex w-full cursor-pointer items-start gap-3 rounded-[8px] p-2.5 text-left hover:bg-sz-n-50"
    >
      <span
        title={item.category}
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full",
          item.read
            ? "bg-sz-n-100 text-sz-n-600"
            : "bg-sz-accent-50 text-sz-accent-600"
        )}
      >
        <svg
          viewBox="0 0 24 24"
          className="size-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          {CATEGORY_ICON[item.category] ?? CATEGORY_ICON.연결}
        </svg>
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span
          className={cn(
            "text-[12px] leading-[1.45]",
            item.read ? "text-sz-n-600" : "text-sz-n-700"
          )}
        >
          <Title item={item} />
        </span>
        {item.body && (
          <span className="mt-px truncate text-[11px] text-sz-n-500">
            {item.body}
          </span>
        )}
      </span>
      <span className="flex shrink-0 flex-col items-end gap-2 pt-0.5">
        <span className="whitespace-nowrap text-[10px] tabular-nums text-sz-n-500">
          {formatRelative(item.createdAt, now)}
        </span>
        {!item.read && (
          <span
            role="img"
            aria-label="안 읽음"
            className="size-[7px] rounded-full bg-sz-accent-500"
          />
        )}
      </span>
    </button>
  )
}

/**
 * 탑바 알림 종 + 드롭다운 — 시안 ui-studio-16 rev.2 · DS v1.4(모든 페이지 공통 · 프로필 칩 왼쪽).
 *
 * - 테두리 없는 34px 버튼 · 안 읽은 알림이 있으면 숫자 없이 8px 빨간 점(흰 테두리 2px) · 60초 폴링
 * - 프로필 메뉴와 동시에 열리지 않는다 — 셸 Header가 `open` · `onOpenChange`로 둘 중 하나만 연다
 * - 목록은 열 때 부른다 — 최근 30일(서버 보관 기간) · 전체 목록 화면 없음(MVP)
 * - 항목을 누르면 읽음 처리하고 그 건의 상세로 이동한다(알림 안에 버튼 없음)
 * - [모두 읽음]은 배지만 지운다(목록은 남는다)
 *
 * `open`을 주지 않으면 혼자 열고 닫는다.
 */
export default function NotificationBell(props: {
  className?: string
  open?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  const { className, open, onOpenChange } = props
  const [ownOpen, setOwnOpen] = useState(false)
  const isOpen = open ?? ownOpen
  const setIsOpen = (next: boolean | ((prev: boolean) => boolean)) => {
    const value = typeof next === "function" ? next(isOpen) : next
    if (open === undefined) {
      setOwnOpen(value)
    }
    onOpenChange?.(value)
  }
  // 바깥 클릭 · Esc 처리는 열릴 때 한 번만 건다 — 최신 setIsOpen은 ref로 읽는다
  const setIsOpenRef = useRef(setIsOpen)
  useEffect(() => {
    setIsOpenRef.current = setIsOpen
  })
  const rootRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const now = useNow()

  const { data: summary, refetch: refetchSummary } = useGetNotificationSummary()
  const list = useGetNotifications(isOpen)
  const { mutate: markRead } = useMarkNotificationRead()
  const { mutate: markAllRead, isPending: isMarkingAll } =
    useMarkAllNotificationsRead()

  // 탑바는 숫자 없이 빨간 점 — 서버의 존재 여부(hasUnread · 12-09 2-4)만 쓴다
  const hasUnreadBadge = summary?.hasUnread ?? false
  const items = list.data?.content ?? []

  useEffect(() => {
    if (!isOpen) {
      return
    }
    const handlePointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setIsOpenRef.current(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpenRef.current(false)
      }
    }
    document.addEventListener("mousedown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [isOpen])

  const toggle = () => {
    if (!isOpen) {
      // 열 때 배지도 맞춘다 — 폴링 사이에 온 알림이 목록에만 보이지 않게
      void refetchSummary()
    }
    setIsOpen(open => !open)
  }

  const handleSelect = (item: NotificationItem) => {
    if (!item.read) {
      markRead(item.notificationId)
    }
    const destination = notificationDestination(item.target)
    if (destination) {
      setIsOpen(false)
      navigate(destination.path)
    }
  }

  const hasUnread = hasUnreadBadge || items.some(item => !item.read)

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        type="button"
        onClick={toggle}
        aria-label={hasUnreadBadge ? "새 알림 있음" : "알림"}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className={cn(
          "relative flex size-[34px] cursor-pointer items-center justify-center rounded-[6px] text-sz-n-600 hover:bg-sz-n-100 hover:text-sz-n-900",
          isOpen && "bg-sz-n-100 text-sz-n-900"
        )}
      >
        <Bell className="size-[18px]" strokeWidth={1.8} aria-hidden />
        {hasUnreadBadge && (
          <span
            aria-hidden
            className="absolute right-[7px] top-1.5 size-2 rounded-full bg-sz-danger-text shadow-[0_0_0_2px_#fff]"
          />
        )}
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="알림"
          className="absolute right-0 top-[calc(100%+10px)] z-40 w-[380px] rounded-[10px] border border-sz-n-200 bg-white text-left shadow-[0_8px_24px_rgba(26,27,31,0.12),0_2px_6px_rgba(26,27,31,0.08)]"
        >
          <div className="flex items-center gap-2 px-4 pb-2.5 pt-3.5 text-[13px] font-semibold text-sz-n-900">
            알림
            {!!summary?.unreadCount && (
              <span className="text-[11px] text-sz-accent-600">
                안 읽음 {summary.unreadCount}
              </span>
            )}
            <button
              type="button"
              onClick={() => markAllRead()}
              disabled={!hasUnread || isMarkingAll}
              className="ml-auto cursor-pointer text-[11px] font-normal text-sz-n-500 hover:text-sz-n-900 hover:underline disabled:cursor-default disabled:text-sz-n-400 disabled:no-underline"
            >
              모두 읽음
            </button>
          </div>

          {/* 시안 H1a — 8건이 한눈에 보이는 높이. 낮은 창에서는 화면 안에 맞춘다 */}
          <div className="max-h-[min(460px,calc(100vh-170px))] overflow-y-auto px-1.5 pb-1.5">
            {list.isPending ? (
              <div className="px-3.5 py-6 text-center text-[12px] text-sz-n-500">
                불러오는 중…
              </div>
            ) : list.isError ? (
              <div className="px-3.5 py-6 text-center text-[12px] text-sz-n-500">
                알림을 불러오지 못했어요
              </div>
            ) : items.length === 0 ? (
              <div className="px-3.5 py-6 text-center text-[12px] text-sz-n-500">
                최근 30일 동안 받은 알림이 없어요
              </div>
            ) : (
              items.map(item => (
                <Row
                  key={item.notificationId}
                  item={item}
                  now={now}
                  onSelect={handleSelect}
                />
              ))
            )}
          </div>

          <div className="border-t border-sz-n-100 px-4 py-2.5 text-center text-[10px] text-sz-n-500">
            최근 30일 알림까지 보여요
          </div>
        </div>
      )}
    </div>
  )
}
