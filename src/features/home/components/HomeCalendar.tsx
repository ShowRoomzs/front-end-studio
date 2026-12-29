import { HOME_PATHS } from "@/features/home/constants/params"
import {
  useGetBusinessHolidays,
  useGetHomeCalendar,
} from "@/features/home/hooks/useHomeQueries"
import type { HomeTodo, HomeUpcoming } from "@/features/home/types"
import {
  buildCalendarWeeks,
  buildDues,
  countDuesLeftThisMonth,
  gridRange,
  mergeCalendars,
  nextOpenText,
  shiftMonth,
  type CalendarBar,
  type CalendarDay,
  type CalendarDue,
  type CalendarWeek,
} from "@/features/home/utils/calendar"
import { formatKstWeekdayDate } from "@/features/home/utils/date"
import { cn } from "@/lib/utils"
import dayjs from "dayjs"
import { useEffect, useMemo, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"]
/** 하루에 기한 칩을 이만큼까지 — 넘치면 「+N」 */
const MAX_DUES = 2

const BAR_CLASS: Record<CalendarBar["groupBuy"]["status"], string> = {
  IN_PROGRESS: "bg-sz-accent-500 text-white hover:bg-sz-accent-600",
  UPCOMING: "bg-sz-accent-50 text-sz-accent-600 hover:bg-sz-accent-100",
  ENDED: "bg-sz-n-100 text-sz-n-500 hover:bg-sz-n-200",
}

function Legend() {
  const items = [
    { label: "판매 중인 공구", className: "bg-sz-accent-500" },
    { label: "예정", className: "bg-sz-accent-50" },
    { label: "내 기한", className: "bg-sz-warning-bg" },
  ]
  return (
    <span className="ml-auto flex gap-3 text-[11px] whitespace-nowrap text-sz-n-600">
      {items.map(item => (
        <span key={item.label} className="flex items-center">
          <i
            className={cn(
              "mr-[5px] inline-block h-2 w-2.5 rounded-[2px]",
              item.className
            )}
          />
          {item.label}
        </span>
      ))}
    </span>
  )
}

function MonthButton(props: {
  label: string
  onClick: () => void
  children: string
}) {
  return (
    <button
      type="button"
      aria-label={props.label}
      onClick={props.onClick}
      className="flex size-[26px] cursor-pointer items-center justify-center rounded-[6px] border border-sz-n-200 bg-white text-[13px] leading-none text-sz-n-600 hover:bg-sz-n-50 hover:text-sz-n-900"
    >
      {props.children}
    </button>
  )
}

function dayColor(day: CalendarDay, col: number) {
  // 공휴일(대체공휴일 포함)은 일요일과 같은 색 — 영업일 계산을 눈으로 보이게
  if (col === 0 || day.holidayName) {
    return day.inMonth ? "text-sz-danger-text" : "text-[#e3a9a9]"
  }
  if (col === 6) {
    return day.inMonth ? "text-sz-accent-600" : "text-[#a9b7ec]"
  }
  return day.inMonth ? "text-sz-n-700" : "text-sz-n-400"
}

function dueTitle(due: CalendarDue) {
  const date = dayjs(due.date).format("MM.DD")
  return [
    due.label,
    due.sub,
    due.time ? `${date} ${due.time} 마감` : `${date}까지`,
  ]
    .filter(Boolean)
    .join(" · ")
}

/** 「+N」 — 그날 기한 전체 */
function DuePopover(props: {
  day: CalendarDay
  dues: Array<CalendarDue>
  alignRight: boolean
  onSelect: (due: CalendarDue) => void
  onClose: () => void
}) {
  const { day, dues, alignRight, onSelect, onClose } = props
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleMouseDown = (event: MouseEvent) => {
      if (!ref.current?.parentElement?.contains(event.target as Node)) {
        onClose()
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose()
      }
    }
    document.addEventListener("mousedown", handleMouseDown)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handleMouseDown)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [onClose])

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label={`${formatKstWeekdayDate(day.key)} 내 기한`}
      className={cn(
        "absolute top-full mt-1 w-[240px] rounded-[8px] border border-sz-n-200 bg-white py-1.5 shadow-(--sz-shadow-popover)",
        alignRight ? "right-0" : "left-0"
      )}
    >
      <div className="px-3 pt-1 pb-1.5 text-[12px] font-semibold text-sz-n-900">
        {formatKstWeekdayDate(day.key)} 내 기한 {dues.length}
      </div>
      {dues.map(due => (
        <button
          key={due.key}
          type="button"
          onClick={() => onSelect(due)}
          className="flex w-full cursor-pointer items-baseline gap-2 px-3 py-1.5 text-left hover:bg-sz-n-50"
        >
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12px] font-semibold text-sz-n-900">
              {due.label}
            </span>
            {due.sub && (
              <span className="block truncate text-[11px] text-sz-n-500">
                {due.sub}
              </span>
            )}
          </span>
          {due.time && (
            <span className="text-[11px] text-sz-warning-text tabular-nums">
              {due.time}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}

function DayDues(props: {
  day: CalendarDay
  col: number
  row: number
  dues: Array<CalendarDue>
  isPast: boolean
  onSelect: (due: CalendarDue) => void
}) {
  const { day, col, row, dues, isPast, onSelect } = props
  const [open, setOpen] = useState(false)
  const hidden = dues.length - MAX_DUES

  return (
    <div
      className={cn(
        "relative mx-1 mt-0.5 flex min-w-0 flex-col gap-0.5",
        // 팝오버가 아래 주의 막대 위로 오게
        open ? "z-30" : "z-[1]"
      )}
      style={{ gridColumn: col + 1, gridRow: row }}
    >
      {dues.slice(0, MAX_DUES).map(due => (
        <button
          key={due.key}
          type="button"
          title={dueTitle(due)}
          onClick={() => onSelect(due)}
          className={cn(
            "h-4 w-full cursor-pointer truncate rounded-[5px] px-[7px] text-left text-[10px] leading-4 font-semibold",
            isPast
              ? "bg-sz-n-100 text-sz-n-500"
              : "bg-sz-warning-bg text-sz-warning-text hover:bg-[#eeddc1]"
          )}
        >
          {due.time && (
            // 칸이 가장 좁은 폭에서는 할 일 이름을 먼저 — 시각은 툴팁 · 목록에 있다
            <span className="mr-1 font-medium tabular-nums opacity-85 min-[1181px]:max-[1400px]:hidden">
              {due.time}
            </span>
          )}
          {due.label}
        </button>
      ))}
      {hidden > 0 && (
        <button
          type="button"
          aria-expanded={open}
          aria-label={`내 기한 ${hidden}건 더 보기`}
          onClick={() => setOpen(prev => !prev)}
          className="cursor-pointer px-0.5 text-left text-[10px] font-semibold text-sz-n-600 hover:text-sz-n-900"
        >
          +{hidden}
        </button>
      )}
      {open && (
        <DuePopover
          day={day}
          dues={dues}
          alignRight={col > 3}
          onSelect={due => {
            setOpen(false)
            onSelect(due)
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  )
}

function Week(props: {
  week: CalendarWeek
  todayKey: string
  onSelectDue: (due: CalendarDue) => void
}) {
  const { week, todayKey, onSelectDue } = props
  const navigate = useNavigate()

  return (
    <div className="relative grid min-h-fit shrink-0 grow basis-[76px] auto-rows-min grid-cols-7 content-start border-b border-sz-n-100 pb-1.5">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 grid grid-cols-7"
      >
        {week.days.map(day => (
          <i
            key={day.key}
            className="border-r border-[#f4f5f7] last:border-r-0"
          />
        ))}
      </div>
      {week.days.map((day, col) => (
        <div
          key={day.key}
          title={day.holidayName ?? undefined}
          className={cn(
            "relative px-2 pt-1.5 pb-0.5 text-[12px] leading-[22px] tabular-nums",
            dayColor(day, col)
          )}
          style={{ gridColumn: col + 1, gridRow: 1 }}
        >
          {day.key === todayKey ? (
            <span className="-ml-1 inline-flex size-[22px] items-center justify-center rounded-full bg-sz-accent-500 font-semibold text-white">
              {day.label}
            </span>
          ) : (
            day.label
          )}
        </div>
      ))}
      {week.bars.map(bar => {
        const { groupBuy } = bar
        return (
          <button
            key={groupBuy.groupBuyId}
            type="button"
            title={
              groupBuy.hold
                ? `${groupBuy.name} · ${groupBuy.hold.label}`
                : `${groupBuy.name} 상세 보기`
            }
            onClick={() => navigate(HOME_PATHS.groupBuy(groupBuy.groupBuyId))}
            className={cn(
              "relative z-[1] my-0.5 h-[22px] min-w-0 cursor-pointer truncate px-2 text-left text-[11px] leading-[22px] font-semibold",
              BAR_CLASS[groupBuy.status],
              bar.continuesLeft ? "ml-0" : "ml-1 rounded-l-[6px]",
              bar.continuesRight ? "mr-0" : "mr-1 rounded-r-[6px]"
            )}
            style={{
              gridColumn: `${bar.startCol + 1} / ${bar.endCol + 2}`,
              gridRow: bar.lane + 2,
            }}
          >
            {bar.time && (
              <span className="mr-1 font-medium tabular-nums opacity-85">
                {bar.time}
              </span>
            )}
            {bar.text}
          </button>
        )
      })}
      {week.dues.map((dues, col) =>
        dues.length > 0 ? (
          <DayDues
            key={week.days[col].key}
            day={week.days[col]}
            col={col}
            row={week.laneCount + 2}
            dues={dues}
            isPast={week.days[col].key < todayKey}
            onSelect={onSelectDue}
          />
        ) : null
      )}
    </div>
  )
}

/**
 * 일정 달력(시안 03 rev.5 · rev.9) — 공구 기간 = 주 단위로 이어진 막대(진행 중 진한 인디고 · 예정 연한 인디고 · 지난 것 회색) ·
 * 내 기한 = 노랑 칩 하루 2개 + 「+N」. 할 일 목록에 있는 기한을 그대로 넣어 목록과 일치시킨다. 항상 6주를 보여준다.
 */
export default function HomeCalendar(props: {
  month: string
  onChangeMonth: (month: string) => void
  todayKey: string
  todos: Array<HomeTodo>
  upcoming: Array<HomeUpcoming>
  /** 기한 칩 → 오른쪽 목록의 그 줄로 */
  onSelectTodo: (todoKey: string) => void
  /** H3 — 일정이 없으면 안내 한 줄 · 아래 요약 줄 없음 */
  isNewMember: boolean
  className?: string
}) {
  const {
    month,
    onChangeMonth,
    todayKey,
    todos,
    upcoming,
    onSelectTodo,
    isNewMember,
    className,
  } = props
  const navigate = useNavigate()
  const { from, to } = gridRange(month)
  const nextMonth = shiftMonth(month, 1)
  // 서버는 말일 + 7일까지 준다 — 6주 칸이 그보다 길면 다음 달 응답으로 채운다
  const needsNext =
    to > dayjs(`${nextMonth}-01`).add(6, "day").format("YYYY-MM-DD")
  const { data: calendar, isError } = useGetHomeCalendar(month)
  const { data: nextCalendar } = useGetHomeCalendar(nextMonth, needsNext)
  const { data: holidayList } = useGetBusinessHolidays(from, to)

  const { weeks, dues, isEmpty } = useMemo(() => {
    const merged = mergeCalendars([
      calendar,
      needsNext ? nextCalendar : undefined,
    ])
    // 달력 응답에도 공휴일이 실린다 — 공용 API가 실패해도 칠할 수 있게 합친다
    const holidays = new Map(
      [...merged.holidays, ...(holidayList ?? [])].map(h => [h.date, h.name])
    )
    const allDues = buildDues(todos, merged.deadlines)
    return {
      dues: allDues,
      weeks: buildCalendarWeeks({
        month,
        todayKey,
        groupBuys: merged.groupBuys,
        dues: allDues,
        holidays,
      }),
      isEmpty:
        calendar != null &&
        merged.groupBuys.length === 0 &&
        allDues.length === 0,
    }
  }, [month, todayKey, calendar, nextCalendar, needsNext, holidayList, todos])

  const handleSelectDue = (due: CalendarDue) => {
    if (due.todoKey) {
      onSelectTodo(due.todoKey)
      return
    }
    if (due.deadline) {
      navigate(
        due.deadline.targetType === "CONTRACT"
          ? HOME_PATHS.contract(due.deadline.targetId)
          : HOME_PATHS.groupBuy(due.deadline.targetId)
      )
    }
  }

  const monthLabel = (value: string) => `${Number(value.slice(5, 7))}월`
  const nextOpen = nextOpenText(upcoming)
  const notice = isError
    ? "일정을 불러오지 못했어요"
    : isNewMember && isEmpty
      ? "아직 일정이 없어요 · 계약이 성립되면 공구 일정이 표시돼요"
      : null

  return (
    <div
      className={cn(
        "flex flex-col rounded-[8px] border border-sz-n-200 bg-white",
        className
      )}
    >
      <div className="flex items-center gap-3 border-b border-sz-n-100 px-4 py-3">
        <span className="text-[13px] font-semibold whitespace-nowrap text-sz-n-900">
          {month.slice(0, 4)}년 {monthLabel(month)}
        </span>
        {notice && <span className="text-[11px] text-sz-n-500">{notice}</span>}
        <Legend />
        <span className="flex gap-1">
          <MonthButton
            label={`이전 달 · ${monthLabel(shiftMonth(month, -1))}`}
            onClick={() => onChangeMonth(shiftMonth(month, -1))}
          >
            ‹
          </MonthButton>
          <MonthButton
            label={`다음 달 · ${monthLabel(nextMonth)}`}
            onClick={() => onChangeMonth(nextMonth)}
          >
            ›
          </MonthButton>
        </span>
      </div>
      <div className="grid grid-cols-7 border-b border-sz-n-100">
        {WEEKDAYS.map((weekday, col) => (
          <div
            key={weekday}
            className={cn(
              "py-1.5 text-center text-[11px] text-sz-n-500",
              col === 0 && "text-sz-danger-text",
              col === 6 && "text-sz-accent-600"
            )}
          >
            {weekday}
          </div>
        ))}
      </div>
      {weeks.map(week => (
        <Week
          key={week.days[0].key}
          week={week}
          todayKey={todayKey}
          onSelectDue={handleSelectDue}
        />
      ))}
      {!isNewMember && (
        <div className="flex items-center gap-3 px-4 py-2.5 text-[11px] text-sz-n-600">
          <span>
            이번 달 남은 기한{" "}
            <b className="font-semibold text-sz-n-900">
              {countDuesLeftThisMonth(dues, todayKey)}건
            </b>
          </span>
          {nextOpen && (
            <>
              <span aria-hidden className="h-2.5 w-px bg-sz-n-200" />
              <span>
                다음 공구{" "}
                <b className="font-semibold text-sz-n-900">{nextOpen}</b>
              </span>
            </>
          )}
        </div>
      )}
    </div>
  )
}
