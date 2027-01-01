import dayjs from "dayjs"
import type { HomeTodo, HomeTodoKind } from "@/features/home/types"
import {
  dateKey,
  daysUntil,
  formatDueText,
  formatKstWeekdayDate,
  formatKstWeekdayTime,
} from "@/features/home/utils/date"

export type TodoGroup = "PAYOUT" | "SOON" | "WEEK" | "LATER" | "NONE"

/** 달력 칩에 쓰는 짧은 할 일 이름(시안 03 「연장 응답」 · 「게시물 재등록」) */
export const TODO_CHIP_LABEL: Record<HomeTodoKind, string> = {
  TAX_INVOICE_ISSUE: "증빙 발행",
  CONTRACT_SIGN: "계약 서명",
  EXTENSION_RESPOND: "연장 응답",
  SETTLEMENT_ADJUSTMENT_RESPOND: "조정 응답",
  GROUP_BUY_POST_WRITE: "게시물 작성",
  GROUP_BUY_POST_RESUBMIT: "게시물 재등록",
  GROUP_BUY_POST_HIDDEN_FIX: "게시물 수정",
  PROPOSAL_RESPOND: "제안 답하기",
  CONNECTION_REQUESTS: "연결 요청",
}

/** 목록 줄 · 달력 칩을 잇는 키 */
export function todoKey(todo: HomeTodo): string {
  return [
    todo.kind,
    todo.target.id ?? "",
    todo.extra?.proposalSendId ?? todo.extra?.adjustmentId ?? "",
  ].join("-")
}

/**
 * 할 일의 기한 — 목록과 달력이 같은 값을 쓴다.
 * - 체결 보류 중이면 기한이 멈춰 있다(서버 칩 「보류 중」) → 없음
 * - 제안서가 붙은 연결 요청은 서버가 `dueAt`을 비우고 가장 이른 회신 기한을 `extra`로 준다
 */
export function todoDueAt(todo: HomeTodo): string | null {
  if (todo.dueLabel === "보류 중") {
    return null
  }
  if (todo.dueAt) {
    return todo.dueAt
  }
  const reply = todo.extra?.earliestProposalDeadlineAt
  return typeof reply === "string" ? reply : null
}

/** 회신 기한은 날짜로만 말한다 — 「08.23(일)까지」(시각 없음) */
export function isDateOnlyDue(todo: HomeTodo): boolean {
  return todo.kind === "PROPOSAL_RESPOND" || todo.kind === "CONNECTION_REQUESTS"
}

/** 이번 주 일요일(월요일 시작 주) — 「이번 주」 묶음의 끝 */
function endOfThisWeek(todayKey: string): string {
  const today = dayjs(todayKey)
  return today.add((7 - today.day()) % 7, "day").format("YYYY-MM-DD")
}

/**
 * 할 일 한 줄의 묶음 · 기한 글자(시안 03 rev.9).
 * - 세금계산서 발행은 기한이 없지만 안 하면 지급이 안 되므로 맨 위 「지급 대기 중」 — 오른쪽은 정산이 확정된 시각
 * - 기한 있는 일: 내일까지(지난 기한 포함) · 이번 주(일요일까지) · 그 뒤
 * - 현금영수증은 서버 칩(「12.05까지」 · 「지급 완료」)을 그대로 쓴다
 */
export function classifyTodo(
  todo: HomeTodo,
  todayKey: string
): { group: TodoGroup; text: string; hot: boolean } {
  if (todo.kind === "TAX_INVOICE_ISSUE" && todo.dueLabel === "지급 대기") {
    const confirmedAt = todo.extra?.confirmedAt
    return {
      group: "PAYOUT",
      text:
        typeof confirmedAt === "string"
          ? formatKstWeekdayTime(confirmedAt)
          : "지급 대기",
      hot: true,
    }
  }
  const dueAt = todoDueAt(todo)
  if (!dueAt) {
    return { group: "NONE", text: noDueText(todo), hot: false }
  }
  const soon = daysUntil(dueAt, todayKey) <= 1
  const group: TodoGroup = soon
    ? "SOON"
    : dateKey(dueAt) <= endOfThisWeek(todayKey)
      ? "WEEK"
      : "LATER"
  return { group, text: dueText(todo, dueAt, todayKey), hot: soon }
}

function noDueText(todo: HomeTodo) {
  return todo.dueLabel === "보류 중" || todo.kind === "TAX_INVOICE_ISSUE"
    ? (todo.dueLabel ?? "기한 없음")
    : "기한 없음"
}

function dueText(todo: HomeTodo, dueAt: string, todayKey: string) {
  if (todo.kind === "TAX_INVOICE_ISSUE") {
    return todo.dueLabel ?? formatDueText(dueAt, todayKey)
  }
  if (!isDateOnlyDue(todo)) {
    return formatDueText(dueAt, todayKey)
  }
  const days = daysUntil(dueAt, todayKey)
  const date =
    days === 0 ? "오늘" : days === 1 ? "내일" : formatKstWeekdayDate(dueAt)
  return `${date}까지`
}

/**
 * 「계약 서명 · 밤 리페어 크림 공구」 → 할 일 + 공구명 두 줄. 연결 요청은 건수를 붙인다(「연결 요청 1건」).
 * 제안 답하기는 제안서 제목 대신 브랜드 이름을 쓴다(시안 03 H1 「퓨어랩」).
 */
export function splitTodoTitle(todo: HomeTodo): {
  main: string
  sub: string | null
} {
  const index = todo.title.indexOf(" · ")
  const main = index < 0 ? todo.title : todo.title.slice(0, index)
  const sub = index < 0 ? null : todo.title.slice(index + 3)
  const count = todo.extra?.count
  const brandName = todo.extra?.brandName
  if (todo.kind === "PROPOSAL_RESPOND" && typeof brandName === "string") {
    return { main, sub: brandName }
  }
  return todo.kind === "CONNECTION_REQUESTS" && typeof count === "number"
    ? { main: `${main} ${count}건`, sub }
    : { main, sub }
}
