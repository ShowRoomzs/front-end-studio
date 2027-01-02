import { parseServerDateTime } from "@/common/utils/formatDate"
import { useGetPostInsights } from "@/features/posts/hooks/useGetPostInsights"
import type { DistributionItem } from "@/features/posts/services/postInsightService"
import { formatCount, formatRate } from "@/features/posts/utils/format"
import { cn } from "@/lib/utils"

function Stat(props: { value: string; label: string; isKey?: boolean }) {
  const { value, label, isKey } = props

  return (
    <div
      className={cn(
        "flex-1 rounded-[6px] border px-3.5 py-3",
        isKey
          ? "border-sz-accent-100 bg-sz-accent-50"
          : "border-sz-n-200 bg-sz-n-50"
      )}
    >
      <div
        className={cn(
          "text-[19px] leading-[1.25] font-semibold tabular-nums",
          isKey ? "text-sz-accent-600" : "text-sz-n-900"
        )}
      >
        {value}
      </div>
      <div className="mt-0.5 text-[11px] text-sz-n-500">{label}</div>
    </div>
  )
}

function DistBar(props: { title: string; items: Array<DistributionItem> }) {
  const { title, items } = props

  return (
    <div>
      <div className="mb-[9px] text-[11px] font-semibold text-sz-n-600">
        {title}
      </div>
      <div className="flex flex-col gap-2.5">
        {items.map(item => (
          <div key={item.label} className="flex flex-col gap-1">
            <div className="flex justify-between text-[11px] text-sz-n-600">
              <span>{item.label}</span>
              <span className="font-semibold text-sz-n-900 tabular-nums">
                {item.ratio.toFixed(0)}%
              </span>
            </div>
            <div className="h-[5px] overflow-hidden rounded-[3px] bg-sz-n-100">
              <i
                className="block h-full rounded-[3px] bg-sz-accent-500"
                style={{ width: `${item.ratio}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function Note(props: { children: React.ReactNode }) {
  return (
    <p className="mt-3 rounded-[6px] border border-sz-n-200 bg-sz-n-50 px-3 py-[9px] text-[11px] leading-[1.7] text-sz-n-600">
      {props.children}
    </p>
  )
}

function Section(props: {
  title: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <div className="border-b border-sz-n-200 p-[18px] last:border-b-0">
      <div className="mb-2 flex items-center justify-between gap-2 text-[12px] font-semibold text-sz-n-900">
        {props.title}
        {props.hint && (
          <span className="text-[11px] font-normal text-sz-n-500">
            {props.hint}
          </span>
        )}
      </div>
      {props.children}
    </div>
  )
}

/**
 * 게시물 인사이트 3단 (§24-7) — 반응 / 이 게시물을 보고 한 행동 / 본 사람.
 *
 * 용어는 쇼룸 관리(#8)와 맞춘다 — 와이어의 "조회수"는 **노출**이고 좋아요율은 좋아요 ÷ 노출이다.
 * 매출·구매는 성과 관리(#6) 소관이라 여기 없다.
 */
export default function InsightPanel(props: {
  postId: number
  /** 노출 중지된 게시물 — 중지 시각까지 쌓인 값을 보인다(S8 · S11) */
  isSuspended?: boolean
  /** 게시한 시각 — 서버가 세는 가장 긴 구간(1년)이 게시부터 담는지 가린다 */
  publishedAt?: string | null
}) {
  const { postId, isSuspended = false, publishedAt = null } = props
  // 기간은 고르지 않는다 — 게시 중 30일(S6), 노출 중지는 서버가 중지 시각에서 거슬러 세는 가장 긴 1년
  const { data, isLoading } = useGetPostInsights(
    postId,
    isSuspended ? "YEAR_1" : "DAYS_30"
  )
  const isCumulative =
    !!data?.truncatedBySuspension &&
    !!publishedAt &&
    !parseServerDateTime(publishedAt).isBefore(parseServerDateTime(data.from))
  const periodText = isCumulative
    ? "중지 시점까지 누적"
    : (data?.periodLabel ?? "")

  return (
    <div className="rounded-[8px] border border-sz-n-200 bg-white">
      <div className="flex items-center justify-between gap-2 border-b border-sz-n-200 px-[18px] py-[13px]">
        <span className="text-[13px] font-semibold text-sz-n-900">
          인사이트
        </span>
        <span className="text-[11px] text-sz-n-500">{periodText}</span>
      </div>

      {isLoading || !data ? (
        <div className="p-[18px]">
          <div className="h-20 animate-pulse rounded-[6px] bg-sz-n-100" />
        </div>
      ) : (
        <>
          <Section title="반응">
            <div className="flex gap-2.5">
              <Stat
                value={formatCount(data.reaction.impressions)}
                label="노출"
              />
              <Stat
                value={formatCount(data.reaction.likes)}
                label="좋아요"
                isKey
              />
              <Stat
                value={formatRate(data.reaction.likeRate)}
                label="좋아요율"
              />
            </div>
            {data.reaction.likeRate === null && (
              <Note>
                아직 노출이 없어 좋아요율을 계산할 수 없어요 — 0%가 아니라{" "}
                <b className="text-sz-n-900">아직 값이 없는 상태</b>예요.
              </Note>
            )}
          </Section>

          <Section
            title="이 게시물을 보고 한 행동"
            hint={`노출 ${formatCount(data.reaction.impressions)} 기준`}
          >
            <div className="flex gap-2.5">
              <Stat
                value={formatCount(data.behavior.showroomVisits)}
                label={`쇼룸 방문 · ${formatRate(data.behavior.visitRate)}`}
              />
              <Stat
                value={formatCount(data.behavior.follows)}
                label={`팔로우 · ${formatRate(data.behavior.followRate)}`}
                isKey
              />
            </div>
            <Note>
              게시물을 본 뒤 <b className="text-sz-n-900">24시간 안에</b> 일어난
              행동만 이 게시물의 몫으로 세요. 여러 게시물을 보고 팔로우했다면{" "}
              <b className="text-sz-n-900">마지막에 본 게시물</b>의 몫이에요.
            </Note>
          </Section>

          <Section title="본 사람" hint="집계값만 · 개인 식별 정보 없음">
            {data.viewers.ratioSuppressed ? (
              <div className="rounded-[6px] border border-sz-n-200 bg-sz-n-50 px-3 py-[9px] text-[11px] leading-[1.7] text-sz-n-600">
                본 사람이 아직 적어 구성 비율을 보여 주지 않아요
                {data.viewers.minimumSampleSize !== null && (
                  <>
                    {" "}
                    —{" "}
                    <b className="text-sz-n-900">
                      {formatCount(data.viewers.minimumSampleSize)}명
                    </b>{" "}
                    이상부터 보여요
                  </>
                )}
                . 비율이 곧 개인을 가리킬 수 있어서예요.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-7">
                <DistBar title="연령대" items={data.viewers.ageGroups} />
                <DistBar title="성별" items={data.viewers.genders} />
              </div>
            )}
            <Note>
              소셜 로그인 시{" "}
              <b className="text-sz-n-900">
                연령대 · 성별 제공에 동의한 소비자
              </b>
              만 집계해요. 동의하지 않았거나 로그인하지 않고 본 경우는
              미확인으로 나눠요.
            </Note>
            <Note>
              일반 게시물은{" "}
              <b className="text-sz-n-900">노출 · 반응 · 조회 후 행동</b>까지만
              봐요 — 판매와 이어지지 않는 콘텐츠라 구매 · 매출은 집계하지
              않아요. 공구 게시물의 성과는 성과 관리에서 봐요.
            </Note>
          </Section>
        </>
      )}
    </div>
  )
}
