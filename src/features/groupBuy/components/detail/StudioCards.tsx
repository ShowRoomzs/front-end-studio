import type { TaxType } from "@/common/constants/taxType"
import { statusText } from "@/common/utils/statusText"
import {
  InfoTip,
  K3Card,
  K3Group,
  K3Note,
  K3Row,
} from "@/common/components/DetailLayout/DetailLayout"
import { usePolicyValues } from "@/common/hooks/usePolicyValues"
import {
  isRateReward,
  rewardLabel,
  rewardText,
  unitRewardText,
} from "@/common/utils/reward"
import { settlementFlowText } from "@/features/contracts/constants/labels"
import { formatPercent } from "@/features/contracts/utils/format"
import type {
  CreatorContractContent,
  CreatorContractTerminationRequested,
  EvidenceType,
} from "@/features/contracts/types"
import {
  EVIDENCE_ROW,
  evidenceValue,
} from "@/features/contracts/utils/evidence"
import { GbBadge } from "@/features/groupBuy/components/shared/GbParts"
import {
  EMERGENCY_REASON_LABEL,
  POST_REASON_LABEL,
  SUSPENSION_CLAUSE_TEXT,
} from "@/features/groupBuy/constants/params"
import {
  type Detail,
  type EndedSettlement,
  type SalesBasis,
  hasPricedOptions,
  itemSales,
  localMdw,
  localMonthDay,
  md,
  mdDate,
  mdw,
  mdwt,
  num,
  quantityText,
  sellingSituation,
  won,
} from "@/features/groupBuy/utils/view"
import { cn } from "@/lib/utils"
import type { ReactNode } from "react"

/*
  시안 ui-studio-07 rev.6 왼쪽 카드(`.v3c`) — K3 틀. 맨 위 카드는 상태마다 바뀌고(오픈까지 · 요청 · 통지 ·
  주문 종결 · 정산 · 중단), 그 아래 판매 요약 → 상품별 판매 → 내 공구 게시물 → 계약 조건 순서는 고정이다.
  행동 버튼은 오른쪽 패널에만 둔다 — 여기에는 링크(계약 보기)만 있다.
*/

/** 사유 코드 → 문구(운영자 설명이 있으면 그것) */
function reasonText(code: string, detail: string | null) {
  return detail ?? POST_REASON_LABEL[code] ?? code
}

/** 행 묶음 카드 아래 회색 한 줄(시안 `.v3-foot` · 행 묶음 안) */
function RowsFoot(props: { children: ReactNode }) {
  return (
    <p className="m-0 px-5 pb-3.5 text-[12px] leading-[1.6] text-sz-n-500">
      {props.children}
    </p>
  )
}

// ── 체크 목록(시안 `.v3-chk`) ─────────────────────────

type ChkTone = "done" | "now" | "wait" | "todo"

function CheckList(props: {
  rows: Array<{ key: string; tone: ChkTone; label: string; meta: ReactNode }>
}) {
  return (
    <ul className="m-0 list-none p-0">
      {props.rows.map(row => (
        <li
          key={row.key}
          className="grid grid-cols-[24px_minmax(0,1fr)_auto] items-center gap-2.5 border-b border-sz-n-100 py-[11px] text-[13px] text-sz-n-800 last:border-b-0"
        >
          <span
            aria-hidden
            className={cn(
              "flex size-5 items-center justify-center rounded-full border-[1.5px] border-sz-n-300 text-[11px] font-bold text-sz-n-400",
              row.tone === "done" &&
                "border-sz-success-text bg-sz-success-text text-white",
              row.tone === "now" &&
                "border-sz-warning-text text-sz-warning-text"
            )}
          >
            {row.tone === "done" ? "✓" : row.tone === "now" ? "!" : ""}
          </span>
          <span
            className={cn(row.tone === "now" && "font-semibold text-sz-n-900")}
          >
            {row.label}
          </span>
          <em
            className={cn(
              "text-[12px] not-italic tabular-nums text-sz-n-500",
              row.tone === "now" && "font-semibold text-sz-warning-text",
              row.tone === "wait" && "font-medium text-sz-n-700"
            )}
          >
            {row.meta}
          </em>
        </li>
      ))}
    </ul>
  )
}

// ── 오픈까지(B1 · B2 · B3) ───────────────────────────

export function OpenGateCard(props: { detail: Detail }) {
  const { readiness, post } = props.detail
  const gates = readiness?.gates ?? []
  const rejected = post.status === "REJECTED"
  const sla = readiness?.reviewSlaBusinessDays ?? 3
  const doneCount = gates.filter(gate => gate.state === "DONE").length

  const rows = gates.map(gate => {
    const tone: ChkTone =
      gate.state === "DONE"
        ? "done"
        : gate.state === "MY_TURN"
          ? "now"
          : gate.state === "IN_REVIEW"
            ? "wait"
            : "todo"
    switch (gate.key) {
      case "STOCK_CONFIRMED":
        return {
          key: gate.key,
          tone,
          label: "브랜드 준비 물량 확보",
          meta:
            gate.state === "DONE"
              ? `${mdDate(gate.doneAt)} 완료`
              : "브랜드 확인 전",
        }
      case "POST_SUBMITTED": {
        const deadline = readiness?.registrationDeadline
        let meta: string
        if (gate.state === "DONE") {
          meta = `${md(gate.doneAt)} 제출`
        } else if (rejected) {
          meta = "반려 사유 반영 필요"
        } else if (deadline && readiness?.registrationOverdue) {
          meta = `${localMdw(deadline)} 마감 지남`
        } else if (deadline) {
          meta = `${localMdw(deadline)}까지`
        } else {
          meta = "등록 필요"
        }
        return {
          key: gate.key,
          tone,
          label: rejected ? "내 공구 게시물 재등록" : "내 공구 게시물 등록",
          meta,
        }
      }
      case "OPEN_APPROVED":
      default:
        return {
          key: gate.key,
          tone,
          label: "운영팀 오픈 승인",
          meta:
            gate.state === "DONE"
              ? `${mdDate(gate.doneAt)} 승인`
              : gate.state === "IN_REVIEW"
                ? `검토 중${post.expectedReviewDate ? ` · ${localMonthDay(post.expectedReviewDate)} 예정` : ""}`
                : rejected
                  ? "재등록 후 다시 검토"
                  : `등록 후 영업일 ${sla}일`,
        }
    }
  })

  return (
    <K3Card title="오픈까지" aside={`${doneCount} / ${gates.length} 완료`}>
      <CheckList rows={rows} />
    </K3Card>
  )
}

// ── 내 공구 게시물 ───────────────────────────────────

function postMeta(detail: Detail): string {
  const { post, groupBuy, timeline } = detail
  const parts: Array<string> = []
  const submitted = post.submittedAt ? `등록 ${md(post.submittedAt)}` : null
  switch (post.status) {
    case "PENDING_APPROVAL":
      return [submitted, "검토 중에는 수정할 수 없어요"]
        .filter(Boolean)
        .join(" · ")
    case "REJECTED":
      return [submitted, `오픈 ${md(timeline.startAt)}`]
        .filter(Boolean)
        .join(" · ")
    case "SCHEDULED":
      parts.push(
        ...[submitted, `${md(timeline.startAt)} 공개`].filter(
          (part): part is string => !!part
        )
      )
      parts.push("오픈 후 본문만 수정 가능")
      break
    case "EXPOSED":
      if (groupBuy.status === "SUSPENSION_SCHEDULED") {
        return "중단 전까지 노출 유지"
      }
      if (submitted) parts.push(submitted)
      parts.push(`오픈 ${md(post.openedAt ?? groupBuy.openedAt)}`)
      // 연장 요청(B6)에는 패널에 게시물 수정 버튼이 없어 붙이지 않는다
      if (sellingSituation(detail) !== "extensionPending") {
        parts.push("진행 중에는 본문만 수정 가능")
      }
      break
    case "EXPOSURE_SUSPENDED":
      return detail.permissions.canEditPostTitle && groupBuy.status === "READY"
        ? "고쳐도 자동 복귀가 아니라 운영팀 확인 후 해제"
        : "진행 중에는 본문만 수정 가능 · 고쳐도 자동 복귀가 아니라 운영팀 확인 후 해제"
    case "CLOSED":
      if (groupBuy.status === "SUSPENDED") {
        return `${md(groupBuy.endedAt)} 중단과 함께 쇼룸에서 내려감`
      }
      if (groupBuy.status === "TERMINATED") {
        return "계약 해지로 쇼룸에서 내려감"
      }
      return `${md(post.closedAt ?? groupBuy.endedAt)} 노출 종료`
    default:
      return ""
  }
  if (post.lastEditedAt) {
    parts.push(`최근 수정 ${md(post.lastEditedAt)}`)
  }
  return parts.join(" · ")
}

/** 게시물 반려 · 노출 중지 사유(시안 `.v3-reason`) — 옅은 회색 바탕 · 「반려 사유 · 08.19 10:22 · 운영팀」 */
function PostReason(props: {
  title: string
  at: string | null
  children: ReactNode
}) {
  return (
    <div className="mb-3 rounded-[6px] bg-sz-n-50 px-3 py-2.5 text-[13px] leading-[1.55] text-sz-n-800">
      <b className="mb-0.5 block text-[12px] font-semibold text-sz-n-600">
        {[props.title, props.at && md(props.at), "운영팀"]
          .filter(Boolean)
          .join(" · ")}
      </b>
      {props.children}
    </div>
  )
}

export function PostCard(props: { detail: Detail }) {
  const { detail } = props
  const { post, items } = detail
  const hasPost = post.status !== "NOT_WRITTEN" && post.status !== "WRITING"
  const meta = postMeta(detail)
  // 기-08 · 인플 제14조⑤ — 승인 후 수정의 책임 귀속은 숨기지 않는다(안내 박스 대신 ⓘ)
  const editable =
    post.status === "SCHEDULED" ||
    post.status === "EXPOSED" ||
    post.status === "EXPOSURE_SUSPENDED"

  return (
    <K3Card
      title="내 공구 게시물"
      aside={
        <GbBadge
          // 시안 07 · 08 모두 「노출 중지」는 노랑이다(서버 톤은 빨강)
          tone={
            post.status === "EXPOSURE_SUSPENDED" ? "WARNING" : post.statusTone
          }
        >
          {statusText(post.statusLabel)}
        </GbBadge>
      }
    >
      {!hasPost ? (
        <p className="m-0 text-[13px] text-sz-n-600">
          {post.status === "WRITING"
            ? "임시저장한 게시물이 있어요 · 등록해야 운영팀 검토가 시작돼요 · 공구 1건당 게시물 1개"
            : `아직 작성하지 않았어요 · 계약 상품 ${items.length}건과 가격이 자동으로 담겨요 · 공구 1건당 게시물 1개`}
        </p>
      ) : (
        <>
          {post.status === "REJECTED" && post.rejection && (
            <PostReason
              title="반려 사유"
              at={post.rejection.rejectedAt ?? post.reviewedAt}
            >
              {reasonText(post.rejection.code, post.rejection.detail)}
            </PostReason>
          )}
          {post.hidden && post.status === "EXPOSURE_SUSPENDED" && (
            <PostReason title="노출 중지 사유" at={post.hidden.hiddenAt}>
              {reasonText(post.hidden.code, post.hidden.detail)}
            </PostReason>
          )}
          <b className="mb-1 block text-[13px] font-semibold text-sz-n-900">
            {post.title ?? "(제목 없음)"}
          </b>
          {post.content && (
            <p className="m-0 mb-2 whitespace-pre-line text-[13px] leading-[1.55] text-sz-n-600">
              {post.content}
            </p>
          )}
          {meta && (
            <div className="flex items-start gap-1.5 text-[12px] tabular-nums text-sz-n-500">
              <span>{meta}</span>
              {editable && (
                <InfoTip text="승인 후 수정한 내용의 법적 책임은 나에게 있어요 · 운영팀은 삭제 · 노출 중지 · 수정 요청을 할 수 있어요 · 가격 · 상품 구성은 바꿀 수 없어요" />
              )}
            </div>
          )}
        </>
      )}
    </K3Card>
  )
}

// ── 표(시안 `.v3-tb`) ────────────────────────────────

const TH = "border-b border-sz-n-200 py-2 text-[12px] font-medium text-sz-n-500"
const TD = "border-b border-sz-n-100 py-[11px] text-sz-n-800"
const R = "text-right tabular-nums"

/** 서버가 상품별 금액을 내리지 않아 셀 수 없는 칸 */
function NotReady() {
  return <span className="text-sz-n-400">준비 중</span>
}

/** 상품 — 오픈 전(B1~B4). 공구가 · 1개당 리워드는 계약 확정값. 리워드율로 서명한 계약만 율 칸이 있다(rev.19) */
export function ItemsCard(props: { detail: Detail }) {
  const { items, timeline } = props.detail
  const byRate = items.some(isRateReward)
  return (
    <K3Card title="상품">
      <table className="w-full border-collapse text-[12px]">
        <thead>
          <tr>
            <th className={cn(TH, "text-left")}>상품</th>
            <th className={cn(TH, R)}>공구가</th>
            {byRate && <th className={cn(TH, R)}>리워드율</th>}
            <th className={cn(TH, R)}>1개당 리워드</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, index) => (
            <ItemRows
              key={`${item.productId ?? "x"}-${index}`}
              item={item}
              byRate={byRate}
            />
          ))}
        </tbody>
      </table>
      <K3Note>판매 요약은 {mdwt(timeline.startAt)} 오픈부터 집계돼요</K3Note>
    </K3Card>
  )
}

/** 상품 행 + 옵션 행 — 1개당 리워드는 옵션마다 다를 수 있다 */
function ItemRows(props: { item: Detail["items"][number]; byRate: boolean }) {
  const { item, byRate } = props
  const options = (item.options ?? []).filter(
    option => option.variantName !== null
  )
  return (
    <>
      <tr>
        <td className={TD}>
          {item.productName}
          {options.length > 0 && (
            <span className="ml-1 text-[11px] text-sz-n-500">(기본 옵션)</span>
          )}
        </td>
        <td className={cn(TD, R)}>{won(item.groupBuyPrice)}</td>
        {byRate && (
          <td className={cn(TD, R)}>{formatPercent(item.myRewardRate)}</td>
        )}
        <td className={cn(TD, R)}>
          <b className="font-semibold text-sz-n-900">
            {item.unitReward !== null
              ? won(item.unitReward)
              : (unitRewardText(item) ?? "—")}
          </b>
        </td>
      </tr>
      {options.map((option, index) => (
        <tr key={`${option.variantId ?? "o"}-${index}`}>
          <td className={cn(TD, "pl-3 text-[12px] text-sz-n-500")}>
            └ {option.variantName}
          </td>
          <td className={cn(TD, R, "text-[12px] text-sz-n-500")}>
            {won(option.salePrice)}
          </td>
          {byRate && (
            <td className={cn(TD, R, "text-[12px] text-sz-n-500")}>
              {formatPercent(item.myRewardRate)}
            </td>
          )}
          <td className={cn(TD, R, "text-[12px] text-sz-n-600")}>
            {won(option.unitReward ?? item.unitReward)}
          </td>
        </tr>
      ))}
    </>
  )
}

const REWARD_HEAD: Record<SalesBasis, string> = {
  LIVE: "예상 리워드",
  PROVISIONAL: "예상 리워드",
  CONFIRMED: "확정 리워드",
  SETTLED: "확정 리워드",
  SUSPENDED: "예상 리워드",
}

/** 상품별 판매 — 진행중부터. 기존 「판매 실적 · 공구 상품 항목 · 내가 받는 금액」을 한 표로 합쳤다(rev.6 ②) */
export function ItemSalesCard(props: { detail: Detail; basis: SalesBasis }) {
  const { detail, basis } = props
  const { items, sales } = detail
  const totalQuantity = quantityText(detail).total
  const foot: Record<SalesBasis, string> = {
    LIVE: "공구 종료 후 구매확정 · 반품이 완료되면 확정돼요 · 주문 · 배송 · 환불은 브랜드가 처리해요",
    PROVISIONAL: "잠정치 · 남은 주문이 정리되면 확정돼요",
    CONFIRMED: "확정치 · 공제 전 금액",
    SETTLED: "확정치 · 공제 전 금액",
    SUSPENDED: "중단 전 결제 완료 주문은 정상 정산돼요",
  }
  return (
    <K3Card title="상품별 판매">
      <table className="w-full border-collapse text-[12px]">
        <thead>
          <tr>
            <th className={cn(TH, "text-left")}>상품</th>
            <th className={cn(TH, R)}>공구가</th>
            <th className={cn(TH, R)}>{rewardLabel(items)}</th>
            <th className={cn(TH, R)}>판매 수량</th>
            <th className={cn(TH, R)}>판매 금액</th>
            <th className={cn(TH, R)}>{REWARD_HEAD[basis]}</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, index) => {
            const row = itemSales(detail, index)
            const unknown = sales !== null && row.amount === null
            return (
              <tr key={`${item.productId ?? "x"}-${index}`}>
                <td className={TD}>
                  {item.productName}
                  {hasPricedOptions(item) && (
                    <span className="ml-1 text-[11px] text-sz-n-500">
                      (옵션별 단가)
                    </span>
                  )}
                </td>
                <td className={cn(TD, R)}>{won(item.groupBuyPrice)}</td>
                <td className={cn(TD, R)}>{rewardText(item) ?? "—"}</td>
                <td className={cn(TD, R)}>
                  {row.quantity === null ? "—" : `${num(row.quantity)}개`}
                </td>
                <td className={cn(TD, R)}>
                  {unknown ? <NotReady /> : won(row.amount)}
                </td>
                <td className={cn(TD, R)}>
                  {unknown ? (
                    <NotReady />
                  ) : (
                    <b className="font-semibold text-sz-n-900">
                      {won(row.reward)}
                    </b>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
        {items.length > 1 && (
          <tfoot>
            <tr className="font-semibold text-sz-n-900">
              <td className="pb-3 pt-3">합계</td>
              <td />
              <td />
              <td className={cn("pb-3 pt-3", R)}>
                {sales ? `${num(totalQuantity)}개` : "—"}
              </td>
              <td className={cn("pb-3 pt-3", R)}>{won(sales?.amount)}</td>
              <td className={cn("pb-3 pt-3", R)}>{won(sales?.myReward)}</td>
            </tr>
          </tfoot>
        )}
      </table>
      <K3Note>{foot[basis]}</K3Note>
    </K3Card>
  )
}

// ── 판매 요약(시안 `.v3-sum`) ─────────────────────────

function SumCell(props: {
  label: string
  value: ReactNode
  unit: string
  sub: string
  first?: boolean
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-1 pr-4",
        !props.first && "border-l border-sz-n-100 pl-5"
      )}
    >
      <span className="text-[12px] text-sz-n-600">{props.label}</span>
      <b className="text-[18px] font-semibold tracking-[-.2px] tabular-nums text-sz-n-900">
        {props.value}
        <small className="ml-px text-[13px] font-medium">{props.unit}</small>
      </b>
      <em
        className="truncate text-[11px] not-italic text-sz-n-500"
        title={props.sub}
      >
        {props.sub}
      </em>
    </div>
  )
}

export function SalesSummaryCard(props: { detail: Detail; basis: SalesBasis }) {
  const { detail, basis } = props
  const { sales, orderClosure, post } = detail
  const { total, breakdown } = quantityText(detail)
  const unclosed = orderClosure?.unclosed.total ?? null
  const value = (n: number | null | undefined) => (sales ? num(n) : "—")
  const refunded = sales?.refundedCount

  let aside: string
  let labels: [string, string, string, string] = [
    "판매 금액",
    "주문",
    "판매 수량",
    "예상 리워드",
  ]
  let subs: [string, string, string]
  switch (basis) {
    case "PROVISIONAL":
      aside = unclosed !== null ? `잠정 · ${num(unclosed)}건 미확정` : "잠정"
      subs = [
        "확정 시 변동",
        unclosed !== null ? `${num(unclosed)}건 미확정` : "누적",
        "확정 시 변동",
      ]
      break
    case "CONFIRMED":
      aside = "주문 완료 기준 · 확정"
      labels = ["판매 금액", "주문", "판매 수량", "확정 리워드"]
      subs = ["확정", "전부 종료", "세금 공제 전"]
      break
    case "SETTLED":
      aside = "확정"
      labels = ["확정 판매 금액", "확정 주문", "확정 수량", "확정 리워드"]
      subs = [
        refunded != null ? `환불 ${num(refunded)}건 반영` : "환불 반영",
        refunded != null ? `환불 ${num(refunded)}건 제외` : "환불 제외",
        "지급 완료",
      ]
      break
    case "SUSPENDED":
      aside = "중단 시점 실적"
      subs = ["확정 대기", "중단 전 접수", "정산 예정"]
      break
    default:
      aside = "잠정 · 취소 · 반품 반영"
      subs = [
        "취소 · 반품 제외",
        // 시안 B5a — 노출 중지 중에는 그 뒤 들어온 주문 수
        post.status === "EXPOSURE_SUSPENDED" &&
        sales?.ordersSinceHidden !== null &&
        sales?.ordersSinceHidden !== undefined
          ? `노출 중지 이후 ${num(sales.ordersSinceHidden)}건`
          : "누적",
        "세금 공제 전 · 종료 후 확정",
      ]
  }

  return (
    <K3Card title="판매 요약" aside={aside}>
      <div className="grid grid-cols-4">
        <SumCell
          first
          label={labels[0]}
          value={value(sales?.amount)}
          unit="원"
          sub={subs[0]}
        />
        <SumCell
          label={labels[1]}
          value={value(sales?.orderCount)}
          unit="건"
          sub={subs[1]}
        />
        <SumCell
          label={labels[2]}
          value={value(total)}
          unit="개"
          sub={breakdown || "—"}
        />
        <SumCell
          label={labels[3]}
          value={value(sales?.myReward)}
          unit="원"
          sub={subs[2]}
        />
      </div>
    </K3Card>
  )
}

// ── 계약 조건 ────────────────────────────────────────

/** 계약 상세에서 가져온 값 — 공구 응답에는 세금 · 콘텐츠 의무가 없다 */
export interface ContractTerms {
  /** 증빙 유형 — 06 리워드 세금 행과 같은 말(비사업자 · 원천징수 2.2% 등) */
  evidence: EvidenceType | null
  taxType: TaxType | null
  /** 원고료 지급 시점 뒤 N영업일 — 모르면 null */
  fixedFeeBusinessDays: number | null
  content: CreatorContractContent
}

function contentText(content: CreatorContractContent): string {
  const parts = [
    content.feedCount ? `피드 ${content.feedCount}` : null,
    content.reelsCount ? `릴스 ${content.reelsCount}` : null,
    content.storyCount ? `스토리 ${content.storyCount}` : null,
  ].filter(Boolean)
  return parts.length > 0 ? parts.join(" · ") : "없음"
}

export function TermsCard(props: {
  detail: Detail
  /** undefined = 불러오는 중 · null = 불러오지 못함 */
  terms: ContractTerms | null | undefined
  onOpenContract: () => void
}) {
  const { detail, terms, onOpenContract } = props
  const { fixedFee, contract } = detail
  const policy = usePolicyValues()
  const pending = terms === undefined ? "…" : "—"

  return (
    <K3Card title="계약 조건" aside="계약에서 상속 · 바꿀 수 없음" body="flush">
      <K3Group>
        <K3Row
          label="원고료(고정 지급)"
          tip={
            fixedFee.amount === null
              ? undefined
              : `${fixedFee.triggerLabel ? `${fixedFee.triggerLabel} ` : ""}${terms?.fixedFeeBusinessDays ? `${terms.fixedFeeBusinessDays}영업일 내에 ` : ""}브랜드가 직접 지급 · SHOWROOMZ는 지급을 보증하지 않아요`
          }
        >
          {fixedFee.amount === null ? "없음" : won(fixedFee.amount)}
        </K3Row>
        <K3Row
          label="리워드 세금"
          tip={terms?.evidence ? EVIDENCE_ROW[terms.evidence].tip : undefined}
        >
          {terms
            ? terms.evidence
              ? evidenceValue(terms.evidence, terms.taxType)
              : "—"
            : pending}
        </K3Row>
        <K3Row label="정산" tip={settlementFlowText(policy)}>
          확정 후 {policy.settlementPayoutBusinessDays}영업일 내 지급
        </K3Row>
        {/* rev.6 ④ — 콘텐츠 의무는 플랫폼이 세지 않는다. 계약서 값만 참고로 */}
        <K3Row
          label="콘텐츠 의무"
          tip="계약서 기준 참고용 · 이행은 직접 관리하고 SHOWROOMZ는 집계하지 않아요"
        >
          {terms ? contentText(terms.content) : pending}
        </K3Row>
        <K3Row label="원 계약">
          {contract.contractNumber}
          <button
            type="button"
            onClick={onOpenContract}
            className="ml-1.5 cursor-pointer text-[12px] font-medium text-sz-accent-600 hover:underline"
          >
            계약 보기 ›
          </button>
        </K3Row>
      </K3Group>
    </K3Card>
  )
}

// ── 맨 위 카드 — 진행중의 걸린 일(B13 · B10 · B6) ─────

/** B13 직권 중단 사전 통지 — 소명 창구는 운영팀 채널 하나(기-21) */
export function NoticeCard(props: { detail: Detail }) {
  const notice = props.detail.adminSuspension
  const policy = usePolicyValues()
  if (!notice) {
    return null
  }
  const clause = notice.reasonClause
    ? SUSPENSION_CLAUSE_TEXT[notice.reasonClause]
    : null
  const appealTerm = `예고 후 ${policy.groupBuySuspensionAppealBusinessDays}영업일`
  return (
    <K3Card title="중단 예고" aside="운영팀 예고" body="flush">
      <K3Group>
        <K3Row label="사유" sub={notice.noticeBody || undefined}>
          {clause ? clause.split("(")[0].trim() : "운영팀 중단"}
        </K3Row>
        <K3Row label="예고">{mdwt(notice.noticedAt)}</K3Row>
        <K3Row label="중단 예정" sub="의견 제출 기한 다음 영업일">
          {mdwt(notice.executeScheduledAt)}
        </K3Row>
        <K3Row
          label="의견 제출 기한"
          sub={notice.appealDeadlineAt ? appealTerm : undefined}
          tip="의견은 운영팀 채널 한 곳에서 받아요 · 기한까지 답이 없으면 지금 자료로 판단해요"
        >
          {notice.appealDeadlineAt ? mdwt(notice.appealDeadlineAt) : appealTerm}
        </K3Row>
      </K3Group>
      <RowsFoot>
        중단 예고 → 의견 → 중단 또는 철회 · 중단 전까지는 계속 판매돼요
      </RowsFoot>
    </K3Card>
  )
}

/** B10 검토 중인 중단 · 조기 마감 요청 — 요청은 상태가 아니다 */
export function RequestCard(props: { detail: Detail }) {
  const { activeRequest: request, brand } = props.detail
  if (!request) {
    return null
  }
  const label = request.type === "EARLY_CLOSE" ? "조기 마감" : "공구 중단"
  return (
    <K3Card
      title={request.mine ? `내 ${label} 요청` : `브랜드의 ${label} 요청`}
      body="flush"
    >
      <K3Group>
        <K3Row label="요청">
          {request.mine ? "나" : brand.name} · {md(request.requestedAt)}
        </K3Row>
        <K3Row
          label="사유"
          sub={request.mine && request.memo ? request.memo : undefined}
        >
          {statusText(request.reasonLabel) ?? request.reasonCode}
        </K3Row>
        <K3Row
          label="결과"
          tip={
            request.type === "EARLY_CLOSE"
              ? "결과는 알림으로 와요 · 승인되면 조기 마감(정상 종료), 반려되면 원래 일정대로 계속"
              : "결과는 알림으로 와요 · 승인되면 중단, 반려되면 원래 일정대로 계속"
          }
        >
          운영팀 검토 중
        </K3Row>
      </K3Group>
      <RowsFoot>
        요청은 상태가 아니에요 · 검토 중에도 공구는 계속 팔려요
      </RowsFoot>
    </K3Card>
  )
}

/** B6 브랜드의 기간 연장 요청 — 수락 · 거절 버튼은 패널에 */
/**
 * B4r 브랜드의 계약 해지 요청 · 운영팀 검토 중(시안 07 rev.8 · 요청서 Z-6) — 준비중 · 준비완료 맨 위(같은 카드).
 * 요청은 원 계약에 붙어 있어 계약 상세의 `terminationRequested`를 그린다(06 S6r과 같은 요청).
 */
export function TerminationRequestCard(props: {
  detail: Detail
  termination: CreatorContractTerminationRequested
}) {
  const { detail, termination } = props
  return (
    <K3Card title="브랜드의 계약 해지 요청" body="flush">
      <K3Group>
        <K3Row label="요청">
          {detail.brand.name} · {md(termination.requestedAt)}
        </K3Row>
        <K3Row label="사유">{statusText(termination.reasonLabel)}</K3Row>
        {termination.memo && (
          <K3Row label="브랜드 메모">
            <span className="whitespace-pre-line font-normal">
              {termination.memo}
            </span>
          </K3Row>
        )}
        <K3Row
          label="결과"
          tip="결과는 알림으로 와요 · 해지되면 공구는 열리지 않고, 반려되면 원래 일정대로 열려요"
        >
          운영팀 검토 중
        </K3Row>
      </K3Group>
      <RowsFoot>
        의견은 운영팀 채널에 답글로 남겨요 · 처리되기 전까지 공구는{" "}
        {statusText(detail.groupBuy.statusLabel)} 그대로예요
      </RowsFoot>
    </K3Card>
  )
}

export function ExtensionCard(props: { detail: Detail }) {
  const { extension, brand, items } = props.detail
  if (!extension) {
    return null
  }
  return (
    <K3Card
      title="브랜드의 기간 연장 요청"
      aside="내 수락이 있어야 반영"
      body="flush"
    >
      <K3Group>
        <K3Row
          label="연장 후 종료"
          sub={`+${extension.days}일 · 총 기간 ${extension.beforeTotalDays}일 → ${extension.afterTotalDays}일`}
        >
          {mdwt(extension.afterEndAt)}
        </K3Row>
        <K3Row label="현재 종료">{mdwt(extension.beforeEndAt)}</K3Row>
        <K3Row label="요청 사유">{extension.reason || "—"}</K3Row>
        <K3Row label="요청">
          {brand.name} · {md(extension.requestedAt)}
        </K3Row>
      </K3Group>
      <RowsFoot>
        답하지 않으면 원래 종료일에 닫혀요 · 원고료(고정 지급) ·{" "}
        {rewardLabel(items)}
        {items.some(isRateReward) ? "은" : "는"} 늘지 않아요
      </RowsFoot>
    </K3Card>
  )
}

// ── 맨 위 카드 — 종결 후(B7 · B11 · B8 · B9) ─────────

/** B7 주문 종결 대기 — 처리 주체는 브랜드라 할 일은 없다 */
export function OrderClosureCard(props: { detail: Detail }) {
  const closure = props.detail.orderClosure
  const policy = usePolicyValues()
  return (
    <K3Card
      title="주문 완료"
      aside={
        closure
          ? `${num(closure.closedCount)} / ${num(closure.totalCount)}건`
          : undefined
      }
    >
      {closure ? (
        <CheckList
          rows={[
            {
              key: "closed",
              tone: "done",
              label: "구매확정",
              meta: `${num(closure.closedCount)}건`,
            },
            {
              key: "shipping",
              tone: "wait",
              label: "배송 처리 대기 · 브랜드 소관",
              meta: `${num(closure.unclosed.awaitingShipment)}건`,
            },
            {
              key: "return",
              tone: "wait",
              label: "반품 처리 중 · 환불 시 리워드 차감",
              meta: `${num(closure.unclosed.inReturnOrExchange)}건`,
            },
          ]}
        />
      ) : (
        <p className="m-0 text-[13px] text-sz-n-600">
          주문 집계를 불러오지 못했어요
        </p>
      )}
      <K3Note>
        모두 완료되면 정산이 생기고 {policy.settlementReviewBusinessDays}영업일
        확인 기간이 열려요 · 교환 건은 구매확정 7일을 새로 세요
      </K3Note>
    </K3Card>
  )
}

/** B11 정산으로 이관 — 금액 확인 · 조정 요청은 정산 관리 소관 */
export function SettlementCard(props: {
  detail: Detail
  settlement: EndedSettlement
}) {
  const { detail, settlement } = props
  const closure = detail.orderClosure
  return (
    <K3Card title="정산" body="flush">
      <K3Group>
        <K3Row label="정산 단계">
          {/* 정산 관리와 같은 이름 — 서버 「분배 실패」를 「지급 실패」로 덮은 값(utils/view `endedSettlement`) */}
          {settlement.statusLabel}
        </K3Row>
        {settlement.status === "REVIEWING" && settlement.reviewDueAt && (
          <K3Row label="확인 기한" sub="요청이 없으면 다음 날 자동 확정">
            {mdwt(settlement.reviewDueAt)}
          </K3Row>
        )}
        {closure && (
          <K3Row label="주문 완료">
            {num(closure.closedCount)} / {num(closure.totalCount)}건
            {settlement.ordersClosedAt &&
              ` · ${mdDate(settlement.ordersClosedAt)}`}
          </K3Row>
        )}
      </K3Group>
      <RowsFoot>금액 확인 · 조정 요청 · 지급은 정산 관리에서 해요</RowsFoot>
    </K3Card>
  )
}

/** B8 정산 결과 — 공제 전 합계까지만(원천징수 · 실입금액은 정산 관리) */
export function SettledCard(props: { detail: Detail }) {
  const { detail } = props
  const fee = detail.fixedFee.amount
  const reward =
    detail.settlement?.confirmedReward ?? detail.sales?.myReward ?? null
  /*
    서버 `settlement.totalBeforeDeduction` · `fixedFeeAmount`는 폐기(항상 null · §41-1 #14).
    시안 rev.6은 「원고료(고정 지급) + 판매 리워드」 합계를 그리므로 계약 원고료(고정 지급)와 확정 리워드를 더한다
  */
  const total =
    detail.settlement?.totalBeforeDeduction ??
    (reward === null ? null : reward + (fee ?? 0))
  return (
    <K3Card title="정산 결과" body="flush">
      <K3Group>
        <K3Row
          label="합계"
          sub={
            fee
              ? "공제 전 · 원고료(고정 지급) + 판매 리워드"
              : "공제 전 · 판매 리워드"
          }
        >
          {won(total)}
        </K3Row>
        {fee !== null && (
          <K3Row
            label="원고료(고정 지급)"
            tip="브랜드가 직접 지급 · SHOWROOMZ를 거치지 않아요"
          >
            {won(fee)}
          </K3Row>
        )}
        <K3Row label="판매 리워드">{won(reward)}</K3Row>
        <K3Row label="정산일">
          {mdw(detail.settlement?.settledAt ?? detail.groupBuy.settledAt)}
        </K3Row>
      </K3Group>
      <RowsFoot>원천징수 · 실입금액은 정산 관리에서 확인해요</RowsFoot>
    </K3Card>
  )
}

/** B9 공구 중단 — 위험 종결. 게시물 「중단」은 없고 문장이 「중단으로 내려간 건」을 밝힌다 */
export function SuspendedCard(props: { detail: Detail }) {
  const { detail } = props
  const { closure, groupBuy, fixedFee } = detail
  const isAdmin =
    closure?.source === "ADMIN_NOTICE" || closure?.source === "ADMIN_EMERGENCY"
  const requester = closure?.requester ?? null
  const decidedAt = md(closure?.decidedAt ?? groupBuy.endedAt)
  const reason = isAdmin
    ? closure?.adminBasis?.reasonClause
      ? SUSPENSION_CLAUSE_TEXT[closure.adminBasis.reasonClause]?.split("(")[0]
      : closure?.adminBasis?.emergencyReason
        ? EMERGENCY_REASON_LABEL[closure.adminBasis.emergencyReason]
        : null
    : (statusText(requester?.reasonLabel) ?? requester?.reasonCode ?? null)
  const handled = isAdmin
    ? `운영팀 중단 ${decidedAt}`
    : requester
      ? `${requester.mine ? "내" : "브랜드"} 요청 ${mdDate(requester.requestedAt)} · 운영팀 승인 ${decidedAt}`
      : `운영팀 승인 ${decidedAt}`

  return (
    <K3Card title="공구 중단" body="flush">
      <K3Group>
        <K3Row label="사유">{reason?.trim() || "—"}</K3Row>
        <K3Row label="처리" sub={closure?.decisionReason ?? undefined}>
          {handled}
        </K3Row>
        {fixedFee.amount !== null && fixedFee.amount > 0 && (
          <K3Row
            label="원고료(고정 지급)"
            tip="브랜드가 직접 지급한 돈이라 SHOWROOMZ가 되돌릴 대상이 없어요"
          >
            회수 없음
          </K3Row>
        )}
        <K3Row
          label="판매 리워드"
          tip="중단 이후 남은 기간에 대한 리워드 청구권은 소멸해요"
        >
          중단 전 주문만 정산
        </K3Row>
      </K3Group>
      <RowsFoot>
        이미 접수된 주문의 배송 · 환불은 브랜드가 계속 처리해요
      </RowsFoot>
    </K3Card>
  )
}
