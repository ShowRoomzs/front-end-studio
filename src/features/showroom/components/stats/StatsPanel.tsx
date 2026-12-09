import { DS_SELECT_CLASS } from "@/common/styles/formControls"
import InfoTip from "@/features/showroom/components/stats/InfoTip"
import {
  HorizontalBars,
  StackedBar,
  StatsCard,
  StatsEmptyLine,
  StatsSubTitle,
} from "@/features/showroom/components/stats/StatsCard"
import VisitHeatmap from "@/features/showroom/components/stats/VisitHeatmap"
import {
  SELECT_CHEVRON_STYLE,
  TOP_CONTENT_SORT_OPTIONS,
} from "@/features/showroom/constants/params"
import { SHOWROOM_STATS_EXTRAS } from "@/features/showroom/services/showroomStatsExtras"
import type { ShowroomStats, TopContentSort } from "@/features/showroom/types"
import {
  EMPTY_VALUE,
  formatChangeRate,
  formatCount,
  formatPublishedAt,
  formatVisitCount,
} from "@/features/showroom/utils/formatStats"
import {
  compositionLead,
  heatmapLead,
  metroSplit,
  regionLead,
  summaryLead,
  type LeadPart,
} from "@/features/showroom/utils/statsLead"
import { cn } from "@/lib/utils"
import type { ReactNode } from "react"
import { useNavigate } from "react-router-dom"

interface StatsPanelProps {
  stats: ShowroomStats
  onSortChange: (sort: TopContentSort) => void
}

/** 결론 문장 조각 → 강조 조각만 <b>(인디고) */
function Lead(props: { parts: Array<LeadPart> | null }) {
  if (!props.parts) {
    return null
  }
  return (
    <>
      {props.parts.map((part, index) =>
        part.strong ? <b key={index}>{part.text}</b> : part.text
      )}
    </>
  )
}

/** 숫자 + 작은 단위(`1,240명`) — 값이 없으면 `—`만 */
function Amount(props: { value: string; unit?: string }) {
  const { value, unit } = props
  return (
    <b className="text-[22px] font-semibold tracking-[-0.3px] text-sz-n-900 tabular-nums">
      {value}
      {unit && value !== EMPTY_VALUE && (
        <small className="text-[14px] font-medium">{unit}</small>
      )}
    </b>
  )
}

/** 한눈에 보기 한 칸(`.ksum.k5 > div`) */
function SummaryCell(props: {
  label: string
  tip?: string
  value: ReactNode
  sub: ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5 pr-4 [&+&]:border-l [&+&]:border-sz-n-100 [&+&]:pl-5">
      <span className="text-[13px] font-medium text-sz-n-700">
        {props.label}
        {props.tip && <InfoTip text={props.tip} />}
      </span>
      {props.value}
      <em className="text-[12px] text-sz-n-600 not-italic">{props.sub}</em>
    </div>
  )
}

/** 비율 숫자만 — `1.7` (단위 %는 Amount가 붙인다) */
function ratioNumber(value: number | null) {
  if (value === null || value === undefined) {
    return EMPTY_VALUE
  }
  return `${Number.isInteger(value) ? value : value.toFixed(1)}`
}

/**
 * S6 · S7 쇼룸 현황 R4(2026.12.08) — 한눈에 보기 5칸 → 팔로워 구성 · 지역 → 방문 많은 시간대 ·
 * 인기 콘텐츠 TOP 5. 카드마다 첫 줄 결론 문장(고정 템플릿 · 데이터 없으면 숨김), 지표 (i) 툴팁.
 * 유입 경로는 베타에서 뺀다(채널이 인스타 하나 · 소스 값 규칙 전이라 믿기 어렵다).
 * 공구 매출 · 정산 수치는 성과 관리 소관 · 팔로워는 집계값만. 데이터가 없어도 카드는 숨기지 않는다.
 */
export default function StatsPanel(props: StatsPanelProps) {
  const { stats, onSortChange } = props
  const navigate = useNavigate()
  const { follower, reach, composition, region, behavior } = stats
  const { purchase, heatmap } = SHOWROOM_STATS_EXTRAS
  const span = stats.periodLabel.replace(/^최근\s*/, "")

  const hasComposition =
    composition.ageGroups.length > 0 || composition.genders.length > 0
  const metro = metroSplit(region.items)
  const genderColor = (label: string) =>
    label === "여성"
      ? "var(--sz-accent-500)"
      : label === "남성"
        ? "var(--sz-accent-100)"
        : "var(--sz-n-300)"

  return (
    <div className="flex flex-col gap-3">
      <StatsCard
        title="한눈에 보기"
        meta={stats.periodLabel}
        lead={<Lead parts={summaryLead(stats)} />}
      >
        <div className="grid grid-cols-5">
          <SummaryCell
            label="총 팔로워"
            value={<Amount value={formatCount(follower.total)} unit="명" />}
            sub={
              follower.total > 0 ? (
                <>
                  <span
                    className={cn(
                      "font-semibold",
                      follower.newFollowers > 0 && "text-sz-success-text"
                    )}
                  >
                    {follower.newFollowers > 0 ? "+" : ""}
                    {follower.newFollowers.toLocaleString("ko-KR")}
                  </span>{" "}
                  · 직전 {span} 대비 {formatChangeRate(follower.changeRate)}
                </>
              ) : (
                "쇼룸 링크를 공유해 보세요"
              )
            }
          />
          <SummaryCell
            label="방문자"
            tip="같은 소비자를 중복 없이 센 사람 수"
            value={<Amount value={formatCount(reach.visitors)} unit="명" />}
            sub={`순방문 ${formatCount(reach.visits)}회`}
          />
          <SummaryCell
            label="팔로우 전환율"
            tip="기간 내 신규 팔로워 ÷ 방문자 수"
            value={
              <Amount
                value={ratioNumber(reach.followConversionRate)}
                unit="%"
              />
            }
            sub={
              reach.followConversionRate === null
                ? "방문이 생기면 계산돼요"
                : "방문자 → 신규 팔로워"
            }
          />
          <SummaryCell
            label="팔로워 재방문율"
            value={
              <Amount
                value={ratioNumber(behavior.followerRevisitRate)}
                unit="%"
              />
            }
            sub={
              behavior.followerRevisitRate === null
                ? "팔로워가 생기면 계산돼요"
                : `평균 ${formatVisitCount(behavior.averageVisitsPerFollower)} 방문`
            }
          />
          <SummaryCell
            label="팔로워 구매 경험"
            tip="공구에서 한 번이라도 구매한 팔로워 ÷ 총 팔로워 · 금액은 성과 관리에서"
            value={
              <Amount
                value={ratioNumber(purchase?.followerBuyerRate ?? null)}
                unit="%"
              />
            }
            sub={
              !purchase
                ? "집계 준비 중이에요"
                : purchase.followerBuyerRate === null
                  ? "첫 공구 후 계산돼요"
                  : `공구 주문의 ${ratioNumber(purchase.followerOrderShare)}%가 팔로워`
            }
          />
        </div>
      </StatsCard>

      <div className="grid grid-cols-2 items-stretch gap-3">
        <StatsCard
          title="팔로워 구성"
          meta="집계값 · 개인 식별 정보 없음"
          lead={
            <Lead
              parts={compositionLead(
                composition.ageGroups,
                composition.genders
              )}
            />
          }
          foot="소셜 로그인 때 연령대 · 성별 제공에 동의한 팔로워 기준"
          fill
        >
          {hasComposition ? (
            <>
              <StatsSubTitle>연령대</StatsSubTitle>
              <HorizontalBars rows={composition.ageGroups} />
              <div className="h-2.5" />
              <StatsSubTitle>성별</StatsSubTitle>
              <StackedBar
                parts={composition.genders.map(gender => ({
                  label: gender.label,
                  ratio: gender.ratio,
                  color: genderColor(gender.label),
                }))}
              />
            </>
          ) : (
            <StatsEmptyLine>
              팔로워가 생기면 연령대 · 성별 구성이 보여요
            </StatsEmptyLine>
          )}
        </StatsCard>

        <StatsCard
          title="지역"
          meta="배송지 기준"
          lead={<Lead parts={regionLead(region.items)} />}
          foot={
            region.items.length > 0
              ? `공구 구매 때 입력한 배송지 시 · 도 기준 · 구매 이력이 있는 팔로워 ${formatCount(region.sampleSize)}명`
              : "배송지 시 · 도 기준"
          }
          fill
        >
          {region.items.length > 0 ? (
            <>
              {metro && (
                <>
                  <StatsSubTitle>수도권 · 비수도권</StatsSubTitle>
                  <StackedBar
                    parts={[
                      {
                        label: "수도권",
                        ratio: metro.metro,
                        color: "var(--sz-accent-500)",
                      },
                      {
                        label: "비수도권",
                        ratio: metro.nonMetro,
                        color: "var(--sz-accent-100)",
                      },
                    ]}
                  />
                  <div className="h-2.5" />
                </>
              )}
              <StatsSubTitle>시 · 도</StatsSubTitle>
              <HorizontalBars rows={region.items} />
            </>
          ) : (
            <StatsEmptyLine>
              팔로워가 공구에서 구매하면 지역 분포가 보여요
            </StatsEmptyLine>
          )}
        </StatsCard>
      </div>

      <div className="grid grid-cols-2 items-stretch gap-3">
        <StatsCard
          title="방문 많은 시간대"
          meta="요일 × 시간대"
          lead={heatmap ? <Lead parts={heatmapLead(heatmap)} /> : undefined}
          foot={
            heatmap
              ? "게시물 올릴 시간을 정할 때 참고하세요 · 쇼룸 방문 시각 기준"
              : undefined
          }
          fill
        >
          {heatmap ? (
            <VisitHeatmap data={heatmap} />
          ) : (
            <StatsEmptyLine>
              요일 · 시간대별 방문 집계를 준비하고 있어요
            </StatsEmptyLine>
          )}
        </StatsCard>

        <StatsCard
          title="인기 콘텐츠 TOP 5"
          meta={
            <span className="inline-flex items-center gap-2">
              <select
                aria-label="인기 콘텐츠 정렬"
                value={stats.topContentSort}
                onChange={event =>
                  onSortChange(event.target.value as TopContentSort)
                }
                style={SELECT_CHEVRON_STYLE}
                className={cn(DS_SELECT_CLASS, "shrink-0")}
              >
                {TOP_CONTENT_SORT_OPTIONS.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              {stats.periodLabel}
            </span>
          }
          fill
        >
          {stats.topContents.length > 0 ? (
            <table className="w-full border-collapse text-[13px]">
              <thead>
                <tr className="text-[12px] text-sz-n-500 [&>th]:border-b [&>th]:border-sz-n-200 [&>th]:py-2 [&>th]:font-medium">
                  <th className="w-8 text-left">순위</th>
                  <th className="text-left">게시물</th>
                  <th className="text-right">노출</th>
                  <th className="text-right">좋아요</th>
                </tr>
              </thead>
              <tbody>
                {stats.topContents.map(item => (
                  <tr
                    key={item.postId}
                    onClick={() => navigate(`/posts/${item.postId}`)}
                    className="cursor-pointer hover:bg-sz-n-50 [&>td]:border-b [&>td]:border-sz-n-100 [&>td]:py-2.5 last:[&>td]:border-b-0"
                  >
                    <td className="font-semibold text-sz-n-500">{item.rank}</td>
                    <td className="max-w-0 pr-3 text-sz-n-900">
                      <span className="block truncate">
                        {item.excerpt ?? "사진 게시물"}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-sz-n-500">
                        {formatPublishedAt(item.publishedAt)} 게시
                      </span>
                    </td>
                    <td className="text-right text-sz-n-700 tabular-nums">
                      {formatCount(item.viewCount)}
                    </td>
                    <td className="text-right tabular-nums">
                      <b className="font-semibold text-sz-n-900">
                        ♥ {formatCount(item.likeCount)}
                      </b>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <StatsEmptyLine>
                {stats.periodLabel}에 올린 게시물이 없어요
              </StatsEmptyLine>
              <button
                type="button"
                onClick={() => navigate("/posts/new")}
                className="shrink-0 cursor-pointer text-[12px] font-medium text-sz-accent-500 hover:text-sz-accent-600"
              >
                게시물 작성 ›
              </button>
            </div>
          )}
        </StatsCard>
      </div>
    </div>
  )
}
