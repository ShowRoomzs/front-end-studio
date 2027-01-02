import type { HomeTodo } from "@/features/home/types"
import { homeTargetPath } from "@/features/home/utils/navigation"
import {
  classifyTodo,
  splitTodoTitle,
  todoDueAt,
  todoKey,
  type TodoGroup,
} from "@/features/home/utils/todo"
import { cn } from "@/lib/utils"
import { useEffect, useRef } from "react"
import { Link } from "react-router-dom"

/** 묶음 순서 · 제목(시안 03 T1) */
const GROUPS: Array<{ key: TodoGroup; label: string }> = [
  { key: "PAYOUT", label: "지급 대기 중" },
  { key: "SOON", label: "내일까지" },
  { key: "WEEK", label: "이번 주" },
  { key: "LATER", label: "다음 주 이후" },
  { key: "NONE", label: "기한 없음" },
]

/** 묶음 안에서도 기한 가까운 순 — 제안서가 붙은 연결 요청은 서버가 맨 뒤에 준다 */
function byDue(a: HomeTodo, b: HomeTodo) {
  return (todoDueAt(a) ?? "~").localeCompare(todoDueAt(b) ?? "~")
}

/**
 * 처리할 일(시안 03 L1) — 오른쪽 340 열의 카드 하나. 묶음 머리 아래 할 일 · 공구명 두 줄, 오른쪽은 기한 글자 하나 + 「›」.
 * 줄 전체가 링크다. 설명은 정지로 막힌 줄에만 이유로 보이고, 그 줄은 링크를 끊는다.
 */
export default function TodoList(props: {
  todos: Array<HomeTodo>
  todayKey: string
  /** 달력에서 누른 기한 — `at`이 바뀔 때마다 그 줄로 스크롤하고 잠깐 강조한다 */
  focus: { key: string; at: number } | null
}) {
  const { todos, todayKey, focus } = props
  const rows = [...todos]
    .sort(byDue)
    .map(todo => ({ todo, ...classifyTodo(todo, todayKey) }))
  const soonCount = rows.filter(row => row.group === "SOON").length

  return (
    <div className="rounded-[8px] border border-sz-n-200 bg-white pt-3.5 pb-2">
      <div className="mb-2 flex items-center justify-between px-4">
        <span className="text-[13px] font-semibold text-sz-n-900">
          처리할 일 <b className="ml-0.5 font-bold">{todos.length}</b>
        </span>
        {soonCount > 0 && (
          <span className="text-[12px] text-sz-n-500">
            내일까지 {soonCount}건
          </span>
        )}
      </div>
      {rows.length === 0 && (
        <p className="mx-3 border-t border-sz-n-100 px-1 pt-5 pb-4 text-[12px] text-sz-n-500">
          지금 처리할 일이 없어요
        </p>
      )}
      {GROUPS.map(group => {
        const items = rows.filter(row => row.group === group.key)
        if (items.length === 0) {
          return null
        }
        return (
          <div key={group.key}>
            <div className="border-t border-sz-n-100 bg-sz-n-50 px-4 py-1.5 text-[11px] font-semibold text-sz-n-500">
              {group.label}
            </div>
            {items.map(({ todo, text, hot }, index) => {
              const key = todoKey(todo)
              return (
                <TodoRow
                  key={key}
                  todo={todo}
                  dueText={text}
                  hot={hot}
                  first={index === 0}
                  focusAt={focus?.key === key ? focus.at : null}
                />
              )
            })}
          </div>
        )
      })}
    </div>
  )
}

/**
 * 정지로 막힌 줄의 이유. 제안 답하기는 서버가 수락만 막아(`extra.acceptBlocked`) `blocked`가 없지만
 * 시안 03 H5는 이 줄도 막힌 줄로 그린다 — 거절은 연결·소통 대화에서 그대로 할 수 있다.
 */
function blockedText(todo: HomeTodo) {
  // 시안 03 H5 — 연결 요청 줄은 「정지 해제 후 수락할 수 있어요」(서버 문장은 「연결 수락은 정지 해제 후 …」)
  if (todo.blocked) {
    return todo.kind === "CONNECTION_REQUESTS"
      ? "정지 해제 후 수락할 수 있어요"
      : todo.blocked.message
  }
  return todo.kind === "PROPOSAL_RESPOND" && todo.extra?.acceptBlocked === true
    ? "정지 해제 후 답할 수 있어요"
    : null
}

function TodoRow(props: {
  todo: HomeTodo
  dueText: string
  hot: boolean
  first: boolean
  focusAt: number | null
}) {
  const { todo, dueText, hot, first, focusAt } = props
  const ref = useRef<HTMLDivElement>(null)
  const path = homeTargetPath(todo.target, todo.extra)
  const blocked = blockedText(todo)
  const locked = blocked !== null
  const { main, sub } = splitTodoTitle(todo)

  useEffect(() => {
    if (focusAt == null || !ref.current) {
      return
    }
    ref.current.scrollIntoView({ block: "nearest", behavior: "smooth" })
    // 목록이 이미 보이는 자리라 스크롤만으로는 어느 줄인지 모른다 — 기한 색으로 한 번 비춘다
    ref.current.animate(
      [
        { backgroundColor: "var(--sz-warning-bg)" },
        { backgroundColor: "transparent" },
      ],
      { duration: 1600, easing: "ease-in" }
    )
    ref.current.querySelector("a")?.focus({ preventScroll: true })
  }, [focusAt])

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
        </div>
        {sub && (
          <div className="mt-0.5 truncate text-[12px] text-sz-n-500">{sub}</div>
        )}
        {blocked && (
          <div className="mt-px text-[11px] break-keep text-sz-n-500">
            {blocked}
          </div>
        )}
      </div>
      <b
        className={cn(
          "text-[12px] whitespace-nowrap tabular-nums",
          hot && !locked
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
          "text-[14px] text-sz-n-400",
          !locked && "group-hover:text-sz-accent-600"
        )}
      >
        ›
      </span>
    </>
  )

  const rowClass =
    "group grid grid-cols-[minmax(0,1fr)_auto_10px] items-center gap-2.5 px-4 py-[11px] text-inherit no-underline"

  return (
    <div ref={ref} className={cn(!first && "border-t border-sz-n-100")}>
      {!path || locked ? (
        <div className={cn(rowClass, "cursor-default")}>{body}</div>
      ) : (
        <Link
          to={path}
          title={todo.actionLabel}
          className={cn(rowClass, "hover:bg-sz-n-50")}
        >
          {body}
        </Link>
      )}
    </div>
  )
}
