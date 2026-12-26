import { Link, useNavigate } from "react-router-dom"
import TaskRow from "@/features/home/components/TaskRow"
import type { HomeTodo, HomeUpcoming } from "@/features/home/types"
import {
  daysUntil,
  formatDDay,
  formatDueText,
  formatMonthDay,
} from "@/features/home/utils/date"
import { homeTargetPath } from "@/features/home/utils/navigation"
import { cn } from "@/lib/utils"

type TodoGroup = "SOON" | "WEEK" | "LATER" | "NONE"

/** 묶음 순서 · 제목(시안 03 rev.5 T1 · 2026.12.09 회색 머리) */
const GROUPS: Array<{ key: TodoGroup; label: string }> = [
  { key: "SOON", label: "내일까지" },
  { key: "WEEK", label: "이번 주" },
  { key: "LATER", label: "다음 주 이후" },
  { key: "NONE", label: "기한 없음" },
]

/**
 * 할 일 한 줄의 묶음 · 기한 글자.
 * - 세금계산서 발행은 기한이 없지만 안 하면 지급이 안 되므로 맨 위 묶음(서버 칩 「지급 대기」 그대로)
 * - 기한 있는 일: 내일까지(지난 기한 포함) · 7일 안 · 그 뒤 — 글자는 「내일 18:00」 · 「08.24(월) 09:00」
 * - 체결 보류 중이면 기한이 멈춰 있다 — 서버 칩 「보류 중」을 기한 없음 묶음에
 * - 기한 없는 일(연결 요청 · 노출 중지 게시물 수정)은 「기한 없음」
 */
function classify(todo: HomeTodo, todayKey: string) {
  if (todo.kind === "TAX_INVOICE_ISSUE") {
    return {
      group: "SOON" as const,
      text: todo.dueLabel ?? "지급 대기",
      hot: true,
    }
  }
  if (todo.dueAt && todo.dueLabel !== "보류 중") {
    const days = daysUntil(todo.dueAt, todayKey)
    const group: TodoGroup = days <= 1 ? "SOON" : days <= 7 ? "WEEK" : "LATER"
    return { group, text: formatDueText(todo.dueAt, todayKey), hot: days <= 1 }
  }
  return {
    group: "NONE" as const,
    text: todo.dueLabel === "보류 중" ? "보류 중" : "기한 없음",
    hot: false,
  }
}

/** 「계약 서명 · 밤 리페어 크림 공구」 → 할 일 + 공구명 두 단계 글자 */
function splitTitle(title: string) {
  const index = title.indexOf(" · ")
  return index < 0
    ? { main: title, sub: null }
    : { main: title.slice(0, index), sub: title.slice(index + 3) }
}

/**
 * 처리할 일(시안 03 · 2026.12.09) — 카드 하나 안의 목록, 「내일까지 · 이번 주 · 다음 주 이후 · 기한 없음」 묶음.
 * 항목 아이콘 · D-N 칩 없음 · 오른쪽은 기한 글자 하나(내일까지만 경고색) + 「›」 · 줄 전체가 링크.
 * 정지로 막힌 줄은 링크를 끊고 이유 한 줄을 보인다.
 */
export function TodoList(props: {
  todos: Array<HomeTodo>
  todayKey: string
  /** 정지 중 안내 한 줄 */
  notice?: string | null
}) {
  const { todos, todayKey, notice } = props
  const rows = todos.map((todo, index) => ({
    todo,
    index,
    ...classify(todo, todayKey),
  }))
  const soonCount = rows.filter(row => row.group === "SOON").length

  return (
    <div className="rounded-[8px] border border-sz-n-200 bg-white pb-1">
      <div className="flex items-center justify-between px-4 pt-3.5 pb-2.5">
        <span className="text-[13px] font-semibold text-sz-n-900">
          처리할 일 <b className="ml-0.5 text-sz-n-900">{todos.length}</b>
        </span>
        {soonCount > 0 && (
          <span className="text-[12px] text-sz-n-500">
            내일까지 {soonCount}건
          </span>
        )}
      </div>
      {notice && (
        <p className="px-4 pb-2.5 text-[12px] text-sz-n-500">{notice}</p>
      )}
      {GROUPS.map(group => {
        const items = rows.filter(row => row.group === group.key)
        if (items.length === 0) {
          return null
        }
        return (
          <div key={group.key}>
            <div className="border-t border-sz-n-100 bg-sz-n-50 px-4 py-1.5 text-[12px] text-sz-n-500">
              {group.label}
            </div>
            {items.map(({ todo, index, text, hot }, position) => (
              <TodoRow
                key={`${todo.kind}-${todo.target.id ?? index}-${String(todo.extra?.proposalSendId ?? "")}`}
                todo={todo}
                dueText={text}
                hot={hot}
                first={position === 0}
              />
            ))}
          </div>
        )
      })}
    </div>
  )
}

function TodoRow(props: {
  todo: HomeTodo
  dueText: string
  hot: boolean
  first: boolean
}) {
  const { todo, dueText, hot, first } = props
  const path = homeTargetPath(todo.target, todo.extra)
  const locked = todo.blocked != null
  const { main, sub } = splitTitle(todo.title)

  const body = (
    <>
      <div className="min-w-0">
        <div
          className={cn(
            "truncate text-[13px] font-semibold",
            locked ? "text-sz-n-500" : "text-sz-n-900"
          )}
        >
          {main}
          {sub && (
            <span className="ml-2 text-[12px] font-normal text-sz-n-500">
              {sub}
            </span>
          )}
        </div>
        <div className="mt-px truncate text-[12px] text-sz-n-600">
          {todo.blocked ? todo.blocked.message : todo.description}
        </div>
      </div>
      <b
        className={cn(
          "text-[12px] whitespace-nowrap tabular-nums",
          locked
            ? "font-medium text-sz-n-400"
            : hot
              ? "font-semibold text-sz-warning-text"
              : dueText === "기한 없음"
                ? "font-medium text-sz-n-400"
                : "font-medium text-sz-n-600"
        )}
      >
        {dueText}
      </b>
      <span
        aria-hidden
        className={cn(
          "text-[14px] text-sz-n-400 group-hover:text-sz-n-700",
          locked && "invisible"
        )}
      >
        ›
      </span>
    </>
  )

  const rowClass = cn(
    "group grid grid-cols-[minmax(0,1fr)_auto_10px] items-center gap-3.5 px-4 py-[11px] text-inherit no-underline",
    !first && "border-t border-sz-n-100"
  )

  if (!path || locked) {
    return <div className={cn(rowClass, "cursor-default")}>{body}</div>
  }
  return (
    <Link
      to={path}
      title={todo.actionLabel}
      className={cn(rowClass, "hover:bg-sz-n-50")}
    >
      {body}
    </Link>
  )
}

/** H2 오픈 카드 문구 — 서버가 게시물 상태를 함께 내려 FE 가 고른다(1017 설계서 5-1 · 시안 H2) */
function upcomingDescription(item: HomeUpcoming) {
  if (item.kind === "GROUP_BUY_OPEN") {
    if (item.postStatus === "SCHEDULED") {
      return "게시물 승인 완료 · 오픈 대기"
    }
    if (item.postStatus === "PENDING_APPROVAL") {
      return "운영자가 게시물을 검토하고 있어요"
    }
  }
  return item.description
}

/** H2 다가오는 일정 — 버튼 없는 회색 카드(시안은 보조 버튼 「공구 보기」) */
export function UpcomingList(props: {
  items: Array<HomeUpcoming>
  todayKey: string
}) {
  const { items, todayKey } = props
  const navigate = useNavigate()

  return (
    <div className="mt-4 flex flex-col gap-2.5">
      {items.map(item => {
        const path = homeTargetPath(item.target)
        return (
          <TaskRow
            key={`${item.kind}-${item.target.id}-${item.date}`}
            lead={formatDDay(daysUntil(item.date, todayKey))}
            leadSub={formatMonthDay(item.date)}
            muted
            title={item.title}
            description={upcomingDescription(item)}
            actionLabel="공구 보기"
            secondary
            disabled={!path}
            onAction={() => path && navigate(path)}
          />
        )
      })}
    </div>
  )
}
