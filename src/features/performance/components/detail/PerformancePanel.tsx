import {
  PanelActions,
  PanelAmount,
  PanelCard,
  PanelFine,
  PanelHistory,
  PanelStatus,
  PanelSteps,
  type PanelStepState,
} from "@/common/components/DetailLayout/DetailLayout"
import { Button } from "@/components/ui/button"
import { REWARD_STAGE_LABEL } from "@/features/performance/constants/params"
import { useDownloadPerformanceReport } from "@/features/performance/hooks/usePerformanceQueries"
import type { CreatorPerformanceDetail } from "@/features/performance/types"
import { stageDates } from "@/features/performance/utils/devFill"
import {
  formatEventMonthDay,
  formatKstMonthDay,
  formatSignedWon,
  formatWon,
  formatWonOrDash,
  pendingReturnCount,
} from "@/features/performance/utils/format"
import { cn } from "@/lib/utils"
import { Download } from "lucide-react"
import { type ReactNode } from "react"

/*
  09 성과 관리 상세 오른쪽 고정 패널(K3) — 상태 문장 → 내 리워드(판매 리워드 + 원고료(고정 지급) 합산 · 세전 · 계약 기준)
  → 진행 3단계(집계 중 → 정산 확인 → 정산 완료) → 버튼 → 이력.
  사업자 판매 리워드는 부가세 포함 금액이다(12.10 · 리워드 = 부가세 포함 2026-11-10~ · 서버 `Payout.businessType`).
  돈은 정산 행 그대로다(서버) — 확정 전에는 합계 대신 「정산 후 확정」 · 「합의 후 확정」을 그린다.
  성과 화면은 해석 화면이라 조정 응답 버튼이 없다 — [이슈 스레드 열기]로만 보낸다.

  [성과 보고서 다운로드]는 서버 `reportAvailable`(정산 완료)이 참일 때만 켠다 — 집계 중 · 조정 협의 중 비활성(시안).
  누르면 서버가 만든 PDF(설계서 63 · `GET /v1/creator/performance/{id}/report`)를 내려받는다.
  지급 실패는 정산 화면의 일이라 성과에서는 「정산 완료」로 본다(1220 · `utils/status.ts`).
*/

/** 시안 `.rp .row` — 패널 금액 내역 한 줄 */
function AmountRow(props: {
  label: ReactNode
  value: ReactNode
  sub?: ReactNode
  tone?: "plus"
}) {
  return (
    <div className="border-b border-sz-n-100 py-[7px] text-[13px]">
      <div className="flex justify-between gap-3">
        <span className="text-sz-n-600">{props.label}</span>
        <b
          className={cn(
            "shrink-0 font-semibold tabular-nums",
            props.tone === "plus" ? "text-sz-success-text" : "text-sz-n-900"
          )}
        >
          {props.value}
        </b>
      </div>
      {props.sub !== undefined && (
        <div className="mt-0.5 text-[11px] text-sz-n-500">{props.sub}</div>
      )}
    </div>
  )
}

/** 패널 전체 폭 버튼 — 비활성 이유는 title로(비활성 버튼은 마우스를 받지 않아 감싼 칸이 받는다) */
function PanelButton(props: {
  children: ReactNode
  onClick?: () => void
  primary?: boolean
  disabled?: boolean
  title?: string
}) {
  const { children, onClick, primary = false, disabled = false, title } = props
  return (
    <span title={disabled ? title : undefined} className="flex w-full">
      <Button
        variant={primary ? "default" : "outline"}
        className="w-full"
        disabled={disabled}
        onClick={onClick}
      >
        {children}
      </Button>
    </span>
  )
}

export function PerformancePanel(props: {
  detail: CreatorPerformanceDetail
  onSettlement: (settlementId: number) => void
  onThread: (threadId: number) => void
  onContract: () => void
}) {
  const { detail, onSettlement, onThread, onContract } = props
  const { groupBuy, reward, notice } = detail
  const status = groupBuy.status
  const stage = reward.stage
  const report = useDownloadPerformanceReport()
  const settled = status === "SETTLED"
  /** 1220 — 지급이 실패해도 성과는 「정산 완료」 · 지급 상황은 정산 관리로 보낸다 */
  const payoutTrouble = reward.settlementStatusLabel?.includes("실패") ?? false
  const adjusting = status === "ADJUSTING"
  // 집계 중 안에서도 정산 행이 생겼으면(정산 확인 · 지급 예정) 2단계에 와 있다
  const reviewing =
    status === "COLLECTING" &&
    (reward.settlementId !== null || reward.settlementStatusLabel !== null)
  const ended = formatEventMonthDay(groupBuy.periodEndAt)
  const dates = stageDates(detail)
  const pendingReturns = pendingReturnCount(detail)
  const threadId = reward.adjustmentThreadId ?? notice?.threadId ?? null
  const agreedOn = reward.adjustment
    ? formatEventMonthDay(reward.adjustment.agreedAt)
    : null
  const business = reward.payout.businessType === "BUSINESS"
  /**
   * 리워드 = 부가세 포함(2026-11-10~) — 확정 뒤에는 실지급액이 확정 판매 리워드와 같은지로 가린다(그 전
   * 정산은 리워드에 부가세를 더해 지급했다). 확정 전 공구는 지금 정책(포함)이다.
   */
  const vatInclusive =
    business &&
    (stage !== "CONFIRMED" ||
      reward.payout.amount === null ||
      reward.payout.amount === reward.finalRewardAmount)
  /** 12.10 — 사업자 판매 리워드 줄에 「부가세 포함」을 붙인다 */
  const vatTag = business
    ? vatInclusive
      ? " · 부가세 포함"
      : " · 부가세 별도"
    : ""
  /**
   * 실지급 줄 보조문 — 서버 문장(「비사업자 · N% 원천징수는 SHOWROOMZ가 신고」)은 12.10에 폐기된 신고 주체
   * 표기라 화면 문구로 바꾼다. 비사업자는 줄을 두지 않는다(시안 09 D1).
   */
  const payoutNote = business
    ? vatInclusive
      ? "리워드 전액 · 부가세 포함"
      : "판매 리워드 + 부가세"
    : undefined

  // ---------------------------------------------------------------- 상태 문장

  let title: ReactNode
  let sub: ReactNode
  if (adjusting) {
    title = (
      <span className="text-sz-warning-text">정산 조정을 협의하고 있어요</span>
    )
    sub = reward.adjustmentDeadlineAt
      ? `${formatKstMonthDay(reward.adjustmentDeadlineAt)}까지 합의가 없으면 원래 금액으로 확정돼요 · 응답은 이슈에서`
      : "응답은 이슈에서 해요"
  } else if (settled && reward.adjustment) {
    title = "조정이 합의돼 정산이 완료됐어요"
    sub = `${agreedOn} ${reward.adjustment.agreedProposalLabel}에 양측 동의 · 판매 리워드 ${formatSignedWon(reward.adjustment.delta)}`
  } else if (settled) {
    title = "정산이 완료됐어요"
    sub = payoutTrouble
      ? "지급 상황은 정산 관리에서 확인해요"
      : dates.paidAt
        ? `${dates.paidAt} 지급 · 실지급은 정산 관리에서`
        : "실지급은 정산 관리에서 확인해요"
  } else if (reviewing) {
    title = "정산을 확인하고 있어요"
    sub = "정산이 확정되면 리워드가 지급돼요"
  } else {
    title = "주문을 집계하고 있어요"
    sub = pendingReturns
      ? `미처리 반품 ${pendingReturns}건이 완료되면 정산 확인으로 넘어가요`
      : "주문 처리가 모두 완료되면 정산 확인으로 넘어가요"
  }

  // ---------------------------------------------------------------- 내 리워드

  const total =
    stage === "CONFIRMED" && reward.totalRewardAmount !== null ? (
      formatWon(reward.totalRewardAmount)
    ) : (
      <span className="block text-[18px] text-sz-n-500">
        {REWARD_STAGE_LABEL[stage]}
      </span>
    )
  const fixedFeeRow = (
    <AmountRow
      label="원고료(고정 지급) · 브랜드 직접 지급"
      value={formatWon(reward.fixedFeeAmount)}
    />
  )
  const payoutRow = stage === "CONFIRMED" && (
    <AmountRow
      label="실지급(판매 리워드)"
      value={formatWonOrDash(reward.payout.amount)}
      sub={payoutNote}
    />
  )

  let rows: ReactNode
  if (reward.adjustment) {
    rows = (
      <>
        <AmountRow
          label={`판매 리워드 · 원래${vatTag}`}
          value={formatWonOrDash(reward.originalRewardAmount)}
        />
        <AmountRow
          label={`조정 반영 · ${agreedOn} 합의`}
          value={formatSignedWon(reward.adjustment.delta)}
          tone={reward.adjustment.delta > 0 ? "plus" : undefined}
        />
        <AmountRow
          label={`확정 판매 리워드${vatTag}`}
          value={formatWonOrDash(reward.finalRewardAmount)}
        />
        {fixedFeeRow}
        {payoutRow}
      </>
    )
  } else if (stage === "AFTER_AGREEMENT") {
    rows = (
      <>
        <AmountRow
          label={`판매 리워드 · 원래${vatTag}`}
          value={formatWonOrDash(reward.originalRewardAmount)}
        />
        {reward.myRequest && (
          <AmountRow
            label={`내 요청 · ${formatEventMonthDay(reward.myRequest.at)}`}
            value={formatWon(reward.myRequest.amount)}
          />
        )}
        {reward.counterProposal && (
          <AmountRow
            label={`브랜드 제안 · ${formatEventMonthDay(reward.counterProposal.at)}`}
            value={formatWon(reward.counterProposal.amount)}
          />
        )}
        {fixedFeeRow}
      </>
    )
  } else if (stage === "AFTER_SETTLEMENT") {
    rows = (
      <>
        <AmountRow
          label={`판매 리워드(예정)${vatTag}`}
          value={formatWonOrDash(reward.originalRewardAmount)}
        />
        {fixedFeeRow}
      </>
    )
  } else {
    rows = (
      <>
        <AmountRow
          label={`판매 리워드${vatTag}`}
          value={formatWonOrDash(reward.finalRewardAmount)}
        />
        {fixedFeeRow}
        {payoutRow}
      </>
    )
  }

  // ---------------------------------------------------------------- 진행 단계

  const steps: Array<{ label: string; meta?: string; state: PanelStepState }> =
    settled
      ? [
          { label: "집계 중", meta: `${ended} 종료`, state: "done" },
          {
            label: "정산 확인",
            meta: agreedOn
              ? `조정 합의 ${agreedOn}`
              : (dates.collectedAt ?? dates.confirmedAt ?? undefined),
            state: "done",
          },
          {
            label: "정산 완료",
            meta: payoutTrouble
              ? "지급은 정산 관리에서"
              : dates.paidAt
                ? `${dates.paidAt} 지급`
                : "지급",
            state: "current",
          },
        ]
      : adjusting
        ? [
            { label: "집계 중", meta: `${ended} 종료`, state: "done" },
            {
              label: "정산 확인",
              meta: reward.adjustmentDeadlineAt
                ? `조정 협의 · ${formatKstMonthDay(reward.adjustmentDeadlineAt)} 기한`
                : "조정 협의",
              state: "current",
            },
            { label: "정산 완료", state: "todo" },
          ]
        : reviewing
          ? [
              { label: "집계 중", meta: `${ended} 종료`, state: "done" },
              {
                label: "정산 확인",
                meta: reward.settlementStatusLabel ?? undefined,
                state: "current",
              },
              { label: "정산 완료", state: "todo" },
            ]
          : [
              {
                label: "집계 중",
                meta: pendingReturns
                  ? `반품 ${pendingReturns}건 남음`
                  : `${ended} 종료`,
                state: "current",
              },
              { label: "정산 확인", state: "todo" },
              { label: "정산 완료", state: "todo" },
            ]

  // ---------------------------------------------------------------- 버튼

  const settlementId = reward.settlementId
  const openSettlement =
    settlementId !== null ? () => onSettlement(settlementId) : undefined
  const openThread = threadId !== null ? () => onThread(threadId) : undefined

  // 확정 수치만 보고서로 — 서버가 정산 완료에서만 reportAvailable을 켠다
  const reportDisabled = !detail.reportAvailable || report.isPending
  const reportTitle = detail.reportAvailable
    ? "보고서를 만들고 있어요"
    : "리워드가 확정되면 받을 수 있어요"

  const settlementButton = (primary: boolean) => (
    <PanelButton
      primary={primary}
      disabled={!openSettlement}
      title="정산이 시작되면 열려요"
      onClick={openSettlement}
    >
      정산 상세 보기
    </PanelButton>
  )

  let fine: string
  if (adjusting) fine = "리워드가 확정되면 성과 보고서를 받을 수 있어요"
  else if (!detail.reportAvailable)
    // 집계가 끝나면 정산 상세는 이미 열려 있고, 보고서는 정산 완료에서만 열린다(시안 09 D2 · R1)
    fine = reviewing
      ? "수치가 확정되기 전이라 성과 보고서는 정산 완료 후 열려요"
      : "수치가 확정되기 전이라 정산 상세 · 성과 보고서는 집계 완료 후 열려요"
  else
    fine =
      "원고료(고정 지급)는 브랜드가 직접 지급해 실지급에 포함되지 않아요 · 성과 보고서 = 확정 수치를 PDF 문서로"

  // ---------------------------------------------------------------- 이력(최신이 위)

  const history: Array<{ label: string; at: string }> = []
  if (settled && dates.paidAt && !payoutTrouble) {
    history.push({ label: "정산 완료 · 리워드 지급", at: dates.paidAt })
  }
  if (reward.adjustment && agreedOn) {
    history.push({
      label: `조정 합의 · ${reward.adjustment.agreedProposalLabel}에 동의`,
      at: agreedOn,
    })
  } else if (settled && dates.confirmedAt) {
    history.push({ label: "정산 확정", at: dates.confirmedAt })
  }
  if (reward.counterProposal) {
    history.push({
      label: `브랜드 제안 ${formatWon(reward.counterProposal.amount)}`,
      at: formatEventMonthDay(reward.counterProposal.at),
    })
  }
  if (reward.myRequest) {
    history.push({
      label: "정산 조정 요청 · 내 요청",
      at: formatEventMonthDay(reward.myRequest.at),
    })
  } else if (reward.adjustmentRequestedAt) {
    history.push({
      label: "정산 조정 요청",
      at: formatEventMonthDay(reward.adjustmentRequestedAt),
    })
  }
  if ((settled || adjusting || reviewing) && dates.collectedAt) {
    history.push({
      label: adjusting ? "모든 주문 완료" : "모든 주문 완료 · 집계 완료",
      at: dates.collectedAt,
    })
  }
  history.push({
    label:
      status === "COLLECTING" && !reviewing
        ? "공구 종료 · 집계 시작"
        : "공구 종료",
    at: ended,
  })

  return (
    <>
      <PanelCard>
        <PanelStatus size="sm" title={title} sub={sub} />
        <PanelAmount
          divider={false}
          // 사업자는 원천징수가 없어 「세전」이 아니라 판매 리워드 줄에 「부가세 포함」을 적는다
          label={
            business ? "내 리워드 · 계약 기준" : "내 리워드 · 세전 · 계약 기준"
          }
          amount={total}
        />
        <div className="mt-2">{rows}</div>
        <PanelSteps steps={steps} />
        <PanelActions>
          {adjusting ? (
            <>
              <PanelButton
                primary
                disabled={!openThread}
                title="이슈를 찾을 수 없어요"
                onClick={openThread}
              >
                이슈 열기
              </PanelButton>
              {settlementButton(false)}
            </>
          ) : (
            settlementButton(settled)
          )}
          <PanelButton
            disabled={reportDisabled}
            title={reportTitle}
            onClick={() =>
              report.mutate({
                groupBuyId: groupBuy.groupBuyId,
                groupBuyNumber: groupBuy.groupBuyNumber,
              })
            }
          >
            <Download className="size-3" aria-hidden />
            {report.isPending ? "보고서 만드는 중…" : "성과 보고서 다운로드"}
          </PanelButton>
          {!adjusting && openThread && (
            <PanelButton onClick={openThread}>이슈 기록 보기</PanelButton>
          )}
          <PanelButton onClick={onContract}>계약서 보기</PanelButton>
        </PanelActions>
        <PanelFine>{fine}</PanelFine>
      </PanelCard>
      <PanelHistory items={history} />
    </>
  )
}
