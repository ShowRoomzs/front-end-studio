import { useGetShowroomName } from "@/common/hooks/useGetShowroomName"
import { parseServerDateTime } from "@/common/utils/formatDate"
import { Button } from "@/components/ui/button"
import type { CreatorPerformanceDetail } from "@/features/performance/types"
import {
  contentDaily,
  contentHourly,
  postMeta,
  productOptions,
  stageDates,
} from "@/features/performance/utils/devFill"
import {
  DASH,
  formatNumber,
  formatRate,
  formatRewardRate,
  formatSigned,
} from "@/features/performance/utils/format"
import { cn } from "@/lib/utils"
import dayjs from "dayjs"
import { Printer, X } from "lucide-react"
import { useEffect, type ReactNode } from "react"
import { createPortal } from "react-dom"

/*
  R1 공구 성과 보고서(1220 · 견본 `5_샘플_PDF/SHOWROOMZ_성과보고서_견본_스튜디오_v0_9.pdf` · p1 ~ p4).

  **개발 서버 전용 미리보기다.** 정본은 서버가 만든 PDF(요청서 AD · 설계서 63
  `GET /v1/creator/performance/{id}/report` — 계약서 PDF와 같은 Thymeleaf + Playwright 렌더, 정산 확정 전 409)이고,
  API가 생기면 [성과 보고서 다운로드]는 그 파일(blob)을 `SHOWROOMZ_성과보고서_{공구번호}.pdf`로 내려받기만 한다.
  그 전까지 이 화면은 견본 4쪽 틀을 지금 응답(+ 개발 목업)으로 그려 확인용으로 쓰고, [인쇄 · PDF로 저장]은
  브라우저 인쇄(A4)로 같은 파일명을 제안한다. 배포본 번들에는 실리지 않는다(`PerformancePanel`이 DEV에서만 불러온다).
*/

const WEEKDAY = ["일", "월", "화", "수", "목", "금", "토"]
const ACCENT = "var(--sz-accent-500)"
const ACCENT_LIGHT = "var(--sz-accent-100)"
const NAVY = "var(--sz-n-900)"

function won(value: number | null | undefined) {
  return value === null || value === undefined ? DASH : formatNumber(value)
}

function pct(part: number, whole: number, digits = 0) {
  if (whole <= 0) return 0
  const value = (part / whole) * 100
  return digits ? Number(value.toFixed(digits)) : Math.round(value)
}

// ------------------------------------------------------------------ 원자

/** 쪽(A4) — 머리 줄은 1쪽만, 바닥 줄은 모든 쪽 */
function Page(props: {
  index: number
  total: number
  foot: string
  children: ReactNode
}) {
  return (
    <section className="sz-report-page relative mx-auto mb-6 flex h-[297mm] w-[210mm] flex-col bg-white px-[14mm] pb-[12mm] pt-[12mm] text-sz-n-900 shadow-[0_2px_12px_rgba(0,0,0,.12)]">
      <div className="flex-1">{props.children}</div>
      <div className="flex justify-between text-[9px] text-sz-n-500">
        <span>
          <b className="font-bold text-sz-accent-500">SHOWROOMZ</b> ·{" "}
          {props.foot}
        </span>
        <span>
          {props.index} / {props.total}
        </span>
      </div>
    </section>
  )
}

/** 시안 `01 공구 개요` — 번호 상자 + 제목 + 오른쪽 보조 + 굵은 밑줄 */
function Section(props: {
  no: string
  title: string
  aside?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cn("mb-6", props.className)}>
      <div className="mb-3 flex items-center justify-between border-b-[1.5px] border-sz-n-900 pb-2">
        <h2 className="m-0 flex items-center gap-2 text-[15px] font-bold">
          <span className="inline-flex h-[18px] min-w-6 items-center justify-center bg-sz-n-900 px-1 text-[10px] font-bold text-white">
            {props.no}
          </span>
          {props.title}
        </h2>
        {props.aside && (
          <span className="text-[10px] text-sz-n-500">{props.aside}</span>
        )}
      </div>
      {props.children}
    </div>
  )
}

function Note(props: { children: ReactNode }) {
  return <p className="m-0 mt-2 text-[9px] text-sz-n-500">{props.children}</p>
}

function Swatch(props: { color: string }) {
  return (
    <i
      className="inline-block size-2.5 shrink-0"
      style={{ background: props.color }}
    />
  )
}

/** 도넛(SVG) — 가운데 큰 값 · 작은 설명 */
function Donut(props: {
  segments: Array<{ value: number; color: string }>
  center: ReactNode
  caption: string
  size?: number
}) {
  const size = props.size ?? 120
  const r = 42
  const c = 2 * Math.PI * r
  const total = props.segments.reduce((t, s) => t + s.value, 0) || 1
  const lengths = props.segments.map(s => (s.value / total) * c)
  const offsets = lengths.map((_, i) =>
    lengths.slice(0, i).reduce((t, l) => t + l, 0)
  )
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="size-full -rotate-90">
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke="var(--sz-n-100)"
          strokeWidth="14"
        />
        {props.segments.map((segment, index) => (
          <circle
            key={index}
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke={segment.color}
            strokeWidth="14"
            strokeDasharray={`${lengths[index]} ${c - lengths[index]}`}
            strokeDashoffset={-offsets[index]}
          />
        ))}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <b className="text-[17px] font-bold leading-tight">{props.center}</b>
        <span className="text-[8px] text-sz-n-500">{props.caption}</span>
      </div>
    </div>
  )
}

function LegendRow(props: { color: string; label: string; value: ReactNode }) {
  return (
    <div className="flex items-center gap-2 text-[11px]">
      <Swatch color={props.color} />
      <span className="text-sz-n-500">{props.label}</span>
      <b className="font-bold">{props.value}</b>
    </div>
  )
}

const TH =
  "border-b border-sz-n-300 px-2 py-1.5 text-left text-[9px] font-medium text-sz-n-500"
const TD = "border-b border-sz-n-100 px-2 py-1.5 text-[10.5px]"
const R = "text-right tabular-nums"

// ------------------------------------------------------------------ 본문

export default function PerformanceReport(props: {
  detail: CreatorPerformanceDetail
  onClose: () => void
}) {
  const { detail, onClose } = props
  const { groupBuy, kpi, funnel, sales, consumers, followers, reward } = detail
  const showroom = useGetShowroomName().data?.showroomName ?? "내 쇼룸"
  const post = detail.traffic.post
  const meta = postMeta(detail)
  const daily = contentDaily(detail) ?? []
  const hourly = contentHourly(detail) ?? []
  const dates = stageDates(detail)
  const fileName = `SHOWROOMZ_성과보고서_${groupBuy.groupBuyNumber}`

  const start = parseServerDateTime(groupBuy.periodStartAt)
  const end = parseServerDateTime(groupBuy.periodEndAt)
  const dayCount = end.startOf("day").diff(start.startOf("day"), "day") + 1
  const confirmedYear = dates
    ? `${end.format("YYYY")}.${dates.confirmedAt}`
    : DASH
  const foot = `${showroom} · ${groupBuy.groupBuyTitle} 성과 보고서 · 대외비`

  // 상품 · 옵션
  const products = sales.products
  const options = products.map((row, index) => productOptions(row, index))
  const quantityTotal = products.reduce((t, p) => t + p.confirmedQuantity, 0)
  const amountTotal = products.reduce((t, p) => t + p.confirmedAmount, 0)
  const detailViewTotal = products.reduce((t, p) => t + p.detailViews, 0)
  const orderTotal = products.reduce((t, p) => t + p.orders, 0)
  const ranked = [...products].sort(
    (a, b) => b.confirmedQuantity - a.confirmedQuantity
  )
  const top = ranked[0]
  const topOptions = top ? options[products.indexOf(top)] : null
  const rates = [...new Set(products.map(p => p.rewardRate))]
  const rateText =
    rates.length === 1
      ? formatRewardRate(rates[0])
      : products
          .map(p => `${p.productName} ${formatRewardRate(p.rewardRate)}`)
          .join(" · ")
  const productColors = [
    ACCENT,
    ACCENT_LIGHT,
    "var(--sz-n-300)",
    "var(--sz-n-200)",
  ]

  // 수량 막대(옵션이 있으면 옵션 단위로 쪼갠다)
  const quantityParts = products.flatMap((row, index) => {
    const list = options[index]
    return list && list.length > 0
      ? list.map(o => ({
          label: `${row.productName} ${o.optionName}`,
          quantity: o.confirmedQuantity,
        }))
      : [{ label: row.productName, quantity: row.confirmedQuantity }]
  })

  // 리워드
  const salesReward =
    reward.finalRewardAmount ?? sales.contractRewardAmount ?? 0
  const fixedFee = reward.fixedFeeAmount
  const totalReward = reward.totalRewardAmount ?? salesReward + fixedFee

  // 일자별
  const dailySalesTotal = daily.reduce((t, d) => t + d.confirmedSalesAmount, 0)
  const peak = (values: Array<number>) => {
    const max = Math.max(0, ...values)
    return max > 0 ? `${values.indexOf(max)}시` : DASH
  }
  const hourlyByDate = new Map(hourly.map(h => [h.date, h]))

  // 소비자
  const genders = consumers.distribution.suppressed
    ? null
    : consumers.distribution.genders
  const ageGroups = consumers.distribution.ageGroups
  const ageMax = Math.max(0, ...ageGroups.map(g => g.count))
  const topAge = ageGroups.find(g => g.count === ageMax && ageMax > 0)
  const sample = consumers.distribution.sampleSize

  const followerRateA = followers.follower.conversionRate
  const followerRateB = followers.nonFollower.conversionRate
  const followerTimes =
    followerRateA && followerRateB
      ? (followerRateA / followerRateB).toFixed(1)
      : null

  // 인쇄 — 이 미리보기만 A4로 찍고, 파일 이름은 문서 제목으로 제안한다
  const print = () => {
    const previous = document.title
    document.title = fileName
    const restore = () => {
      document.title = previous
      window.removeEventListener("afterprint", restore)
    }
    window.addEventListener("afterprint", restore)
    window.print()
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    document.addEventListener("keydown", onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.removeEventListener("keydown", onKey)
      document.body.style.overflow = overflow
    }
  }, [onClose])

  const kpiCells: Array<{
    label: string
    value: ReactNode
    sub: string
    accent?: boolean
  }> = [
    {
      label: "확정 거래액",
      value: (
        <>
          {won(kpi.confirmedSales.value)}
          <small className="text-[11px]">원</small>
        </>
      ),
      sub: `구매확정 ${formatNumber(funnel.confirmedOrderCount)}건 · ${formatNumber(quantityTotal)}개`,
      accent: true,
    },
    {
      label: "구매전환율",
      value: formatRate(kpi.conversionRate.value),
      sub: `구매확정 ÷ 쇼룸 방문 ${formatNumber(funnel.visitorCount)}명`,
    },
    {
      label: "재구매율",
      value: formatRate(kpi.repeatRate.value),
      sub: kpi.repeatRate.basis,
    },
    {
      label: "리워드 합계",
      value: (
        <>
          {won(totalReward)}
          <small className="text-[11px]">원</small>
        </>
      ),
      sub: `판매 ${won(salesReward)} + 고정 ${won(fixedFee)}`,
      accent: true,
    },
    {
      label: "게시물 조회",
      value: post ? `${formatNumber(post.impressions)}회` : DASH,
      sub: post
        ? `고유 조회 ${formatNumber(post.uniqueViewers)}명`
        : "게시물 없음",
    },
    {
      label: "팔로워 증감",
      value: `${formatSigned(followers.delta)}명`,
      sub: `종료 시점 ${formatNumber(followers.countAtEnd)}명`,
    },
    {
      label: "구매 소비자 중 팔로워",
      value: formatRate(consumers.followerBuyerRate),
      sub: "결제 시점 팔로워 기준",
    },
    {
      label: "쇼룸 방문",
      value: `${formatNumber(funnel.visitorCount)}명`,
      sub: "공구 기간 고유 방문자",
    },
  ]

  const funnelRows = [
    {
      label: "쇼룸 방문",
      value: funnel.visitorCount,
      unit: "명",
      note: "시작",
      color: ACCENT_LIGHT,
      dark: false,
    },
    {
      label: "주문",
      value: funnel.orderCount,
      unit: "건",
      note: `${formatRate(pct(funnel.orderCount, funnel.visitorCount, 1))} 방문 대비`,
      color: ACCENT,
      dark: true,
    },
    {
      label: "구매확정",
      value: funnel.confirmedOrderCount,
      unit: "건",
      note: `${formatRate(funnel.confirmedRate)} 주문 대비`,
      color: NAVY,
      dark: true,
    },
  ]

  // 콘텐츠 콤보 차트(막대 = 확정 거래액 만원 · 선 = 게시물 조회)
  const chartW = 1000
  const chartH = 220
  const salesMax = Math.max(
    1,
    ...daily.map(d => d.confirmedSalesAmount / 10000)
  )
  const viewMax = Math.max(1, ...daily.map(d => d.postViews))
  const slot = daily.length ? chartW / daily.length : chartW
  const linePoints = daily
    .map(
      (d, i) =>
        `${slot * i + slot / 2},${chartH - (d.postViews / viewMax) * (chartH - 20)}`
    )
    .join(" ")

  const body = (
    <div className="sz-report-print fixed inset-0 z-[1000] overflow-auto bg-sz-n-200">
      <style>{`
        @media print {
          @page { size: A4; margin: 0 }
          body > *:not(.sz-report-print) { display: none !important }
          .sz-report-print { position: static !important; overflow: visible !important; background: #fff !important }
          .sz-report-toolbar { display: none !important }
          .sz-report-page { margin: 0 !important; box-shadow: none !important; break-after: page }
          .sz-report-print * { -webkit-print-color-adjust: exact; print-color-adjust: exact }
        }
      `}</style>
      <div className="sz-report-toolbar sticky top-0 z-10 mb-6 flex items-center justify-between gap-3 bg-white px-6 py-3 shadow-sm">
        <div className="min-w-0">
          <b className="text-[14px] font-semibold text-sz-n-900">
            성과 보고서 미리보기
          </b>
          <span className="ml-2 text-[12px] text-sz-n-500">
            개발 서버 전용 · 서버 PDF(AD) 전 확인용 · {fileName}.pdf
          </span>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button onClick={print}>
            <Printer className="size-3.5" aria-hidden />
            인쇄 · PDF로 저장
          </Button>
          <Button variant="outline" onClick={onClose}>
            <X className="size-3.5" aria-hidden />
            닫기
          </Button>
        </div>
      </div>

      {/* ------------------------------------------------------------ 1쪽 */}
      <Page index={1} total={4} foot={foot}>
        <div className="mb-5 flex justify-between border-b border-sz-n-200 pb-2 text-[10px]">
          <span>
            <b className="font-bold">SHOWROOMZ</b> 공구 성과 보고서
          </span>
          <span className="text-sz-n-600">{showroom} 귀중 · 대외비</span>
        </div>
        <h1 className="m-0 text-[24px] font-bold">
          {groupBuy.groupBuyTitle} 성과 보고서
        </h1>
        <p className="m-0 mt-1 text-[11px] text-sz-n-600">
          브랜드 {groupBuy.brandName} · {start.format("YYYY.MM.DD")} ~{" "}
          {end.format("MM.DD")} ({dayCount}일)
        </p>
        <div className="mb-6 mt-4 grid grid-cols-[1.4fr_1fr_1fr_1fr] border-y border-t-2 border-sz-n-900 border-b-sz-n-200">
          {[
            ["공구 번호", groupBuy.groupBuyNumber],
            ["정산 확정", confirmedYear],
            ["발행일", dayjs().format("YYYY.MM.DD")],
            ["판매 채널", `${showroom} 쇼룸`],
          ].map(([label, value]) => (
            <div
              key={label}
              className="px-0 py-2.5 [&+&]:border-l [&+&]:border-sz-n-200 [&+&]:pl-3"
            >
              <span className="block text-[9px] text-sz-n-500">{label}</span>
              <b className="text-[12px] font-bold">{value}</b>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-8">
          <Section no="01" title="공구 개요" className="mb-4">
            {[
              [
                "판매 상품",
                <>
                  {products.map(p => p.productName).join(" · ")}{" "}
                  <span className="text-sz-n-500">{products.length}종</span>
                </>,
              ],
              [
                "계약 조건",
                <>
                  판매 리워드 <b>{rateText}</b> · 고정 지급비{" "}
                  <b>{won(fixedFee)}원</b>
                </>,
              ],
              [
                "진행 결과",
                dates
                  ? `${end.format("MM.DD")} 종료 → ${dates.collectedAt} 주문 종결 → ${dates.confirmedAt} 정산 확정`
                  : `${end.format("MM.DD")} 종료 → 정산 확정`,
              ],
            ].map(([label, value], index) => (
              <div
                key={index}
                className="grid grid-cols-[64px_1fr] gap-2 border-b border-sz-n-100 py-2 text-[11px]"
              >
                <span className="text-[10px] text-sz-n-500">{label}</span>
                <span>{value}</span>
              </div>
            ))}
          </Section>
          <Section no="02" title="성과 요약" className="mb-4">
            <ol className="m-0 list-none p-0 text-[11px]">
              {[
                <>
                  방문 {formatNumber(funnel.visitorCount)}명 중{" "}
                  {formatNumber(funnel.confirmedOrderCount)}건 구매확정,{" "}
                  <b className="text-sz-accent-500">
                    구매전환율 {formatRate(kpi.conversionRate.value)} · 거래액{" "}
                    {formatNumber(Math.round(amountTotal / 10000))}만원
                  </b>
                </>,
                post ? (
                  <>
                    게시물 조회의{" "}
                    <b className="text-sz-accent-500">
                      {formatRate(post.productViewRate)}
                    </b>
                    가 상품 상세로 이동, 이어진 주문 {formatNumber(post.orders)}
                    건
                  </>
                ) : (
                  <>공구 게시물 없이 진행</>
                ),
                <>
                  공구 기간{" "}
                  <b className="text-sz-accent-500">
                    팔로워 {formatSigned(followers.delta)}명
                  </b>
                  {followerTimes
                    ? `, 팔로워 구매전환율이 비팔로워의 ${followerTimes}배`
                    : ""}
                </>,
              ].map((line, index) => (
                <li
                  key={index}
                  className="flex gap-2 border-b border-sz-n-100 py-2"
                >
                  <b>{index + 1}.</b>
                  <span>{line}</span>
                </li>
              ))}
            </ol>
          </Section>
        </div>

        <div className="mb-6 grid grid-cols-4 border-y border-t-2 border-sz-n-900 border-b-sz-n-200">
          {kpiCells.map((cell, index) => (
            <div
              key={cell.label}
              className={cn(
                "px-2 py-2.5",
                index % 4 !== 0 && "border-l border-sz-n-200",
                index >= 4 && "border-t border-sz-n-200"
              )}
            >
              <span className="block text-[9.5px] text-sz-n-600">
                {cell.label}
              </span>
              <b
                className={cn(
                  "block text-[18px] font-bold tabular-nums",
                  cell.accent && "text-sz-accent-500"
                )}
              >
                {cell.value}
              </b>
              <span className="text-[8.5px] text-sz-n-500">{cell.sub}</span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-[1.6fr_1fr] gap-8">
          <Section no="03" title="전환 단계" aside="쇼룸 방문 → 구매확정">
            {funnelRows.map(row => (
              <div key={row.label} className="mb-1.5 flex items-center gap-2">
                <div
                  className={cn(
                    "flex h-7 items-center justify-between px-2.5 text-[10.5px]",
                    row.dark ? "text-white" : "text-sz-n-900"
                  )}
                  style={{
                    background: row.color,
                    // 막대 길이는 단계 구분용(실제 비율이면 주문 · 확정이 너무 짧다 — 견본 그대로)
                    width:
                      row.label === "쇼룸 방문"
                        ? "88%"
                        : row.label === "주문"
                          ? "58%"
                          : "52%",
                  }}
                >
                  <b>{row.label}</b>
                  <span>
                    {formatNumber(row.value)}
                    {row.unit}
                  </span>
                </div>
                <span className="text-[9.5px] text-sz-n-500">{row.note}</span>
              </div>
            ))}
            <Note>
              주문 {formatNumber(funnel.orderCount)}건 = 구매확정{" "}
              {formatNumber(funnel.confirmedOrderCount)} + 취소{" "}
              {formatNumber(funnel.cancelCount)} + 반품{" "}
              {formatNumber(funnel.returnCount)}
              {funnel.deliveryExceptionCount > 0
                ? ` + 배송 예외 ${formatNumber(funnel.deliveryExceptionCount)}`
                : ""}{" "}
              · 막대 길이는 단계 구분용
            </Note>
          </Section>
          <Section no="04" title="상품별 수량 비중">
            <div className="flex items-center gap-4">
              <Donut
                segments={ranked.map((p, i) => ({
                  value: p.confirmedQuantity,
                  color: productColors[Math.min(i, 3)],
                }))}
                center={`${formatNumber(quantityTotal)}개`}
                caption="확정 수량"
                size={110}
              />
              <div className="flex flex-col gap-1.5">
                {ranked.map((p, i) => (
                  <LegendRow
                    key={p.productId}
                    color={productColors[Math.min(i, 3)]}
                    label={p.productName}
                    value={`${formatNumber(p.confirmedQuantity)}개 · ${pct(p.confirmedQuantity, quantityTotal)}%`}
                  />
                ))}
              </div>
            </div>
          </Section>
        </div>
      </Page>

      {/* ------------------------------------------------------------ 2쪽 */}
      <Page index={2} total={4} foot={foot}>
        <Section no="05" title="상품 · 옵션별 성과" aside="확정 기준">
          {top && (
            <p className="m-0 mb-2 text-[12px] font-semibold">
              판매 수량 {formatNumber(quantityTotal)}개 중{" "}
              <span className="text-sz-accent-500">
                {top.productName} {pct(top.confirmedQuantity, quantityTotal)}%
              </span>
              {topOptions && topOptions.length > 1
                ? `였고, 그 안에서는 ${topOptions
                    .map(
                      o =>
                        `${o.optionName} ${pct(o.confirmedQuantity, top.confirmedQuantity)}%`
                    )
                    .join(" · ")}였어요`
                : "였어요"}
            </p>
          )}
          <div className="flex h-2.5 overflow-hidden">
            {quantityParts.map((part, i) => (
              <i
                key={part.label}
                className="block h-full"
                style={{
                  width: `${pct(part.quantity, quantityTotal, 1)}%`,
                  background: productColors[Math.min(i, 3)],
                }}
              />
            ))}
          </div>
          <div className="mb-3 mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
            {quantityParts.map((part, i) => (
              <LegendRow
                key={part.label}
                color={productColors[Math.min(i, 3)]}
                label={part.label}
                value={`${formatNumber(part.quantity)}개 · ${pct(part.quantity, quantityTotal)}%`}
              />
            ))}
          </div>
          <table className="w-full border-collapse border-t-[1.5px] border-sz-n-900">
            <thead>
              <tr>
                <th className={TH}>상품 · 옵션</th>
                <th className={cn(TH, "text-right")}>상세 조회</th>
                <th className={cn(TH, "text-right")}>주문</th>
                <th className={cn(TH, "text-right")}>확정 수량</th>
                <th className={cn(TH, "text-right")}>수량 비중</th>
                <th className={cn(TH, "text-right")}>확정 거래액(원)</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p, index) => (
                <FragmentRows key={p.productId}>
                  <tr>
                    <td className={cn(TD, "font-semibold")}>
                      {p.productName}
                      {!options[index] && (
                        <span className="ml-1 text-[9px] font-normal text-sz-n-500">
                          옵션 없음
                        </span>
                      )}
                    </td>
                    <td className={cn(TD, R)}>{formatNumber(p.detailViews)}</td>
                    <td className={cn(TD, R)}>{formatNumber(p.orders)}</td>
                    <td className={cn(TD, R, "font-semibold")}>
                      {formatNumber(p.confirmedQuantity)}개
                    </td>
                    <td
                      className={cn(TD, R, "font-semibold text-sz-accent-500")}
                    >
                      {pct(p.confirmedQuantity, quantityTotal)}%
                    </td>
                    <td className={cn(TD, R, "font-semibold")}>
                      {formatNumber(p.confirmedAmount)}
                    </td>
                  </tr>
                  {options[index]?.map(o => (
                    <tr key={o.optionName}>
                      <td className={cn(TD, "pl-4 text-[10px]")}>
                        └ {o.optionName} +{formatNumber(o.extraPrice)}원 · 상품
                        안 {pct(o.confirmedQuantity, p.confirmedQuantity)}%
                      </td>
                      <td className={cn(TD, R, "text-sz-n-400")}>-</td>
                      <td className={cn(TD, R)}>{formatNumber(o.orders)}</td>
                      <td className={cn(TD, R)}>
                        {formatNumber(o.confirmedQuantity)}개
                      </td>
                      <td className={cn(TD, R)}>
                        {pct(o.confirmedQuantity, quantityTotal)}%
                      </td>
                      <td className={cn(TD, R)}>
                        {formatNumber(o.confirmedAmount)}
                      </td>
                    </tr>
                  ))}
                </FragmentRows>
              ))}
            </tbody>
            <tfoot>
              <tr className="font-bold">
                <td className={cn(TD, "border-t-[1.5px] border-t-sz-n-900")}>
                  합계
                </td>
                <td className={cn(TD, R, "border-t-[1.5px] border-t-sz-n-900")}>
                  {formatNumber(detailViewTotal)}
                </td>
                <td className={cn(TD, R, "border-t-[1.5px] border-t-sz-n-900")}>
                  {formatNumber(orderTotal)}
                </td>
                <td className={cn(TD, R, "border-t-[1.5px] border-t-sz-n-900")}>
                  {formatNumber(quantityTotal)}개
                </td>
                <td className={cn(TD, R, "border-t-[1.5px] border-t-sz-n-900")}>
                  100%
                </td>
                <td className={cn(TD, R, "border-t-[1.5px] border-t-sz-n-900")}>
                  {formatNumber(amountTotal)}
                </td>
              </tr>
            </tfoot>
          </table>
          <Note>
            조회는 상품 단위로만 집계(옵션 줄 -) · 수량 비중 = 전체{" "}
            {formatNumber(quantityTotal)}개 대비 · 상품 안 = 그 상품 확정 수량
            대비
          </Note>
        </Section>

        <Section
          no="06"
          title="콘텐츠 성과"
          aside="쇼룸 안 지표 · 인스타그램 수치 미포함"
        >
          {post ? (
            <>
              <div className="mb-3 flex items-center justify-between rounded-[8px] bg-sz-n-50 px-4 py-3">
                <div>
                  <b className="block text-[12px] font-bold">
                    {meta?.title ?? "공구 게시물"}
                  </b>
                  <span className="text-[10px] text-sz-n-500">
                    {meta?.postedAt
                      ? `${parseServerDateTime(meta.postedAt).format("YYYY.MM.DD HH:mm")} 등록 · `
                      : ""}
                    {start.format("MM.DD")} ~ {end.format("MM.DD")} 노출
                  </span>
                </div>
                <span className="bg-sz-accent-50 px-2 py-1 text-[9.5px] font-semibold text-sz-accent-500">
                  공구 게시물 1건
                </span>
              </div>
              <div className="mb-4 grid grid-cols-[1fr_44px_1fr_44px_1fr] items-center">
                {[
                  {
                    label: "게시물 조회",
                    value: `${formatNumber(post.impressions)}회`,
                    sub: `고유 ${formatNumber(post.uniqueViewers)}명 · 좋아요 ${formatNumber(post.likes)}`,
                  },
                  {
                    label: "상품 상세 이동",
                    value: `${formatNumber(post.productViews)}회`,
                    sub: "게시물을 본 사람 대비",
                  },
                  {
                    label: "이어진 주문",
                    value: `${formatNumber(post.orders)}건`,
                    sub: `전체 주문 ${formatNumber(funnel.orderCount)}건의 ${formatRate(pct(post.orders, funnel.orderCount, 1))}`,
                    last: true,
                  },
                ].flatMap((box, index) => {
                  const cell = (
                    <div
                      key={box.label}
                      className={cn(
                        "border-t-2 bg-sz-n-50 px-3 py-2.5",
                        box.last ? "border-sz-n-900" : "border-sz-accent-100"
                      )}
                    >
                      <span className="block text-[9.5px] text-sz-n-600">
                        {box.label}
                      </span>
                      <b
                        className={cn(
                          "block text-[17px] font-bold",
                          box.last && "text-sz-accent-500"
                        )}
                      >
                        {box.value}
                      </b>
                      <span className="text-[8.5px] text-sz-n-500">
                        {box.sub}
                      </span>
                    </div>
                  )
                  if (index === 2) return [cell]
                  const rate =
                    index === 0 ? post.productViewRate : post.orderRate
                  return [
                    cell,
                    <div
                      key={`${box.label}-arrow`}
                      className="text-center text-[9.5px] font-bold text-sz-accent-500"
                    >
                      →
                      <br />
                      {formatRate(rate)}
                    </div>,
                  ]
                })}
              </div>
              {daily.length > 0 ? (
                <>
                  <div className="mb-1 flex gap-4 text-[10px]">
                    <span className="flex items-center gap-1.5">
                      <Swatch color={ACCENT_LIGHT} />
                      확정 거래액(주문일 기준)
                    </span>
                    <span className="flex items-center gap-1.5">
                      <i
                        className="inline-block h-[3px] w-3 rounded"
                        style={{ background: NAVY }}
                      />
                      게시물 조회
                    </span>
                  </div>
                  <svg
                    viewBox={`0 0 ${chartW} ${chartH + 24}`}
                    className="w-full"
                  >
                    {[0, 0.25, 0.5, 0.75, 1].map(t => (
                      <line
                        key={t}
                        x1="0"
                        x2={chartW}
                        y1={chartH - t * (chartH - 20)}
                        y2={chartH - t * (chartH - 20)}
                        stroke="var(--sz-n-100)"
                      />
                    ))}
                    {daily.map((d, i) => {
                      const h =
                        (d.confirmedSalesAmount / 10000 / salesMax) *
                        (chartH - 20)
                      const isPeak = d.confirmedSalesAmount / 10000 === salesMax
                      return (
                        <g key={d.date}>
                          <rect
                            x={slot * i + slot * 0.25}
                            y={chartH - h}
                            width={slot * 0.5}
                            height={h}
                            fill={isPeak ? ACCENT : ACCENT_LIGHT}
                          />
                          <text
                            x={slot * i + slot / 2}
                            y={chartH + 16}
                            textAnchor="middle"
                            fontSize="13"
                            fill="var(--sz-n-600)"
                          >
                            {dayjs(d.date).format("MM.DD")}{" "}
                            {WEEKDAY[dayjs(d.date).day()]}
                          </text>
                        </g>
                      )
                    })}
                    <polyline
                      points={linePoints}
                      fill="none"
                      stroke={NAVY}
                      strokeWidth="3"
                    />
                    {daily.map((d, i) => (
                      <circle
                        key={d.date}
                        cx={slot * i + slot / 2}
                        cy={chartH - (d.postViews / viewMax) * (chartH - 20)}
                        r="6"
                        fill="#fff"
                        stroke={NAVY}
                        strokeWidth="3"
                      />
                    ))}
                  </svg>
                </>
              ) : (
                <Note>날짜별 값은 준비 중이에요</Note>
              )}
            </>
          ) : (
            <Note>이 공구에는 공구 게시물이 없어요</Note>
          )}
        </Section>
      </Page>

      {/* ------------------------------------------------------------ 3쪽 */}
      <Page index={3} total={4} foot={foot}>
        <Section no="07" title="일자별 추이" aside={`공구 기간 ${dayCount}일`}>
          <table className="w-full border-collapse border-t-[1.5px] border-sz-n-900">
            <thead>
              <tr>
                <th className={TH}>날짜</th>
                <th className={cn(TH, "text-right")}>게시물 조회</th>
                <th className={cn(TH, "text-right")}>주문</th>
                <th className={cn(TH, "text-right")}>확정 거래액(원)</th>
                <th className={cn(TH, "text-right")}>비중</th>
                <th className={cn(TH, "text-center")}>조회 최다</th>
                <th className={cn(TH, "text-center")}>주문 최다</th>
              </tr>
            </thead>
            <tbody>
              {daily.map(d => {
                const h = hourlyByDate.get(d.date)
                return (
                  <tr key={d.date}>
                    <td className={TD}>
                      {dayjs(d.date).format("MM.DD")} (
                      {WEEKDAY[dayjs(d.date).day()]})
                    </td>
                    <td className={cn(TD, R)}>{formatNumber(d.postViews)}</td>
                    <td className={cn(TD, R)}>{formatNumber(d.orders)}</td>
                    <td className={cn(TD, R)}>
                      {formatNumber(d.confirmedSalesAmount)}
                    </td>
                    <td
                      className={cn(TD, R, "font-semibold text-sz-accent-500")}
                    >
                      {formatRate(
                        pct(d.confirmedSalesAmount, dailySalesTotal, 1)
                      )}
                    </td>
                    <td className={cn(TD, "text-center text-sz-n-500")}>
                      {h ? peak(h.views) : DASH}
                    </td>
                    <td className={cn(TD, "text-center text-sz-n-500")}>
                      {h ? peak(h.orders) : DASH}
                    </td>
                  </tr>
                )
              })}
            </tbody>
            <tfoot>
              <tr className="font-bold">
                <td className={cn(TD, "border-t-[1.5px] border-t-sz-n-900")}>
                  합계
                </td>
                <td className={cn(TD, R, "border-t-[1.5px] border-t-sz-n-900")}>
                  {formatNumber(daily.reduce((t, d) => t + d.postViews, 0))}
                </td>
                <td className={cn(TD, R, "border-t-[1.5px] border-t-sz-n-900")}>
                  {formatNumber(daily.reduce((t, d) => t + d.orders, 0))}
                </td>
                <td className={cn(TD, R, "border-t-[1.5px] border-t-sz-n-900")}>
                  {formatNumber(dailySalesTotal)}
                </td>
                <td className={cn(TD, R, "border-t-[1.5px] border-t-sz-n-900")}>
                  100%
                </td>
                <td
                  className={cn(TD, "border-t-[1.5px] border-t-sz-n-900")}
                  colSpan={2}
                />
              </tr>
            </tfoot>
          </table>
          <Note>
            주문 · 거래액은 주문일 기준 · 최다 = 그날 가장 많았던 1시간
          </Note>
        </Section>

        <div className="grid grid-cols-2 gap-8">
          <Section
            no="08"
            title="신규 · 재구매"
            aside={`구매확정 ${formatNumber(funnel.confirmedOrderCount)}건`}
          >
            <div className="flex items-center gap-4">
              <Donut
                segments={[
                  { value: consumers.newBuyerCount, color: ACCENT },
                  { value: consumers.repeatBuyerCount, color: ACCENT_LIGHT },
                ]}
                center={`${formatNumber(consumers.buyerCount)}명`}
                caption="구매 소비자"
                size={100}
              />
              <div className="flex flex-col gap-1.5">
                <LegendRow
                  color={ACCENT}
                  label="신규"
                  value={`${formatNumber(consumers.newBuyerCount)}명 · ${formatRate(pct(consumers.newBuyerCount, consumers.buyerCount, 1))}`}
                />
                <LegendRow
                  color={ACCENT_LIGHT}
                  label="재구매"
                  value={`${formatNumber(consumers.repeatBuyerCount)}명 · ${formatRate(pct(consumers.repeatBuyerCount, consumers.buyerCount, 1))}`}
                />
              </div>
            </div>
            <Note>
              신규 = 내 쇼룸 공구 첫 구매 · 재구매 = 내 쇼룸 이전 공구에서 구매
            </Note>
          </Section>
          <Section no="09" title="성별">
            {genders ? (
              <>
                <div className="flex items-center gap-4">
                  <Donut
                    segments={[
                      {
                        value: genders.femaleCount,
                        color: "var(--sz-data-female)",
                      },
                      {
                        value: genders.maleCount,
                        color: "var(--sz-data-male)",
                      },
                    ]}
                    center={formatRate(genders.female)}
                    caption="여성"
                    size={100}
                  />
                  <div className="flex flex-col gap-1.5">
                    <LegendRow
                      color="var(--sz-data-female)"
                      label="여성"
                      value={`${formatNumber(genders.femaleCount)}명 · ${formatRate(genders.female)}`}
                    />
                    <LegendRow
                      color="var(--sz-data-male)"
                      label="남성"
                      value={`${formatNumber(genders.maleCount)}명 · ${formatRate(genders.male)}`}
                    />
                  </div>
                </div>
                <Note>성별 미확인 소비자는 비율 계산에서 제외</Note>
              </>
            ) : (
              <Note>
                구매 소비자가{" "}
                {formatNumber(consumers.distribution.minimumSampleSize)}명
                미만이라 분포를 공개하지 않아요
              </Note>
            )}
          </Section>
        </div>

        {genders && ageGroups.length > 0 && (
          <Section
            no="10"
            title="연령대 · 성별 분포"
            aside={`구매 소비자 ${formatNumber(sample)}명`}
          >
            {ageGroups.map(group => {
              const female = group.female ?? 0
              const male = group.male ?? 0
              const known = female + male || 1
              const width = ageMax > 0 ? (group.count / ageMax) * 100 : 0
              return (
                <div
                  key={group.label}
                  className="grid grid-cols-[64px_1fr_96px] items-center gap-3 py-1 text-[10.5px]"
                >
                  <span>{group.label}</span>
                  <span className="h-2 bg-sz-n-100">
                    <span
                      className="flex h-full"
                      style={{ width: `${width}%` }}
                    >
                      <i
                        className="block h-full"
                        style={{
                          width: `${(female / known) * 100}%`,
                          background: "var(--sz-data-female)",
                        }}
                      />
                      <i
                        className="block h-full"
                        style={{
                          width: `${(male / known) * 100}%`,
                          background: "var(--sz-data-male)",
                        }}
                      />
                    </span>
                  </span>
                  <span className="text-right">
                    <b>{formatNumber(group.count)}명</b>{" "}
                    <span className="text-sz-n-500">
                      {formatRate(pct(group.count, sample, 1))}
                    </span>
                  </span>
                </div>
              )
            })}
            <div className="mt-1.5 flex items-center gap-4 text-[10px]">
              <LegendRow color="var(--sz-data-female)" label="여성" value="" />
              <LegendRow color="var(--sz-data-male)" label="남성" value="" />
              <span className="text-sz-n-500">
                {topAge
                  ? `${topAge.label}가 ${formatRate(pct(topAge.count, sample, 1))}로 가장 많음 · `
                  : ""}
                구매 소비자{" "}
                {formatNumber(consumers.distribution.minimumSampleSize)}명
                미만이면 분포 비공개
              </span>
            </div>
          </Section>
        )}

        <Section
          no="11"
          title="팔로워"
          aside={
            followerTimes
              ? `팔로워 구매전환율 = 비팔로워의 ${followerTimes}배`
              : undefined
          }
        >
          <div className="grid grid-cols-[1.5fr_1fr] gap-6">
            <div>
              <table className="w-full border-collapse border-t-[1.5px] border-sz-n-900">
                <thead>
                  <tr>
                    <th className={TH}>구분</th>
                    <th className={cn(TH, "text-right")}>쇼룸 방문</th>
                    <th className={cn(TH, "text-right")}>주문</th>
                    <th className={cn(TH, "text-right")}>구매전환율</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["팔로워", followers.follower],
                    ["비팔로워", followers.nonFollower],
                  ].map(([label, side]) =>
                    typeof side === "string" ? null : (
                      <tr key={label as string}>
                        <td className={cn(TD, "font-semibold")}>
                          {label as string}
                        </td>
                        <td className={cn(TD, R)}>
                          {formatNumber(side.visitors)}명
                        </td>
                        <td className={cn(TD, R)}>
                          {formatNumber(side.orders)}건
                        </td>
                        <td
                          className={cn(
                            TD,
                            R,
                            "font-semibold text-sz-accent-500"
                          )}
                        >
                          {formatRate(side.conversionRate)}
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
              {[
                ["팔로워", followerRateA, ACCENT],
                ["비팔로워", followerRateB, ACCENT_LIGHT],
              ].map(([label, rate, color]) => {
                const max =
                  Math.max(followerRateA ?? 0, followerRateB ?? 0) || 1
                return (
                  <div
                    key={label as string}
                    className="mt-2 grid grid-cols-[64px_1fr_48px] items-center gap-3 text-[10.5px]"
                  >
                    <span>{label as string}</span>
                    <span className="h-2 bg-sz-n-100">
                      <i
                        className="block h-full"
                        style={{
                          width: `${(((rate as number | null) ?? 0) / max) * 100}%`,
                          background: color as string,
                        }}
                      />
                    </span>
                    <b className="text-right">
                      {formatRate(rate as number | null)}
                    </b>
                  </div>
                )
              })}
            </div>
            <div className="flex flex-col gap-4 border-l border-sz-n-200 pl-4">
              <div>
                <span className="block text-[10px] font-semibold">
                  공구 기간 팔로워 증감
                </span>
                <b className="text-[18px] font-bold text-sz-accent-500">
                  {formatSigned(followers.delta)}명
                </b>
                <span className="block text-[9px] text-sz-n-500">
                  종료 시점 {formatNumber(followers.countAtEnd)}명
                </span>
              </div>
              <div>
                <span className="block text-[10px] font-semibold">
                  구매 소비자 중 팔로워
                </span>
                <b className="text-[18px] font-bold">
                  {formatRate(consumers.followerBuyerRate)}
                </b>
                <span className="block text-[9px] text-sz-n-500">
                  결제 시점 팔로워 기준
                </span>
              </div>
            </div>
          </div>
        </Section>
      </Page>

      {/* ------------------------------------------------------------ 4쪽 */}
      <Page index={4} total={4} foot={foot}>
        <Section no="12" title="리워드" aside="세전 · 계약 기준">
          <div className="grid grid-cols-[1fr_150px] gap-6">
            <div>
              <table className="w-full border-collapse border-t-[1.5px] border-sz-n-900">
                <thead>
                  <tr>
                    <th className={TH}>항목</th>
                    <th className={cn(TH, "text-right")}>확정 거래액</th>
                    <th className={cn(TH, "text-right")}>리워드율</th>
                    <th className={cn(TH, "text-right")}>리워드(원)</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map(p => (
                    <tr key={p.productId}>
                      <td className={TD}>{p.productName}</td>
                      <td className={cn(TD, R)}>
                        {formatNumber(p.confirmedAmount)}
                      </td>
                      <td className={cn(TD, R)}>
                        {formatRewardRate(p.rewardRate)}
                      </td>
                      <td className={cn(TD, R)}>
                        {formatNumber(p.rewardAmount)}
                      </td>
                    </tr>
                  ))}
                  <tr className="font-bold">
                    <td
                      className={cn(TD, "border-t-[1.5px] border-t-sz-n-900")}
                    >
                      판매 리워드 소계
                    </td>
                    <td
                      className={cn(
                        TD,
                        R,
                        "border-t-[1.5px] border-t-sz-n-900"
                      )}
                    >
                      {formatNumber(amountTotal)}
                    </td>
                    <td
                      className={cn(TD, "border-t-[1.5px] border-t-sz-n-900")}
                    />
                    <td
                      className={cn(
                        TD,
                        R,
                        "border-t-[1.5px] border-t-sz-n-900"
                      )}
                    >
                      {formatNumber(salesReward)}
                    </td>
                  </tr>
                  {sales.adjustmentDelta !== null && (
                    <tr>
                      <td className={TD} colSpan={3}>
                        조정 합의 반영{" "}
                        <span className="text-[9px] text-sz-n-500">
                          공구 단위
                        </span>
                      </td>
                      <td className={cn(TD, R)}>
                        {formatSigned(sales.adjustmentDelta)}
                      </td>
                    </tr>
                  )}
                  <tr>
                    <td className={TD} colSpan={3}>
                      고정 지급비{" "}
                      <span className="text-[9px] text-sz-n-500">
                        브랜드 직접 지급
                      </span>
                    </td>
                    <td className={cn(TD, R)}>{formatNumber(fixedFee)}</td>
                  </tr>
                  <tr className="bg-sz-accent-50 font-bold">
                    <td
                      className={cn(TD, "border-b-[1.5px] border-b-sz-n-900")}
                      colSpan={3}
                    >
                      리워드 합계(세전)
                    </td>
                    <td
                      className={cn(
                        TD,
                        R,
                        "border-b-[1.5px] border-b-sz-n-900"
                      )}
                    >
                      {formatNumber(totalReward)}
                    </td>
                  </tr>
                </tbody>
              </table>
              <Note>
                세전 · 계약 기준 금액. 원천징수 등을 반영한 실지급액은 쇼룸
                스튜디오 정산 관리에서 확인
              </Note>
            </div>
            <div className="flex flex-col items-center gap-3">
              <Donut
                segments={[
                  { value: salesReward, color: ACCENT },
                  { value: fixedFee, color: NAVY },
                ]}
                center={`${(totalReward / 10000).toFixed(1).replace(/\.0$/, "")}만`}
                caption="리워드 합계"
                size={130}
              />
              <div className="flex flex-col gap-1.5">
                <LegendRow
                  color={ACCENT}
                  label="판매"
                  value={`${pct(salesReward, totalReward)}%`}
                />
                <LegendRow
                  color={NAVY}
                  label="고정"
                  value={`${pct(fixedFee, totalReward)}%`}
                />
              </div>
            </div>
          </div>
        </Section>

        <Section no="13" title="지표 정의">
          {[
            [
              "확정 거래액",
              "구매확정된 주문의 결제 금액 합계(취소 · 반품 · 배송 예외 제외)",
            ],
            ["구매전환율", "구매확정 건수 ÷ 쇼룸 고유 방문자 수"],
            [
              "재구매율",
              "구매 소비자 중 이 공구 시작 전 같은 쇼룸의 다른 공구에서 구매확정한 소비자의 비율",
            ],
            [
              "게시물 → 주문",
              "공구 게시물에서 상품 상세로 이동한 뒤 발생한 주문. 게시물을 거치지 않은 주문은 포함하지 않음",
            ],
            ["판매 리워드", "상품별 확정 거래액 × 상품별 리워드율의 합계"],
            [
              "팔로워 판정",
              "첫 방문 · 결제 시점에 내 쇼룸을 팔로우하고 있었는지 기준",
            ],
          ].map(([term, text]) => (
            <div
              key={term}
              className="grid grid-cols-[96px_1fr] gap-3 border-b border-sz-n-100 py-1.5 text-[10px]"
            >
              <b className="font-bold">{term}</b>
              <span className="text-sz-n-700">{text}</span>
            </div>
          ))}
          <p className="m-0 mt-2 text-[9px] text-sz-n-500">
            · SHOWROOMZ가 집계한 쇼룸 안 데이터이며, 인스타그램 등 외부 채널
            수치는 포함하지 않습니다.
            <br />· 소비자 정보는 분포로만 제공하며, 개인을 식별할 수 있는
            정보는 포함하지 않습니다. 5명 미만 연령대는 「기타」로 합산합니다.
          </p>
        </Section>

        <div className="border-l-4 border-sz-n-900 bg-sz-n-50 px-5 py-3.5 text-[10.5px] leading-relaxed">
          <b className="font-bold">대외비</b> · 본 보고서에는 거래 금액과 계약
          조건(리워드율 · 고정 지급비)이 포함되어 있습니다. 공동구매 계약
          제16조(비밀유지의무)에 따라 상대방의 동의 없이 제3자에게 공개할 수
          없으며, 이 의무는 계약 종료일부터 1년간 유지됩니다.
        </div>
      </Page>
    </div>
  )

  return createPortal(body, document.body)
}

/** 표 안 여러 줄 묶음(키만 달린 Fragment) */
function FragmentRows(props: { children: ReactNode }) {
  return <>{props.children}</>
}
