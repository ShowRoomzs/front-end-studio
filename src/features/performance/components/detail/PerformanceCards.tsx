import { rewardLabel, rewardText } from "@/common/utils/reward"
import {
  Em,
  K3Card,
  K3Note,
} from "@/common/components/DetailLayout/DetailLayout"
import BackButton from "@/common/components/BackButton/BackButton"
import { parseServerDateTime } from "@/common/utils/formatDate"
import { Button } from "@/components/ui/button"
import { GROUP_BUY_LIST_PATH } from "@/features/performance/constants/params"
import { ToneBadge } from "@/features/performance/components/shared/PerformanceParts"
import type {
  CreatorPerformanceConsumers,
  CreatorPerformanceDetail,
  CreatorPerformanceFollowers,
  CreatorPerformanceFunnel,
  CreatorPerformanceHeader,
  CreatorPerformanceSales,
  PerformanceDay,
  PostBlock,
} from "@/features/performance/types"
import {
  NOT_READY,
  ageGenderCounts,
} from "@/features/performance/utils/devFill"
import {
  DASH,
  barWidth,
  formatHeadcount,
  formatNumber,
  formatPeriod,
  formatRate,
  formatWholeRate,
  pendingReturnCount,
  formatSigned,
  formatSignedWon,
  formatWon,
  ratio,
  subjectJosa,
} from "@/features/performance/utils/format"
import { cn } from "@/lib/utils"
import dayjs from "dayjs"
import { Fragment, useState, type ReactNode } from "react"
import { Link } from "react-router-dom"

/*
  09 성과 관리 상세(P3 · ui-studio-09 rev.3) 왼쪽 카드 — 한눈에 보기 · 전환 · 콘텐츠 성과 · 상품 · 옵션별 성과 · 구매 소비자 · 팔로워(1220).
  카드마다 결론 문장 하나(핵심 값만 인디고) + 근거 + 회색 한 줄. 행동 버튼은 오른쪽 패널에만 둔다.
  값은 시안 `.v3*` · `.ks` · `.fr` · `.tb` · `.mini` · `.gstk` · `.ga`.

  - 유입 경로(4종 도넛)는 삭제했다(11 쇼룸 현황과 같은 이유) — 서버는 그대로 주지만 그리지 않는다.
  - 「예정」은 줄어들 수 있는 값에만(`.ex`) — 방문 · 게시물 · 팔로워 증감은 확정값이다.
  - 성별은 데이터 전용 색(여 `sz-data-female` · 남 `sz-data-male`) — 상태색과 별개다.
*/

// ------------------------------------------------------------------ 원자

/** 시안 `.ex` — 값 옆 회색 「예정」 */
function Ex() {
  return (
    <span className="ml-1 whitespace-nowrap text-[11px] font-normal tracking-normal text-sz-n-500">
      예정
    </span>
  )
}

/** 시안 `.ks b small` · `.fr .v small` — 숫자 옆 단위 · 보조 값 */
function Small(props: { children: ReactNode; className?: string }) {
  return (
    <small className={cn("text-[14px] font-medium", props.className)}>
      {props.children}
    </small>
  )
}

/** 시안 `.ks > div` — 한눈에 보기 4칸 */
function KeyStat(props: { label: string; value: ReactNode; sub: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5 pr-3.5 [&+&]:border-l [&+&]:border-sz-n-100 [&+&]:pl-[18px]">
      <span className="text-[13px] font-medium text-sz-n-700">
        {props.label}
      </span>
      <b className="text-[22px] font-semibold tracking-[-.3px] tabular-nums text-sz-n-900">
        {props.value}
      </b>
      <span className="text-[12px] text-sz-n-600">{props.sub}</span>
    </div>
  )
}

/** 시안 `.fr` — 라벨 · 막대 · 값(보조 %) */
function FlowRow(props: {
  label: string
  width: number
  value: string
  small?: string
  estimated?: boolean
}) {
  return (
    <div className="grid grid-cols-[110px_minmax(0,1fr)_auto] items-center gap-2.5 py-1.5 text-[13px]">
      <span className="text-sz-n-700">{props.label}</span>
      <span className="h-2.5 overflow-hidden rounded-[5px] bg-sz-n-100">
        <i
          className="block h-full rounded-[5px] bg-sz-accent-500"
          style={{ width: `${Math.max(0, Math.min(100, props.width))}%` }}
        />
      </span>
      <span className="min-w-[90px] text-right font-medium tabular-nums text-sz-n-900">
        {props.value}
        {props.small !== undefined && (
          <small className="ml-1 text-[11px] font-normal text-sz-n-500">
            {props.small}
          </small>
        )}
        {props.estimated && <Ex />}
      </span>
    </div>
  )
}

/** 시안 `.mini` — 3칸 요약(세로선 구분) */
function MiniRow(props: { items: Array<{ label: string; value: ReactNode }> }) {
  return (
    <div className="mb-3 grid grid-cols-3">
      {props.items.map(item => (
        <div
          key={item.label}
          className="min-w-0 pr-3 [&+&]:border-l [&+&]:border-sz-n-100 [&+&]:pl-3.5"
        >
          <span className="block text-[12px] text-sz-n-600">{item.label}</span>
          <b className="mt-0.5 block text-[16px] font-semibold tabular-nums text-sz-n-900">
            {item.value}
          </b>
        </div>
      ))}
    </div>
  )
}

/** 서버 기준 문구를 시안 길이로 — 「구매확정 291건 기준」 · 「쇼룸 방문 5,010명 대비 구매확정」의 끝말만 뗀다 */
function shortBasis(basis: string | null | undefined) {
  return basis?.replace(/건 기준$/, "건").replace(/ 대비 구매확정$/, " 대비")
}

/** 시안 `.sub` — 카드 안 소제목 */
function SubTitle(props: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "mb-1 mt-1.5 text-[12px] font-semibold text-sz-n-600",
        props.className
      )}
    >
      {props.children}
    </div>
  )
}

/** 시안 `.tb` — 카드 안 표 */
const TB_TH =
  "border-b border-sz-n-200 py-2 text-left text-[12px] font-medium text-sz-n-500"
const TB_TD = "border-b border-sz-n-100 py-2.5 text-sz-n-900"
const TB_R = "text-right tabular-nums"

// ------------------------------------------------------------------ 머리

/**
 * 시안 `.ph` — 공구명 + 상태 배지(목록과 같은 말) · 브랜드 · 기간 · 왼쪽 뒤로가기(←) · 오른쪽 [이 브랜드와 재협업 제안].
 * 재협업 제안은 이 공구의 상태와 무관한 화면 이동이라 시안대로 머리에 둔다.
 */
export function DetailHeader(props: {
  groupBuy: CreatorPerformanceHeader
  onList: () => void
  onRecollaborate: () => void
}) {
  const { groupBuy, onList, onRecollaborate } = props
  return (
    <div className="mb-4 flex items-center">
      <BackButton label="성과 목록으로" onClick={onList} />
      <div className="mr-4 min-w-0 flex-1">
        <h1 className="flex min-w-0 items-center gap-2.5 text-[20px] font-bold text-sz-n-900">
          <span className="truncate">{groupBuy.groupBuyTitle}</span>
          <ToneBadge tone={groupBuy.statusTone} className="shrink-0">
            {groupBuy.statusLabel}
          </ToneBadge>
        </h1>
        <div className="mt-1 text-[12px] text-sz-n-500">
          {groupBuy.brandName} ·{" "}
          {formatPeriod(groupBuy.periodStartAt, groupBuy.periodEndAt, true)}
        </div>
      </div>
      <div className="flex shrink-0 gap-2">
        <Button variant="outline" onClick={onRecollaborate}>
          이 브랜드와 재협업 제안
        </Button>
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ 한눈에 보기

/** 방문자 100명 중 N명 — 구매전환율(%)을 반올림한 사람 수 */
function perHundred(rate: number) {
  return Math.round(rate)
}

function followerClause(delta: number) {
  if (delta > 0) {
    return (
      <>
        팔로워가 <Em>{formatNumber(delta)}명</Em> 늘었어요
      </>
    )
  }
  if (delta < 0) {
    return (
      <>
        팔로워가 <Em>{formatNumber(Math.abs(delta))}명</Em> 줄었어요
      </>
    )
  }
  return <>팔로워 수는 그대로예요</>
}

/**
 * 한눈에 보기 — 확정 거래액 · 구매전환율 · 재구매율 · 팔로워 증감 4칸.
 * 결론 문장은 값이 확정일 때만(집계 중 예정값으로 결론을 내리지 않는다 — 시안 D2).
 */
export function GlanceCard({ detail }: { detail: CreatorPerformanceDetail }) {
  const { kpi, groupBuy } = detail
  const anyEstimated =
    kpi.confirmedSales.estimated ||
    kpi.conversionRate.estimated ||
    kpi.repeatRate.estimated
  const conversion = kpi.conversionRate.value

  let aside = "확정"
  const pendingReturns = pendingReturnCount(detail)
  if (anyEstimated)
    aside = pendingReturns
      ? `반품 ${pendingReturns}건 처리 전 · 예정 값은 줄어들 수 있어요`
      : "예정 값은 줄어들 수 있어요"
  else if (groupBuy.status === "ADJUSTING")
    aside = "확정 · 리워드만 합의 후 확정"
  else if (groupBuy.status === "COLLECTING")
    aside = "확정 · 리워드만 정산 후 확정"

  const conclusion = anyEstimated ? undefined : conversion !== null ? (
    <>
      방문자 100명 중 <Em>{perHundred(conversion)}명</Em>이 샀고,{" "}
      {followerClause(kpi.followerDelta.delta)}
    </>
  ) : (
    followerClause(kpi.followerDelta.delta)
  )

  const rate = (value: number | null, estimated: boolean) =>
    value === null ? (
      DASH
    ) : (
      <>
        {value.toFixed(1)}
        <Small>%</Small>
        {estimated && <Small> 예정</Small>}
      </>
    )

  return (
    <K3Card title="한눈에 보기" aside={aside} conclusion={conclusion}>
      <div className="grid grid-cols-4">
        <KeyStat
          label="확정 거래액"
          value={
            kpi.confirmedSales.value === null ? (
              DASH
            ) : (
              <>
                {formatNumber(kpi.confirmedSales.value)}
                <Small>원</Small>
                {kpi.confirmedSales.estimated && <Small> 예정</Small>}
              </>
            )
          }
          sub={shortBasis(kpi.confirmedSales.basis)}
        />
        <KeyStat
          label="구매전환율"
          value={rate(conversion, kpi.conversionRate.estimated)}
          sub={shortBasis(kpi.conversionRate.basis)}
        />
        <KeyStat
          label="재구매율"
          value={rate(kpi.repeatRate.value, kpi.repeatRate.estimated)}
          sub={kpi.repeatRate.basis}
        />
        <KeyStat
          label="팔로워 증감"
          value={
            <>
              {formatSigned(kpi.followerDelta.delta)}
              <Small>명</Small>
            </>
          }
          sub={`종료 시점 ${formatNumber(kpi.followerDelta.countAtEnd)}명`}
        />
      </div>
    </K3Card>
  )
}

// ------------------------------------------------------------------ 전환

/** 전환 — 쇼룸 방문 → 주문 → 구매확정(막대 기준 방문). 이탈은 숫자로만(붉게 칠하지 않는다) */
export function ConversionCard({
  funnel,
}: {
  funnel: CreatorPerformanceFunnel
}) {
  const orderRate =
    funnel.orderVisitRate !== undefined
      ? funnel.orderVisitRate
      : ratio(funnel.orderCount, funnel.visitorCount)
  // 서버 비율은 소수 첫째 자리로 반올림한 값이라 다시 반올림하면 92.46%가 93%가 된다 — 건수로 한 번만 반올림한다
  const confirmedRate =
    funnel.confirmedRate !== null && funnel.orderCount > 0
      ? (funnel.confirmedOrderCount / funnel.orderCount) * 100
      : funnel.confirmedRate

  const conclusion =
    confirmedRate === null ? undefined : (
      <>
        주문의 <Em>{Math.round(confirmedRate)}%</Em>가{" "}
        {funnel.estimated ? "구매확정 예정이에요" : "구매확정까지 갔어요"}
      </>
    )

  const breakdown = [
    `구매확정 ${formatNumber(funnel.confirmedOrderCount)}${funnel.estimated ? "(예정)" : ""}`,
    `취소 ${formatNumber(funnel.cancelCount)}`,
    `반품 ${formatNumber(funnel.returnCount)}`,
    funnel.deliveryExceptionCount > 0
      ? `배송 예외 ${formatNumber(funnel.deliveryExceptionCount)}`
      : null,
  ].filter(Boolean)

  return (
    <K3Card title="전환" aside="방문 대비" conclusion={conclusion}>
      <FlowRow
        label="쇼룸 방문"
        width={funnel.visitorCount > 0 ? 100 : 0}
        value={`${formatNumber(funnel.visitorCount)}명`}
      />
      <FlowRow
        label="주문"
        width={barWidth(funnel.orderCount, funnel.visitorCount)}
        value={`${formatNumber(funnel.orderCount)}건`}
        small={formatRate(orderRate)}
      />
      <FlowRow
        label="구매확정"
        width={barWidth(funnel.confirmedOrderCount, funnel.visitorCount)}
        value={`${formatNumber(funnel.confirmedOrderCount)}건`}
        small={formatRate(funnel.finalConversionRate)}
        estimated={funnel.estimated}
      />
      <K3Note>
        주문 {formatNumber(funnel.orderCount)}건 = {breakdown.join(" · ")}
      </K3Note>
    </K3Card>
  )
}

// ------------------------------------------------------------------ 콘텐츠 성과

/** 시안 `.cd-t` — 카드 안 차트 소제목 */
function ChartTitle(props: { children: ReactNode }) {
  return (
    <div className="mb-2 mt-4 flex items-center justify-between border-t border-sz-n-100 pt-3.5 text-[12px] text-sz-n-600">
      {props.children}
    </div>
  )
}

/** 차트 자리 — 서버가 준 날짜가 하나도 없을 때 */
function ChartEmpty() {
  return (
    <p className="m-0 rounded-[6px] border border-dashed border-sz-n-300 px-5 py-4 text-center text-[12px] text-sz-n-500">
      집계된 기록이 없어요
    </p>
  )
}

/**
 * 시안 `.cd` — 날짜별 조회(56px 막대) · 아래 날짜 · 주문 건수. 주문은 게시물에서 이어진 주문(`postOrders`).
 * 게시물 조회 기록이 남지 않은 옛 공구(`postViewsAvailable` false)는 조회 칸이 「—」이고 막대는 주문으로 그린다.
 */
function DailyBars(props: {
  days: Array<PerformanceDay>
  viewsAvailable: boolean
}) {
  const { days, viewsAvailable } = props
  const barValue = (day: PerformanceDay) =>
    viewsAvailable ? (day.postImpressions ?? 0) : day.postOrders
  const max = Math.max(0, ...days.map(barValue))
  return (
    <div
      className="grid gap-2.5"
      style={{ gridTemplateColumns: `repeat(${days.length},minmax(0,1fr))` }}
    >
      {days.map(day => (
        <div
          key={day.date}
          className="flex min-w-0 flex-col items-center gap-1 text-center"
        >
          <span className="text-[11px] tabular-nums text-sz-n-600">
            {day.postImpressions === null
              ? DASH
              : formatNumber(day.postImpressions)}
          </span>
          <span className="flex h-14 w-full items-end overflow-hidden rounded-[4px] bg-sz-n-50">
            <i
              className="block w-full rounded-t-[4px] bg-sz-accent-500 opacity-85"
              style={{
                height: `${Math.max(2, barWidth(barValue(day), max))}%`,
              }}
              title={
                viewsAvailable
                  ? `${dayjs(day.date).format("MM.DD")} · 조회 ${formatNumber(day.postImpressions ?? 0)}회`
                  : `${dayjs(day.date).format("MM.DD")} · 주문 ${formatNumber(day.postOrders)}건`
              }
            />
          </span>
          <span className="text-[11px] text-sz-n-500">
            {dayjs(day.date).format("MM.DD")}
          </span>
          <span className="text-[12px] font-medium tabular-nums text-sz-n-900">
            {formatNumber(day.postOrders)}건
          </span>
        </div>
      ))}
    </div>
  )
}

const WEEKDAY = ["일", "월", "화", "수", "목", "금", "토"]

function peakHour(values: Array<number>) {
  const max = Math.max(0, ...values)
  return max > 0 ? values.indexOf(max) : null
}

/** 시안 `.ch-b` — 24칸 막대 한 줄(가장 많은 시간 진하게) */
function HourBars(props: {
  values: Array<number>
  unit: string
  heightClass: string
  barClass: string
  peakClass: string
}) {
  const max = Math.max(0, ...props.values)
  const peak = peakHour(props.values)
  return (
    <div
      className={cn(
        "grid flex-1 grid-cols-24 items-end gap-1 border-b border-sz-n-200",
        props.heightClass
      )}
    >
      {props.values.map((value, hour) => (
        <i
          key={hour}
          className={cn(
            "block rounded-t-[2px]",
            hour === peak ? props.peakClass : props.barClass
          )}
          style={{ height: `${Math.max(2, barWidth(value, max))}%` }}
          title={`${hour}시 · ${formatNumber(value)}${props.unit}`}
        />
      ))}
    </div>
  )
}

/** 24칸 — 서버가 빠진 시를 주지 않아도 0 ~ 23시를 채운다 */
function hourValues(
  day: PerformanceDay,
  pick: (hour: PerformanceDay["hours"][number]) => number
) {
  const values = Array.from({ length: 24 }, () => 0)
  for (const hour of day.hours) {
    if (hour.hour >= 0 && hour.hour < 24) values[hour.hour] = pick(hour)
  }
  return values
}

/**
 * 시안 `.ch-w` — 시간대별 조회 · 주문, ‹ › 로 날짜를 넘긴다. 주문은 게시물에서 이어진 주문(`postOrders`).
 * 게시물 조회 기록이 없는 옛 공구는 조회 줄을 그리지 않는다.
 */
function HourlyChart(props: {
  days: Array<PerformanceDay>
  viewsAvailable: boolean
}) {
  const { days, viewsAvailable } = props
  const [index, setIndex] = useState(0)
  const day = days[Math.min(index, days.length - 1)]
  const date = dayjs(day.date)
  const hourViews = hourValues(day, hour => hour.postImpressions ?? 0)
  const hourOrders = hourValues(day, hour => hour.postOrders)
  const views = hourViews.reduce((a, b) => a + b, 0)
  const orders = hourOrders.reduce((a, b) => a + b, 0)
  const viewPeak = viewsAvailable ? peakHour(hourViews) : null
  const orderPeak = peakHour(hourOrders)
  const navButton =
    "inline-flex size-7 cursor-pointer items-center justify-center rounded-[6px] border border-sz-n-300 bg-white text-[14px] text-sz-n-700 disabled:cursor-default disabled:opacity-40"
  return (
    <>
      <ChartTitle>
        시간대별 조회 · 주문
        <span className="flex items-center gap-1.5 font-medium text-sz-n-900">
          <button
            type="button"
            aria-label="전날"
            className={navButton}
            disabled={index === 0}
            onClick={() => setIndex(i => i - 1)}
          >
            ‹
          </button>
          <span className="min-w-[72px] text-center tabular-nums">
            {date.format("MM.DD")} ({WEEKDAY[date.day()]})
          </span>
          <button
            type="button"
            aria-label="다음 날"
            className={navButton}
            disabled={index >= days.length - 1}
            onClick={() => setIndex(i => i + 1)}
          >
            ›
          </button>
        </span>
      </ChartTitle>
      <div className="mb-2.5 text-[12px] text-sz-n-600 [&_b]:font-medium [&_b]:text-sz-n-900">
        {viewsAvailable && (
          <>
            조회 <b>{formatNumber(views)}회</b> ·{" "}
          </>
        )}
        주문 <b>{formatNumber(orders)}건</b>
        {viewPeak !== null && orderPeak !== null && (
          <>
            {" "}
            · 조회는 <b>{viewPeak}시</b>, 주문은 <b>{orderPeak}시</b>에 가장
            많았어요
          </>
        )}
        {!viewsAvailable && orderPeak !== null && (
          <>
            {" "}
            · 주문은 <b>{orderPeak}시</b>에 가장 많았어요
          </>
        )}
      </div>
      {viewsAvailable && (
        <div className="mb-1.5 flex items-end gap-3">
          <span className="w-8 shrink-0 text-[11px] text-sz-n-500">조회</span>
          <HourBars
            values={hourViews}
            unit="회"
            heightClass="h-14"
            barClass="bg-sz-accent-100"
            peakClass="bg-sz-accent-500"
          />
        </div>
      )}
      <div className="flex items-end gap-3">
        <span className="w-8 shrink-0 text-[11px] text-sz-n-500">주문</span>
        <HourBars
          values={hourOrders}
          unit="건"
          heightClass="h-9"
          barClass="bg-sz-n-200"
          peakClass="bg-sz-n-700"
        />
      </div>
      <div className="mt-1 flex gap-3">
        <span className="w-8 shrink-0" />
        <div className="grid flex-1 grid-cols-24 gap-1 text-[10px] text-sz-n-500">
          {Array.from({ length: 24 }, (_, hour) => (
            <span key={hour} className="text-center">
              {hour % 3 === 0 ? hour : ""}
            </span>
          ))}
        </div>
      </div>
    </>
  )
}

/**
 * 콘텐츠 성과(1220 · 공구 게시물 1건 · 쇼룸 안 지표) — 게시물 미리보기 줄 · 조회 → 상품 상세 이동 → 주문 ·
 * 날짜별 · 시간대별 조회 · 주문. 제목 · 등록 시각 · 노출 기간은 `traffic.post.info`, 날짜별 · 시간대별은
 * `daily`(서버 · 설계서 63 A · B · C). 공유는 앱에 이벤트가 없어 뺐다.
 */
export function PostCard({ detail }: { detail: CreatorPerformanceDetail }) {
  const post: PostBlock | null = detail.traffic.post
  if (!post) {
    return (
      <K3Card title="콘텐츠 성과" aside="게시물 없음">
        <p className="m-0 text-[13px] text-sz-n-500">
          이 공구에는 공구 게시물이 없어요
        </p>
      </K3Card>
    )
  }
  const { info } = post
  const days = detail.daily.days
  const viewsAvailable = detail.daily.postViewsAvailable
  const conclusion =
    post.productViewRate === null ? undefined : (
      <>
        게시물을 본 사람의 <Em>{Math.round(post.productViewRate)}%</Em>가 상품을
        눌렀어요
      </>
    )
  const foot = [
    `고유 조회 ${formatNumber(post.uniqueViewers)}명`,
    `좋아요 ${formatNumber(post.likes)}`,
    "주문은 게시물에서 이어진 주문만 세요",
    days.length > 0 && !viewsAvailable
      ? "이 공구는 날짜별 조회 기록이 남아 있지 않아요"
      : null,
    days.length > 0 ? "시간대 막대에 올리면 숫자가 보여요" : null,
  ].filter(Boolean)

  return (
    <K3Card
      title="콘텐츠 성과"
      aside="공구 게시물 1건 · 쇼룸 안 지표"
      conclusion={conclusion}
    >
      <div className="mb-3 flex items-center justify-between gap-3 rounded-[8px] border border-sz-n-200 px-3 py-2.5">
        <div className="flex min-w-0 flex-col gap-0.5">
          <b className="truncate text-[13px] font-medium text-sz-n-900">
            {info.title || "공구 게시물"}
          </b>
          <span className="text-[12px] text-sz-n-500">
            {info.publishedAt
              ? `${parseServerDateTime(info.publishedAt).format("MM.DD HH:mm")} 등록 · `
              : ""}
            {formatPeriod(info.exposedFrom, info.exposedTo)} 노출
          </span>
        </div>
        {/* 공구 게시물은 공구 상세의 「내 공구 게시물」 카드에서 본다(1226 1-4) */}
        <Link
          to={`${GROUP_BUY_LIST_PATH}/${detail.groupBuy.groupBuyId}`}
          className="shrink-0 text-[12px] text-sz-accent-600 hover:underline"
        >
          게시물 보기 ›
        </Link>
      </div>
      <FlowRow
        label="게시물 조회"
        width={post.impressions > 0 ? 100 : 0}
        value={`${formatNumber(post.impressions)}회`}
      />
      <FlowRow
        label="상품 상세 이동"
        width={barWidth(post.productViews, post.impressions)}
        value={`${formatNumber(post.productViews)}회`}
        small={formatRate(post.productViewRate)}
      />
      <FlowRow
        label="게시물 → 주문"
        width={barWidth(post.orders, post.impressions)}
        value={`${formatNumber(post.orders)}건`}
        small={formatRate(post.orderRate)}
      />
      <ChartTitle>날짜별 조회 · 주문</ChartTitle>
      {days.length > 0 ? (
        <DailyBars days={days} viewsAvailable={viewsAvailable} />
      ) : (
        <ChartEmpty />
      )}
      {days.length > 0 ? (
        <HourlyChart days={days} viewsAvailable={viewsAvailable} />
      ) : (
        <>
          <ChartTitle>시간대별 조회 · 주문</ChartTitle>
          <ChartEmpty />
        </>
      )}
      <K3Note>{foot.join(" · ")}</K3Note>
    </K3Card>
  )
}

// ------------------------------------------------------------------ 상품 · 옵션별 성과

/** 시안 `.pq` 색 — 많은 순 accent-500 · accent-100 · n-300 · n-200 */
const PQ_COLORS = [
  "bg-sz-accent-500",
  "bg-sz-accent-100",
  "bg-sz-n-300",
  "bg-sz-n-200",
]

function percentOf(part: number, whole: number) {
  return whole > 0 ? Math.round((part / whole) * 100) : 0
}

/**
 * 상품 · 옵션별 성과(1220) — 판매 수량 비중 막대(`.pq`) + 상품 줄 아래 옵션 줄(「└ 옵션」 · 상품 안 %).
 * 「1개당 리워드」는 상품 · 옵션마다 다르고, 리워드율로 서명한 계약만 「리워드율」 열이다(rev.12). 상품별 값은 계약 기준이고, 합의 차액은
 * 공구 단위라 상품에 나누지 않는다(D4). 옵션 줄은 서버 `ProductRow.options`(설계서 63 J · 옵션이 하나뿐이면 [])
 * — 율 계약의 옵션 리워드율은 상품의 율이다.
 */
export function ProductsCard(props: {
  sales: CreatorPerformanceSales
  adjusting: boolean
}) {
  const { sales, adjusting } = props
  const rows = sales.products
  const sum = (pick: (row: (typeof rows)[number]) => number) =>
    rows.reduce((total, row) => total + pick(row), 0)
  const rewardTotal = sales.contractRewardAmount ?? sum(row => row.rewardAmount)
  const quantityTotal = sum(row => row.confirmedQuantity)
  const options = rows.map(row => row.options)
  const rewardItems = rows.map(row => ({
    myRewardRate: row.rewardRate,
    unitReward: row.unitReward,
    options: row.options,
  }))
  const ranked = rows
    .map((row, index) => ({ row, index }))
    .sort((a, b) => b.row.confirmedQuantity - a.row.confirmedQuantity)
  const top = ranked[0] ?? null
  const contractBasis = adjusting || sales.adjustmentDelta !== null
  const anyOptions = options.some(list => list.length > 0)

  let conclusion: ReactNode
  if (top && quantityTotal > 0) {
    const topOptions = options[top.index]
    const optionClause =
      topOptions.length > 1
        ? `였고, 그 안에서는 ${topOptions
            .map(
              option =>
                `${option.optionName} ${percentOf(option.confirmedQuantity, top.row.confirmedQuantity)}%`
            )
            .join(" · ")}였어요${sales.estimated ? "(예정)" : ""}`
        : sales.estimated
          ? "였어요(예정)"
          : "였어요"
    conclusion = (
      <>
        판매 수량 {formatNumber(quantityTotal)}개 중{" "}
        <Em>{percentOf(top.row.confirmedQuantity, quantityTotal)}%</Em>가{" "}
        {top.row.productName}
        {optionClause}
      </>
    )
  }

  let foot: ReactNode = null
  if (sales.adjustmentDelta !== null) {
    foot = `상품별 값은 계약 기준 · 합의 차액 ${formatSignedWon(sales.adjustmentDelta)}은 공구 단위라 상품에 나누지 않아요`
  } else if (adjusting) {
    foot = "조정 결과가 바뀌어도 상품별 값은 계약 기준 그대로 남아요"
  } else if (sales.estimated) {
    foot = "확정 수량 · 금액 · 리워드는 반품 처리 결과에 따라 줄어들 수 있어요"
  }
  const optionFoot = anyOptions
    ? "옵션 줄의 조회는 상품 단위로만 집계해 – · 상품 안 = 그 상품 확정 수량 대비"
    : null
  const notes = [foot, optionFoot].filter(Boolean)

  return (
    <K3Card
      title="상품 · 옵션별 성과"
      aside={sales.estimated ? "예정" : "확정 기준"}
      conclusion={conclusion}
    >
      {quantityTotal > 0 && rows.length > 1 && (
        <>
          <div className="mb-1.5 flex h-3 gap-0.5 overflow-hidden rounded-[6px]">
            {ranked.map(({ row }, rank) => (
              <i
                key={row.productId}
                className={cn("block h-full", PQ_COLORS[Math.min(rank, 3)])}
                style={{
                  width: `${(row.confirmedQuantity / quantityTotal) * 100}%`,
                }}
                title={`${row.productName} · ${formatNumber(row.confirmedQuantity)}개 · ${percentOf(row.confirmedQuantity, quantityTotal)}%`}
              />
            ))}
          </div>
          <div className="mb-3 flex flex-wrap gap-x-3.5 gap-y-1 text-[12px] text-sz-n-700 [&_b]:font-semibold [&_b]:text-sz-n-900">
            {ranked.map(({ row }, rank) => (
              <Legend key={row.productId} swatch={PQ_COLORS[Math.min(rank, 3)]}>
                {row.productName} <b>{formatNumber(row.confirmedQuantity)}개</b>{" "}
                {percentOf(row.confirmedQuantity, quantityTotal)}%
              </Legend>
            ))}
          </div>
        </>
      )}
      <table className="w-full border-collapse text-[12px]">
        <thead>
          <tr>
            <th className={TB_TH}>상품 · 옵션</th>
            <th className={cn(TB_TH, "text-right")}>상세 조회</th>
            <th className={cn(TB_TH, "text-right")}>주문</th>
            <th className={cn(TB_TH, "text-right")}>확정 수량</th>
            <th className={cn(TB_TH, "text-right")}>확정 금액</th>
            <th className={cn(TB_TH, "text-right")}>
              {rewardLabel(rewardItems)}
            </th>
            <th className={cn(TB_TH, "text-right")}>리워드</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <Fragment key={row.productId}>
              <tr>
                <td className={TB_TD}>{row.productName}</td>
                <td className={cn(TB_TD, TB_R)}>
                  {formatNumber(row.detailViews)}
                </td>
                <td className={cn(TB_TD, TB_R)}>{formatNumber(row.orders)}</td>
                <td className={cn(TB_TD, TB_R)}>
                  {formatNumber(row.confirmedQuantity)}개
                </td>
                <td className={cn(TB_TD, TB_R)}>
                  {formatWon(row.confirmedAmount)}
                </td>
                <td className={cn(TB_TD, TB_R)}>
                  {rewardText(rewardItems[index]) ?? "—"}
                </td>
                <td className={cn(TB_TD, TB_R)}>
                  <b className="font-semibold text-sz-n-900">
                    {formatWon(row.rewardAmount)}
                  </b>
                </td>
              </tr>
              {options[index].map(option => (
                <tr
                  key={`${row.productId}-${option.variantId ?? option.optionName}`}
                >
                  <td className={cn(TB_TD, "whitespace-nowrap")}>
                    <span className="pl-3 text-sz-n-600">
                      └ {option.optionName}
                    </span>{" "}
                    <span className="text-[12px] text-sz-n-500">
                      {option.extraPrice !== null &&
                        `${option.extraPrice >= 0 ? "+" : "−"}${formatWon(Math.abs(option.extraPrice))} · `}
                      상품 안{" "}
                      {option.ratioInProduct !== null
                        ? Math.round(option.ratioInProduct)
                        : percentOf(
                            option.confirmedQuantity,
                            row.confirmedQuantity
                          )}
                      %
                    </span>
                  </td>
                  <td className={cn(TB_TD, TB_R, "text-sz-n-400")}>–</td>
                  <td className={cn(TB_TD, TB_R)}>
                    {formatNumber(option.orders)}
                  </td>
                  <td className={cn(TB_TD, TB_R)}>
                    {formatNumber(option.confirmedQuantity)}개
                  </td>
                  <td className={cn(TB_TD, TB_R)}>
                    {formatWon(option.confirmedAmount)}
                  </td>
                  <td className={cn(TB_TD, TB_R)}>
                    {rewardText({
                      myRewardRate: row.rewardRate,
                      unitReward: option.unitReward ?? row.unitReward,
                    }) ?? "—"}
                  </td>
                  <td className={cn(TB_TD, TB_R)}>
                    {formatWon(option.rewardAmount)}
                  </td>
                </tr>
              ))}
            </Fragment>
          ))}
        </tbody>
        {rows.length > 1 && (
          <tfoot>
            <tr className="font-semibold text-sz-n-900">
              <td className="border-t border-sz-n-200 pb-3 pt-2.5">
                {contractBasis ? "합계 · 계약 기준" : "합계"}
              </td>
              <td className={cn("border-t border-sz-n-200 pb-3 pt-2.5", TB_R)}>
                {formatNumber(sum(row => row.detailViews))}
              </td>
              <td className={cn("border-t border-sz-n-200 pb-3 pt-2.5", TB_R)}>
                {formatNumber(sum(row => row.orders))}
              </td>
              <td className={cn("border-t border-sz-n-200 pb-3 pt-2.5", TB_R)}>
                {formatNumber(sum(row => row.confirmedQuantity))}개
              </td>
              <td className={cn("border-t border-sz-n-200 pb-3 pt-2.5", TB_R)}>
                {formatWon(sum(row => row.confirmedAmount))}
              </td>
              <td className="border-t border-sz-n-200 pb-3 pt-2.5" />
              <td className={cn("border-t border-sz-n-200 pb-3 pt-2.5", TB_R)}>
                {formatWon(rewardTotal)}
              </td>
            </tr>
          </tfoot>
        )}
      </table>
      {notes.length > 0 && <K3Note>{notes.join(" · ")}</K3Note>}
    </K3Card>
  )
}

// ------------------------------------------------------------------ 구매 소비자

/** 시안 `.glg` — 범례 한 칸 */
function Legend(props: { swatch: string; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <i className={cn("inline-block size-2 rounded-[2px]", props.swatch)} />
      {props.children}
    </span>
  )
}

/**
 * 구매 소비자 — 구매 소비자 · 신규 · 재구매 + 성별(여 · 남 누적 한 줄) + 연령대 막대(여 · 남 누적 · 값은 인원).
 * 막대는 가장 많은 구간을 트랙 끝으로 둔다. 5명 미만은 숫자 대신 「5명 미만」.
 * 표본이 공개 최소치보다 적으면 서버가 분포를 비공개로 내린다(식별 방지).
 */
export function ConsumersCard(props: {
  consumers: CreatorPerformanceConsumers
  confirmedOrderCount: number
}) {
  const { consumers, confirmedOrderCount } = props
  const { distribution } = consumers
  const genders = distribution.genders
  const groups = distribution.ageGroups
  const maxCount = Math.max(0, ...groups.map(group => group.count))
  const topGroup =
    groups.find(group => group.count === maxCount && maxCount > 0) ?? null

  let topLabel: string | null = null
  if (topGroup && !distribution.suppressed) {
    const female = topGroup.female ?? 0
    const male = topGroup.male ?? 0
    topLabel =
      female === male
        ? topGroup.label
        : `${topGroup.label} ${female > male ? "여성" : "남성"}`
  }
  const repeatShare =
    consumers.buyerCount > 0
      ? Math.round((consumers.repeatBuyerCount / consumers.buyerCount) * 100)
      : null

  const conclusion = topLabel ? (
    <>
      <Em>{topLabel}</Em>
      {subjectJosa(topLabel)} 가장 많이 샀어요
      {!consumers.estimated && repeatShare !== null && repeatShare > 0
        ? ` · ${repeatShare}%는 다시 산 분이에요`
        : ""}
    </>
  ) : undefined

  return (
    <K3Card
      title="구매 소비자"
      aside={`구매확정 ${formatNumber(confirmedOrderCount)}건 기준${consumers.estimated ? " · 예정" : ""}`}
      conclusion={conclusion}
    >
      <MiniRow
        items={[
          {
            label: "구매 소비자",
            value: `${formatNumber(consumers.buyerCount)}명`,
          },
          {
            label: "신규",
            value: `${formatNumber(consumers.newBuyerCount)}명`,
          },
          {
            label: "재구매",
            value: `${formatNumber(consumers.repeatBuyerCount)}명`,
          },
        ]}
      />

      {distribution.suppressed || !genders ? (
        <p className="m-0 rounded-[6px] border border-dashed border-sz-n-300 px-5 py-5 text-center text-[12px] text-sz-n-500">
          구매 소비자가 {formatNumber(distribution.minimumSampleSize)}명
          미만이라 성별 · 연령대 분포를 표시하지 않아요
        </p>
      ) : (
        <>
          <SubTitle>성별</SubTitle>
          <div className="my-1.5 flex h-2.5 overflow-hidden rounded-[5px]">
            <i
              className="block h-full bg-sz-data-female"
              style={{ width: `${genders.female ?? 0}%` }}
            />
            <i
              className="ml-0.5 block h-full bg-sz-data-male"
              style={{ width: `${genders.male ?? 0}%` }}
            />
          </div>
          <div className="mb-0.5 mt-1.5 flex gap-3.5 text-[12px] text-sz-n-700 [&_b]:font-semibold [&_b]:text-sz-n-900">
            <Legend swatch="bg-sz-data-female">
              여성 <b>{formatWholeRate(genders.female)}</b>
            </Legend>
            <Legend swatch="bg-sz-data-male">
              남성 <b>{formatWholeRate(genders.male)}</b>
            </Legend>
          </div>

          <SubTitle className="mt-3">연령대 · 성별</SubTitle>
          {groups.map(group => {
            const female = group.female ?? 0
            const male = group.male ?? 0
            const known = female + male
            const counts = ageGenderCounts(group, distribution.sampleSize)
            return (
              <div
                key={group.label}
                className="grid grid-cols-[72px_minmax(0,1fr)_170px] items-center gap-2.5 py-1.5 text-[13px]"
              >
                <span className="text-sz-n-700">{group.label}</span>
                <span className="h-2.5 rounded-[5px] bg-sz-n-100">
                  <span
                    className="flex h-full overflow-hidden rounded-[5px]"
                    style={{ width: `${barWidth(group.count, maxCount)}%` }}
                  >
                    <i
                      className="block h-full bg-sz-data-female"
                      style={{ width: `${barWidth(female, known)}%` }}
                    />
                    <i
                      className="block h-full bg-sz-data-male"
                      style={{ width: `${barWidth(male, known)}%` }}
                    />
                  </span>
                </span>
                <span className="text-right font-medium tabular-nums text-sz-n-900">
                  {formatHeadcount(group.count)}
                  <small className="ml-1 text-[11px] font-normal text-sz-n-500">
                    {counts
                      ? `여 ${formatHeadcount(counts.female).replace(/명$/, "")} · 남 ${formatHeadcount(counts.male).replace(/명$/, "")}`
                      : `여 · 남 ${NOT_READY}`}
                  </small>
                </span>
              </div>
            )
          })}
          <K3Note>
            구매 소비자 {formatNumber(distribution.sampleSize)}명 기준 인원 ·
            5명 미만은 「5명 미만」으로 표시
            {genders.unknownCount > 0
              ? ` · 성별 미확인 ${formatNumber(genders.unknownCount)}명 제외`
              : ""}
          </K3Note>
        </>
      )}
    </K3Card>
  )
}

// ------------------------------------------------------------------ 팔로워

/** 팔로워 vs 비팔로워 — 이 공구 기간의 스냅샷. 추이 · 구성의 정본은 쇼룸 관리 › 쇼룸 현황 */
export function FollowersCard(props: {
  followers: CreatorPerformanceFollowers
  followerBuyerRate: number | null
  onShowroomStats: () => void
}) {
  const { followers, followerBuyerRate, onShowroomStats } = props
  const a = followers.follower.conversionRate
  const b = followers.nonFollower.conversionRate

  let conclusion: ReactNode
  if (a !== null && b !== null && a > 0 && b > 0) {
    if (a === b) {
      conclusion = <>팔로워와 비팔로워의 구매전환율이 같아요</>
    } else {
      const [high, low, highName, lowName] =
        a > b ? [a, b, "팔로워", "비팔로워"] : [b, a, "비팔로워", "팔로워"]
      conclusion = (
        <>
          {highName}의 구매전환율이 {lowName}보다{" "}
          <Em>{(high / low).toFixed(1)}배</Em> 높아요
        </>
      )
    }
  }

  const sides = [
    { label: "팔로워", side: followers.follower },
    { label: "비팔로워", side: followers.nonFollower },
  ]

  return (
    <K3Card title="팔로워" aside="팔로워 vs 비팔로워" conclusion={conclusion}>
      <MiniRow
        items={[
          {
            label: "공구 기간 증감",
            value: `${formatSigned(followers.delta)}명`,
          },
          {
            label: "종료 시점",
            value: `${formatNumber(followers.countAtEnd)}명`,
          },
          {
            label: "구매 소비자 중 팔로워",
            value: formatRate(followerBuyerRate),
          },
        ]}
      />
      <table className="w-full border-collapse text-[12px]">
        <thead>
          <tr>
            <th className={TB_TH}>구분</th>
            <th className={cn(TB_TH, "text-right")}>쇼룸 방문</th>
            <th className={cn(TB_TH, "text-right")}>주문</th>
            <th className={cn(TB_TH, "text-right")}>구매전환율</th>
          </tr>
        </thead>
        <tbody>
          {sides.map(({ label, side }) => (
            <tr key={label} className="[&:last-child>td]:border-b-0">
              <td className={TB_TD}>{label}</td>
              <td className={cn(TB_TD, TB_R)}>{formatNumber(side.visitors)}</td>
              <td className={cn(TB_TD, TB_R)}>{formatNumber(side.orders)}</td>
              <td className={cn(TB_TD, TB_R)}>
                <b className="font-semibold text-sz-n-900">
                  {formatRate(side.conversionRate)}
                </b>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <K3Note>
        팔로워 추이 · 구성은{" "}
        <button
          type="button"
          onClick={onShowroomStats}
          className="cursor-pointer text-sz-accent-600 underline"
        >
          쇼룸 관리 › 쇼룸 현황
        </button>
        에서
      </K3Note>
    </K3Card>
  )
}
