import { cn } from "@/lib/utils"

/**
 * 페이지 안 개수 표시 — DS v1.4 「2. 색 사용」.
 *
 * 빨강은 알림 벨 점 · 오류 문구 · 정지 배너에만 쓴다(사이드바 배지는 회색 · 1220 Z-10). 페이지 안에서는 파랑이다.
 */

/**
 * 안 읽음 수 — 16px 원 · accent-500 · 흰 숫자 · line-height 16px로 숫자 정가운데.
 * 0이면 그리지 않는다. 99를 넘으면 「99+」.
 *
 * ```tsx
 * <UnreadBadge count={thread.unreadCount} />
 * ```
 */
export function UnreadBadge(props: { count: number; className?: string }) {
  const { count, className } = props
  if (count <= 0) {
    return null
  }
  return (
    <span
      aria-label={`안 읽음 ${count}건`}
      className={cn(
        "inline-block h-4 min-w-4 shrink-0 rounded-full bg-sz-accent-500 px-1 text-center text-[10px] font-semibold leading-4 tabular-nums text-white",
        className
      )}
    >
      {count > 99 ? "99+" : count}
    </span>
  )
}

/**
 * 탭 옆 개수 — 배지 없이 파란 숫자만. 숫자는 절대 위치라 자릿수가 바뀌어도 탭 글자가 움직이지 않는다.
 * 탭 버튼(`relative`) 안, 글자 뒤에 둔다. 0이면 그리지 않는다.
 *
 * ```tsx
 * <button className="relative pr-4">요청함<TabCount count={3} /></button>
 * ```
 */
export function TabCount(props: { count: number; className?: string }) {
  const { count, className } = props
  if (count <= 0) {
    return null
  }
  return (
    <span
      className={cn(
        "absolute top-1/2 ml-1 -translate-y-1/2 text-[12px] font-semibold leading-none tabular-nums text-sz-accent-500",
        className
      )}
    >
      {count > 99 ? "99+" : count}
    </span>
  )
}
