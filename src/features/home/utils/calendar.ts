import dayjs from "dayjs"
import {
  dateKey,
  formatKstTime,
  formatMonthDay,
} from "@/features/home/utils/date"
import {
  TODO_CHIP_LABEL,
  isDateOnlyDue,
  splitTodoTitle,
  todoDueAt,
  todoKey,
} from "@/features/home/utils/todo"
import type {
  CalendarDeadline,
  CalendarGroupBuy,
  HomeCalendar,
  HomeTodo,
  HomeUpcoming,
} from "@/features/home/types"

const WEEKS = 6

/** 서버 기한과 같은 할 일 — 할 일 목록에 있으면 달력에 두 번 그리지 않는다 */
const DEADLINE_TODO_KINDS: Record<
  CalendarDeadline["kind"],
  Array<HomeTodo["kind"]>
> = {
  SIGN_DUE: ["CONTRACT_SIGN"],
  EXTENSION_RESPOND_DUE: ["EXTENSION_RESPOND"],
  POST_DUE: ["GROUP_BUY_POST_WRITE", "GROUP_BUY_POST_RESUBMIT"],
}

export interface CalendarDay {
  key: string
  /** 「20」 · 다른 달 1일은 「9.1」 */
  label: string
  inMonth: boolean
  holidayName: string | null
}

/** 한 주 안에서 이어진 공구 막대 하나(시안 03 rev.5 E3) */
export interface CalendarBar {
  groupBuy: CalendarGroupBuy
  /** 0(일) ~ 6(토) */
  startCol: number
  endCol: number
  /** 겹치는 공구를 아래로 쌓는 줄 */
  lane: number
  /** 앞 · 뒤 주로 이어짐 — 그쪽 모서리를 각지게 */
  continuesLeft: boolean
  continuesRight: boolean
  /** 이름 앞 시각 「~21일 23:59」 · 「10:00」 */
  time: string | null
  text: string
}

/** 내 기한 칩 — 할 일 목록과 같은 값. 목록에 없는 서버 기한은 상세로 간다 */
export interface CalendarDue {
  key: string
  date: string
  time: string | null
  label: string
  sub: string | null
  todoKey: string | null
  deadline: CalendarDeadline | null
}

export interface CalendarWeek {
  days: Array<CalendarDay>
  bars: Array<CalendarBar>
  laneCount: number
  /** 요일 칸(0~6)별 내 기한 */
  dues: Array<Array<CalendarDue>>
}

/** "2026-10" ± n달 */
export function shiftMonth(month: string, delta: number): string {
  return dayjs(`${month}-01`).add(delta, "month").format("YYYY-MM")
}

/** 달력 칸 — 그 달 1일이 있는 주의 일요일부터 항상 6주(시안 03 rev.5 ③) */
export function gridRange(month: string): { from: string; to: string } {
  const first = dayjs(`${month}-01`)
  const start = first.subtract(first.day(), "day")
  return {
    from: start.format("YYYY-MM-DD"),
    to: start.add(WEEKS * 7 - 1, "day").format("YYYY-MM-DD"),
  }
}

/** 공구 이름 끝의 「공구」는 칸이 좁아 뺀다(시안 「글로우 크림 앵콜 · 판매 중」) */
export function shortGroupBuyName(name: string): string {
  return name.replace(/\s*공구$/, "")
}

/**
 * 6주를 다 채우려면 다음 달 응답도 필요할 수 있다(서버는 말일 + 7일까지 준다) — 두 응답을 합친다.
 */
export function mergeCalendars(
  calendars: Array<HomeCalendar | undefined>
): Pick<HomeCalendar, "groupBuys" | "deadlines" | "holidays"> {
  const groupBuys = new Map<number, CalendarGroupBuy>()
  const deadlines = new Map<string, CalendarDeadline>()
  const holidays = new Map<string, HomeCalendar["holidays"][number]>()
  calendars.forEach(calendar => {
    calendar?.groupBuys.forEach(g => groupBuys.set(g.groupBuyId, g))
    calendar?.deadlines.forEach(d =>
      deadlines.set(`${d.kind}-${d.targetId}`, d)
    )
    calendar?.holidays.forEach(h => holidays.set(h.date, h))
  })
  return {
    groupBuys: [...groupBuys.values()],
    deadlines: [...deadlines.values()],
    holidays: [...holidays.values()],
  }
}

/** 할 일 목록의 기한 + 목록에 없는 서버 기한 — 「목록과 일치」(시안 03 rev.5 ②) */
export function buildDues(
  todos: Array<HomeTodo>,
  deadlines: Array<CalendarDeadline>
): Array<CalendarDue> {
  const dues: Array<CalendarDue> = []
  todos.forEach(todo => {
    const dueAt = todoDueAt(todo)
    if (!dueAt) {
      return
    }
    dues.push({
      key: todoKey(todo),
      date: dateKey(dueAt),
      time: isDateOnlyDue(todo) ? null : formatKstTime(dueAt),
      label: TODO_CHIP_LABEL[todo.kind] ?? splitTodoTitle(todo).main,
      sub: splitTodoTitle(todo).sub,
      todoKey: todoKey(todo),
      deadline: null,
    })
  })
  deadlines.forEach(deadline => {
    const kinds = DEADLINE_TODO_KINDS[deadline.kind]
    if (
      todos.some(
        t => kinds.includes(t.kind) && t.target.id === deadline.targetId
      )
    ) {
      return
    }
    dues.push({
      key: `${deadline.kind}-${deadline.targetId}`,
      date: deadline.date,
      time: null,
      label:
        deadline.kind === "POST_DUE"
          ? deadline.label.split(" · ")[0]
          : TODO_CHIP_LABEL[kinds[0]],
      sub: deadline.label.split(" · ").slice(1).join(" · ") || null,
      todoKey: null,
      deadline,
    })
  })
  return dues.sort((a, b) => a.date.localeCompare(b.date))
}

/** 달력 아래 한 줄 — 「이번 달」은 보고 있는 달이 아니라 오늘이 있는 달 */
export function countDuesLeftThisMonth(
  dues: Array<CalendarDue>,
  todayKey: string
): number {
  return dues.filter(
    due => due.date >= todayKey && due.date.slice(0, 7) === todayKey.slice(0, 7)
  ).length
}

/** 「여름 수분 세럼 · 08.24 오픈」 — 다음에 열리는 공구가 없으면 null */
export function nextOpenText(upcoming: Array<HomeUpcoming>): string | null {
  const next = upcoming.find(item => item.kind === "GROUP_BUY_OPEN")
  if (!next) {
    return null
  }
  const name = next.title.replace(/^공구 오픈 · /, "")
  return `${shortGroupBuyName(name)} · ${formatMonthDay(next.date)} 오픈`
}

/** 막대 글자(시안 03 F1) — 시작 주 · 끝 주에만 시각을 앞에 붙인다 */
function barCopy(
  groupBuy: CalendarGroupBuy,
  position: { hasStart: boolean; hasEnd: boolean },
  month: string,
  todayKey: string
): { time: string | null; text: string } {
  const name = shortGroupBuyName(groupBuy.name)
  const end = dateKey(groupBuy.endAt)
  const endDay = Number(end.slice(8))
  if (groupBuy.status === "ENDED") {
    const endText =
      end.slice(0, 7) === month
        ? `${endDay}일`
        : `${Number(end.slice(5, 7))}월 ${endDay}일`
    return { time: null, text: `${name} · ${endText} 종료` }
  }
  const endTime = position.hasEnd
    ? `${end === todayKey ? "오늘" : `~${endDay}일`} ${formatKstTime(groupBuy.endAt)}`
    : null
  if (groupBuy.status === "IN_PROGRESS") {
    return { time: endTime, text: `${name} · 판매 중` }
  }
  return position.hasStart
    ? { time: formatKstTime(groupBuy.startAt), text: `${name} 오픈` }
    : { time: endTime, text: name }
}

function buildBars(
  days: Array<CalendarDay>,
  groupBuys: Array<CalendarGroupBuy>,
  month: string,
  todayKey: string
): Array<CalendarBar> {
  const first = days[0].key
  const last = days[days.length - 1].key
  const laneEnds: Array<number> = []
  return groupBuys
    .map(groupBuy => ({
      groupBuy,
      start: dateKey(groupBuy.startAt),
      end: dateKey(groupBuy.endAt),
    }))
    .filter(({ start, end }) => start <= last && end >= first)
    .sort((a, b) => a.start.localeCompare(b.start))
    .map(({ groupBuy, start, end }) => {
      const hasStart = start >= first
      const hasEnd = end <= last
      const startCol = hasStart ? dayjs(start).day() : 0
      const endCol = hasEnd ? dayjs(end).day() : 6
      const free = laneEnds.findIndex(laneEnd => laneEnd < startCol)
      const lane = free < 0 ? laneEnds.length : free
      laneEnds[lane] = endCol
      return {
        groupBuy,
        startCol,
        endCol,
        lane,
        continuesLeft: !hasStart,
        continuesRight: !hasEnd,
        ...barCopy(groupBuy, { hasStart, hasEnd }, month, todayKey),
      }
    })
}

export function buildCalendarWeeks(params: {
  month: string
  todayKey: string
  groupBuys: Array<CalendarGroupBuy>
  dues: Array<CalendarDue>
  holidays: Map<string, string>
}): Array<CalendarWeek> {
  const { month, todayKey, groupBuys, dues, holidays } = params
  const start = dayjs(gridRange(month).from)

  return Array.from({ length: WEEKS }, (_, week) => {
    const days = Array.from({ length: 7 }, (_, col): CalendarDay => {
      const date = start.add(week * 7 + col, "day")
      const key = date.format("YYYY-MM-DD")
      const inMonth = key.slice(0, 7) === month
      return {
        key,
        label:
          !inMonth && date.date() === 1
            ? date.format("M.D")
            : String(date.date()),
        inMonth,
        holidayName: holidays.get(key) ?? null,
      }
    })
    const bars = buildBars(days, groupBuys, month, todayKey)
    return {
      days,
      bars,
      laneCount: bars.reduce((max, bar) => Math.max(max, bar.lane + 1), 0),
      dues: days.map(day => dues.filter(due => due.date === day.key)),
    }
  })
}
