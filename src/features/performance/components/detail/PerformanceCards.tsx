import {
  Em,
  K3Card,
  K3Note,
} from "@/common/components/DetailLayout/DetailLayout"
import { Button } from "@/components/ui/button"
import { ToneBadge } from "@/features/performance/components/shared/PerformanceParts"
import type {
  CreatorPerformanceConsumers,
  CreatorPerformanceDetail,
  CreatorPerformanceFollowers,
  CreatorPerformanceFunnel,
  CreatorPerformanceHeader,
  CreatorPerformanceSales,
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
  formatRewardRate,
  formatSigned,
  formatSignedWon,
  formatWon,
  ratio,
  subjectJosa,
} from "@/features/performance/utils/format"
import { cn } from "@/lib/utils"
import type { ReactNode } from "react"

/*
  09 성과 관리 상세(P3 · ui-studio-09 rev.3) 왼쪽 카드 — 한눈에 보기 · 전환 · 공구 게시물 · 상품별 성과 · 구매 소비자 · 팔로워.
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
    <span className="ml-1 text-[11px] font-normal tracking-normal text-sz-n-500">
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
 * 시안 `.ph` — 공구명 + 상태 배지(목록과 같은 말) · 브랜드 · 기간 · [목록으로] [이 브랜드와 재협업 제안].
 * 재협업 제안은 이 공구의 상태와 무관한 화면 이동이라 시안대로 머리에 둔다.
 */
export function DetailHeader(props: {
  groupBuy: CreatorPerformanceHeader
  onList: () => void
  onRecollaborate: () => void
}) {
  const { groupBuy, onList, onRecollaborate } = props
  return (
    <div className="mb-4 flex items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="flex min-w-0 items-center gap-1.5 text-[20px] font-bold text-sz-n-900">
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
        <Button variant="ghost" onClick={onList}>
          목록으로
        </Button>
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
  if (anyEstimated) aside = "예정 값은 줄어들 수 있어요"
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
        {estimated && <Ex />}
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
                {kpi.confirmedSales.estimated && <Ex />}
              </>
            )
          }
          sub={kpi.confirmedSales.basis}
        />
        <KeyStat
          label="구매전환율"
          value={rate(conversion, kpi.conversionRate.estimated)}
          sub={kpi.conversionRate.basis}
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
  const confirmedRate = funnel.confirmedRate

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

// ------------------------------------------------------------------ 공구 게시물

/** 공구 게시물(공구당 1건) — 조회 → 상품 상세 이동 → 주문. 좋아요 · 공유는 쇼룸 내부 지표 */
export function PostCard({ post }: { post: PostBlock | null }) {
  if (!post) {
    return (
      <K3Card title="공구 게시물" aside="게시물 없음">
        <p className="m-0 text-[13px] text-sz-n-500">
          이 공구에는 공구 게시물이 없어요
        </p>
      </K3Card>
    )
  }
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
    // 앱에 공유 이벤트가 없어 서버는 늘 null — 값이 생기면 붙인다
    post.shares !== null ? `공유 ${formatNumber(post.shares)}` : null,
  ].filter(Boolean)

  return (
    <K3Card title="공구 게시물" aside="게시물 1건" conclusion={conclusion}>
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
      <K3Note>{foot.join(" · ")}</K3Note>
    </K3Card>
  )
}

// ------------------------------------------------------------------ 상품별 성과

/**
 * 상품별 성과 — 리워드율은 상품마다 다르다(단일 율을 만들지 않는다). 상품별 값은 계약 기준이고,
 * 합의 차액은 공구 단위라 상품에 나누지 않는다(D4). 하이라이트 3칸은 결론 문장 하나로 바꿨다.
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
  const top = rows.reduce<(typeof rows)[number] | null>(
    (best, row) =>
      best === null || row.rewardAmount > best.rewardAmount ? row : best,
    null
  )
  const share =
    top && rewardTotal > 0
      ? Math.round((top.rewardAmount / rewardTotal) * 100)
      : null
  const contractBasis = adjusting || sales.adjustmentDelta !== null

  const conclusion =
    top && share !== null ? (
      <>
        <Em>{top.productName}</Em>
        {subjectJosa(top.productName)} 판매 리워드의 {share}%
        {sales.estimated ? "예요(예정)" : "를 만들었어요"}
      </>
    ) : undefined

  let foot: ReactNode = null
  if (sales.adjustmentDelta !== null) {
    foot = `상품별 값은 계약 기준 · 합의 차액 ${formatSignedWon(sales.adjustmentDelta)}은 공구 단위라 상품에 나누지 않아요`
  } else if (adjusting) {
    foot = "조정 결과가 바뀌어도 상품별 값은 계약 기준 그대로 남아요"
  } else if (sales.estimated) {
    foot = "확정 수량 · 금액 · 리워드는 반품 처리 결과에 따라 줄어들 수 있어요"
  }

  const dim = sales.estimated ? "text-sz-n-500" : undefined

  return (
    <K3Card
      title="상품별 성과"
      aside={sales.estimated ? "예정" : "확정 기준"}
      conclusion={conclusion}
    >
      <table className="w-full border-collapse text-[13px]">
        <thead>
          <tr>
            <th className={TB_TH}>상품</th>
            <th className={cn(TB_TH, "text-right")}>상세 조회</th>
            <th className={cn(TB_TH, "text-right")}>주문</th>
            <th className={cn(TB_TH, "text-right")}>확정 수량</th>
            <th className={cn(TB_TH, "text-right")}>확정 금액</th>
            <th className={cn(TB_TH, "text-right")}>리워드율</th>
            <th className={cn(TB_TH, "text-right")}>리워드</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(row => (
            <tr key={row.productId}>
              <td className={TB_TD}>{row.productName}</td>
              <td className={cn(TB_TD, TB_R)}>
                {formatNumber(row.detailViews)}
              </td>
              <td className={cn(TB_TD, TB_R)}>{formatNumber(row.orders)}</td>
              <td className={cn(TB_TD, TB_R, dim)}>
                {formatNumber(row.confirmedQuantity)}개
              </td>
              <td className={cn(TB_TD, TB_R, dim)}>
                {formatWon(row.confirmedAmount)}
              </td>
              <td className={cn(TB_TD, TB_R)}>
                {formatRewardRate(row.rewardRate)}
              </td>
              <td className={cn(TB_TD, TB_R)}>
                <b className={cn("font-semibold text-sz-n-900", dim)}>
                  {formatWon(row.rewardAmount)}
                </b>
              </td>
            </tr>
          ))}
        </tbody>
        {rows.length > 1 && (
          <tfoot>
            <tr className="font-semibold text-sz-n-900">
              <td className="border-t border-sz-n-200 pt-2.5">
                {contractBasis ? "합계 · 계약 기준" : "합계"}
              </td>
              <td className={cn("border-t border-sz-n-200 pt-2.5", TB_R)}>
                {formatNumber(sum(row => row.detailViews))}
              </td>
              <td className={cn("border-t border-sz-n-200 pt-2.5", TB_R)}>
                {formatNumber(sum(row => row.orders))}
              </td>
              <td className={cn("border-t border-sz-n-200 pt-2.5", TB_R)}>
                {formatNumber(sum(row => row.confirmedQuantity))}개
              </td>
              <td className={cn("border-t border-sz-n-200 pt-2.5", TB_R)}>
                {formatWon(sum(row => row.confirmedAmount))}
              </td>
              <td className="border-t border-sz-n-200 pt-2.5" />
              <td className={cn("border-t border-sz-n-200 pt-2.5", TB_R)}>
                {formatWon(rewardTotal)}
              </td>
            </tr>
          </tfoot>
        )}
      </table>
      {foot !== null && <K3Note>{foot}</K3Note>}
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
              여성 <b>{formatRate(genders.female)}</b>
            </Legend>
            <Legend swatch="bg-sz-data-male">
              남성 <b>{formatRate(genders.male)}</b>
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
          { label: "구매자 중 팔로워", value: formatRate(followerBuyerRate) },
        ]}
      />
      <table className="w-full border-collapse text-[13px]">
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
                <b
                  className={cn(
                    "font-semibold",
                    followers.conversionEstimated
                      ? "text-sz-n-500"
                      : "text-sz-n-900"
                  )}
                >
                  {formatRate(side.conversionRate)}
                </b>
                {followers.conversionEstimated && <Ex />}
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
          className="cursor-pointer text-sz-accent-600 hover:underline"
        >
          쇼룸 관리 › 쇼룸 현황
        </button>
        에서
      </K3Note>
    </K3Card>
  )
}
