import { HOME_PATHS } from "@/features/home/constants/params"
import type { HomeLive } from "@/features/home/types"
import {
  formatAsOf,
  formatKstWeekdayTime,
  formatMonthDay,
  formatRemaining,
} from "@/features/home/utils/date"
import type { ReactNode } from "react"
import { Link } from "react-router-dom"

const won = (value: number) => value.toLocaleString("ko-KR")

/** 4칸 중 한 칸 — 칸 사이 세로 구분선 · 값 24px · 아래 회색 한 줄(「오늘 +」 숫자만 인디고) */
function Kpi(props: { label: string; value: ReactNode; extra: ReactNode }) {
  return (
    <div className="flex flex-col border-l border-sz-n-100 px-[18px] first:border-l-0 first:pl-0">
      <div className="text-[12px] text-sz-n-600">{props.label}</div>
      <b className="mt-1.5 text-[24px] font-semibold whitespace-nowrap text-sz-n-900 tabular-nums">
        {props.value}
      </b>
      <div className="pt-1 text-[12px] text-sz-n-500 tabular-nums">
        {props.extra}
      </div>
    </div>
  )
}

function Unit(props: { children: string }) {
  return (
    <small className="ml-px text-[12px] font-normal text-sz-n-500">
      {props.children}
    </small>
  )
}

/** 「오늘 +336,000원」 — 숫자만 인디고 */
function Today(props: { children: string }) {
  return (
    <>
      오늘{" "}
      <span className="font-semibold text-sz-accent-600">{props.children}</span>
    </>
  )
}

/**
 * 진행 중 공구(시안 03 · 2026.12.09) — 흰 카드에 인디고 테두리 + 옅은 인디고 머리줄로 다른 카드와 구분.
 * 스파크라인 · 라이브 칩 · 진행 막대는 없다. 4칸(종료까지 · 판매 금액 · 주문 · 쇼룸 방문)은 세로 구분선.
 * 값은 공구 관리(07) 잠정 실적과 같다. 진행 중 공구가 없으면 그리지 않는다(H3).
 */
export default function LiveStrip(props: { live: HomeLive; now: number }) {
  const { live, now } = props

  return (
    <section className="mb-4 rounded-[8px] border border-sz-accent-100 bg-white shadow-[0_1px_3px_rgba(59,91,219,0.08)]">
      <div className="flex items-center gap-2 rounded-t-[8px] border-b border-sz-accent-100 bg-sz-accent-50 px-5 py-[11px]">
        <span className="text-[12px] font-semibold text-sz-accent-600">
          판매 중인 공구
        </span>
        <b className="truncate text-[14px] font-semibold text-sz-n-900">
          {live.name}
        </b>
        <span className="text-[11px] whitespace-nowrap text-sz-n-500">
          {live.brandName} · {formatMonthDay(live.startAt)} ~{" "}
          {formatMonthDay(live.endAt)}
        </span>
        <span className="ml-auto text-[10px] text-sz-n-500">
          {formatAsOf(live.asOf)} 기준
        </span>
        <Link
          to={HOME_PATHS.groupBuy(live.groupBuyId)}
          className="text-[12px] font-medium whitespace-nowrap text-sz-accent-600 hover:underline"
        >
          공구 보기 ›
        </Link>
      </div>
      <div className="grid grid-cols-4 px-5 pt-4 pb-[18px]">
        <Kpi
          label="종료까지"
          value={formatRemaining(live.endAt, now)}
          extra={`${formatKstWeekdayTime(live.endAt).replace("(", " (")} 종료`}
        />
        <Kpi
          label="판매 금액 · 잠정"
          value={
            <>
              {won(live.salesAmount)}
              <Unit>원</Unit>
            </>
          }
          extra={<Today>{`+${won(live.salesAmountToday)}원`}</Today>}
        />
        <Kpi
          label="주문"
          value={
            <>
              {won(live.orders)}
              <Unit>건</Unit>
            </>
          }
          extra={<Today>{`+${won(live.ordersToday)}건`}</Today>}
        />
        <Kpi
          label="쇼룸 방문 · 공구 기간"
          value={won(live.visits)}
          extra={<Today>{`+${won(live.visitsToday)}`}</Today>}
        />
      </div>
    </section>
  )
}
