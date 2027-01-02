import { QUERY_KEYS } from "@/common/constants/queryKeys"
import { holidayService } from "@/common/services/holidayService"
import { useQuery } from "@tanstack/react-query"
import dayjs from "dayjs"

/** 연휴가 길어도 N영업일이 들어가는 넉넉한 기간 */
const LOOKAHEAD_DAYS = 40

/**
 * 오늘 다음 영업일부터 N번째 영업일(yyyy-MM-dd) — 서버 `BusinessCalendar.addBusinessDays`와 같은 셈이다
 * (오늘은 세지 않고 주말 · 공휴일을 뺀다). 공휴일을 읽지 못하면 날짜를 지어내지 않고 null.
 */
export function useBusinessDayAfter(days: number): string | null {
  const today = dayjs().format("YYYY-MM-DD")
  const to = dayjs(today).add(LOOKAHEAD_DAYS, "day").format("YYYY-MM-DD")
  const { data } = useQuery({
    queryKey: [QUERY_KEYS.BUSINESS_HOLIDAYS, today, to],
    queryFn: () => holidayService.getHolidays(today, to),
    staleTime: 60 * 60 * 1000,
    retry: false,
  })
  if (!data) return null

  const holidays = new Set(data.map(holiday => holiday.date))
  let date = dayjs(today)
  let counted = 0
  for (let i = 0; i < LOOKAHEAD_DAYS; i++) {
    date = date.add(1, "day")
    const isWeekend = date.day() === 0 || date.day() === 6
    if (!isWeekend && !holidays.has(date.format("YYYY-MM-DD"))) counted++
    if (counted === days) return date.format("YYYY-MM-DD")
  }
  return null
}
