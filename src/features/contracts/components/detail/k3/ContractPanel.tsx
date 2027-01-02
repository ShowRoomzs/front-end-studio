import {
  DueBadge,
  PanelActions,
  PanelCard,
  PanelFine,
  PanelHistory,
  PanelQuietAction,
  PanelStatus,
  PanelSteps,
  type PanelStepState,
} from "@/common/components/DetailLayout/DetailLayout"
import StatusBadge from "@/common/components/StatusBadge/StatusBadge"
import SuspendedTooltip from "@/common/components/Suspension/SuspendedTooltip"
import { SANCTION_HOLD_STATUS } from "@/common/constants/suspension"
import { parseServerDateTime } from "@/common/utils/formatDate"
import { statusText } from "@/common/utils/statusText"
import { Button } from "@/components/ui/button"
import {
  FIXED_FEE_BASE_TEXT,
  fixedFeeTriggerLabel,
} from "@/features/contracts/constants/labels"
import type {
  ContractStatusTone,
  CreatorContractDetailResponse,
} from "@/features/contracts/types"
import {
  CLOSED_VIEWS,
  establishedAtOf,
  type CreatorViewState,
} from "@/features/contracts/utils/contractView"
import {
  formatKRW,
  formatMonthDay,
  formatMonthDayTime,
  monthDayWeek,
  monthDayWeekTime,
  postDueText,
} from "@/features/contracts/utils/format"
import {
  toHistoryItems,
  withRequestsAndDrafts,
} from "@/features/contracts/utils/history"
import { isPaymentDueOpen } from "@/features/contracts/utils/nextTodo"
import { toneToVariant } from "@/features/contracts/utils/statusBadge"
import { useAccountStatus } from "@/features/home/hooks/useAccountStatus"
import { cn } from "@/lib/utils"
import dayjs from "dayjs"
import type { ReactNode } from "react"

interface ContractPanelProps {
  detail: CreatorContractDetailResponse
  view: CreatorViewState
  myName: string
  /** 이 계약의 공구 — 「공구 상태」 한 줄. 불러오기 전 · 실패면 undefined = 줄 숨김 */
  groupBuy?: {
    statusLabel: string
    statusTone: ContractStatusTone
    openedAt: string | null
  }
  isResending: boolean
  /** 계정 이용 정지(시안 13 S3) — [서명 안내 다시 받기] 비활성 + 툴팁 */
  resendBlocked: boolean
  onRequestResend: () => void
  onOpenThread: () => void
  onDecline: () => void
  onOpenGroupBuy: () => void
  /** 내 운영팀 채널 — 브랜드 해지 요청(S6r)의 의견 창구 */
  onOpenOperatorChannel: () => void
  /** [초안 보내기](S6 · Z-5) — 브랜드 대화방의 보내기 창이 이 계약으로 열린다. 조건이 안 맞으면 undefined = 숨김 */
  onSendDraft?: () => void
}

/** 서명 박스(시안 `.ck-sb`) — 완료는 성공 바탕 · 내 차례는 옅은 인디고 */
function SignBox(props: {
  who: string
  name: string
  state: ReactNode
  tone: "done" | "me" | "idle"
}) {
  const { who, name, state, tone } = props
  return (
    <div
      className={cn(
        "flex flex-col rounded-[6px] border px-3 py-2.5 leading-[1.45]",
        tone === "done" && "border-transparent bg-sz-success-bg",
        tone === "me" && "border-sz-accent-100 bg-sz-accent-50",
        tone === "idle" && "border-sz-n-200"
      )}
    >
      <span className="text-[11px] text-sz-n-500">{who}</span>
      <b className="truncate text-[12px] font-semibold text-sz-n-900">{name}</b>
      <em
        className={cn(
          "text-[11px] not-italic",
          tone === "done" && "font-semibold text-sz-success-text",
          tone === "me" && "font-semibold text-sz-accent-600",
          tone === "idle" && "text-sz-n-900"
        )}
      >
        {state}
      </em>
    </div>
  )
}

/**
 * 정지로 멈춘 서명 기한의 남은 날(시안 13 S3 「정지가 풀리면 남은 7일부터 다시 세요」) — 정지 시각부터 기한까지(달력 기준).
 * 서버의 `signatureRemainingDays`가 없는 옛 응답에서만 쓴다. 셀 수 없으면 null(「남은 기한부터」로 쓴다).
 */
function pausedDaysLeft(
  deadlineAt: string | null,
  suspendedAt: string | undefined
) {
  if (!deadlineAt || !suspendedAt) return null
  const days = parseServerDateTime(deadlineAt)
    .startOf("day")
    .diff(parseServerDateTime(suspendedAt).startOf("day"), "day")
  return days > 0 ? days : null
}

/** 서명 기한까지 남은 날 — 오늘 0 · 내일 1(달력 기준) */
function daysLeft(deadlineAt: string | null) {
  if (!deadlineAt) return null
  return parseServerDateTime(deadlineAt)
    .startOf("day")
    .diff(dayjs().startOf("day"), "day")
}

/**
 * 계약 상세 오른쪽 고정 패널(시안 06 rev.7 `.ck-side`) — 지금 상태 한 문장 · 기한 · 서명 박스 · 진행 4단계 · 버튼 · 이력.
 *
 * 버튼은 서버 `permissions`로만 정한다. 주 버튼은 내 서명 전 [서명 안내 다시 받기](서명 링크 재발송 · 유지) ·
 * 체결 뒤 [공구 관리에서 보기 ↗]. 거절은 버튼 아래 가운데 회색 글자 「이 계약 거절하기」(rev.7 ②).
 * 진행 단계의 「운영자 검토」는 인플루언서에게 항상 완료로만 보인다 — 검토 중 계약은 브랜드 전용(rev.7 ⑧).
 */
export default function ContractPanel(props: ContractPanelProps) {
  const {
    detail,
    view,
    myName,
    groupBuy,
    isResending,
    resendBlocked,
    onRequestResend,
    onOpenThread,
    onDecline,
    onOpenGroupBuy,
    onOpenOperatorChannel,
    onSendDraft,
  } = props
  // 브랜드 해지 요청 · 운영팀 검토 중(S6r · Z-6) — 성립 뒤(공구 생성 대기 · 체결완료)에만 온다. 배지는 그대로다
  const termination =
    view === "concluded" || view === "conclusionPending"
      ? (detail.terminationRequested ?? null)
      : null
  const triggerLabel = fixedFeeTriggerLabel(detail.fixedFee)
  // 원고료 받을 날(S6b · AK-130) — 서버가 준 지급 기한이 남아 있을 때만. 화면에서 따로 세지 않는다
  const paymentDue =
    view === "concluded" &&
    !termination &&
    (detail.fixedFee.amount ?? 0) > 0 &&
    isPaymentDueOpen(detail.fixedFee.paymentDueDate)
      ? (detail.fixedFee.paymentDueDate ?? null)
      : null
  const { signature, stepper, closure, permissions, content, period } = detail
  const isClosed = CLOSED_VIEWS.includes(view)
  const isSigning =
    view === "signingNone" || view === "signingTheirs" || view === "signingMine"
  const days = daysLeft(signature.deadlineAt)
  const isUrgent = days !== null && days <= 1
  const deadline = monthDayWeekTime(signature.deadlineAt)
  const paused = detail.signatureDeadlinePaused
    ? detail.sanctionHold?.kind === "MINE"
      ? " · 정지 중 멈춤 · 해제 후 남은 기한부터"
      : " · 보류 중 멈춤 · 재개 후 남은 기한부터"
    : ""
  const established = establishedAtOf(detail)
  // 정지 보류(서버 `sanctionHold` · 어드민 전용 kind는 오지 않는다) — 내 정지면 남은 날을 세려고 정지 시각을 읽는다
  const hold =
    detail.sanctionHold?.kind === "MINE" ||
    detail.sanctionHold?.kind === "COUNTERPARTY"
      ? detail.sanctionHold
      : null
  const { sanction } = useAccountStatus()

  // ── 상태 문장 ──
  const status: { due?: ReactNode; title: string; sub: string } = (() => {
    const due =
      days !== null && !detail.signatureDeadlinePaused ? (
        <DueBadge tone={isUrgent ? "danger" : "warning"}>
          D-{Math.max(days, 0)}
        </DueBadge>
      ) : undefined
    if (termination) {
      return {
        title: "브랜드가 계약 해지를 요청했어요",
        sub: "운영팀 채널에 의견을 남겨 주세요 · 처리되기 전까지 계약은 그대로예요",
      }
    }
    /*
      시안 13 rev.4 ② — 머리 보조 배지 대신 이 상태 카드가 정지 보류를 말한다(S3 · R1). 상태는 서명 진행중 그대로.
      내 정지 = 경고 「보류」, 상대 브랜드 사정 = 회색 「보류」(정지 사실 · 사유는 말하지 않는다)
    */
    if (hold && (isSigning || view === "conclusionPending")) {
      const mine = hold.kind === "MINE"
      const copy = isSigning
        ? mine
          ? {
              title: SANCTION_HOLD_STATUS.contractMine.title,
              sub: SANCTION_HOLD_STATUS.contractMine.sub(
                // 0이면 「남은 0일부터」 대신 「남은 기한부터」로 쓴다
                detail.signatureRemainingDays ||
                  pausedDaysLeft(signature.deadlineAt, sanction?.suspendedAt)
              ),
            }
          : SANCTION_HOLD_STATUS.contractCounterparty
        : mine
          ? SANCTION_HOLD_STATUS.creationMine
          : SANCTION_HOLD_STATUS.creationCounterparty
      return {
        due: (
          <DueBadge tone={mine ? "warning" : "muted"}>
            {SANCTION_HOLD_STATUS.dueLabel}
          </DueBadge>
        ),
        title: copy.title,
        sub: copy.sub,
      }
    }
    if (paymentDue) {
      const { trigger, paymentBaseDate, paymentBusinessDays } = detail.fixedFee
      return {
        due: (
          <DueBadge tone="info">
            D-{dayjs(paymentDue).diff(dayjs().startOf("day"), "day")}
          </DueBadge>
        ),
        title: `브랜드가 ${monthDayWeek(paymentDue)}까지 원고료(고정 지급)를 지급해요`,
        sub: [
          formatKRW(detail.fixedFee.amount),
          trigger && paymentBaseDate && paymentBusinessDays
            ? `${FIXED_FEE_BASE_TEXT[trigger]} ${dayjs(paymentBaseDate).format("MM.DD")}부터 ${paymentBusinessDays}영업일이에요`
            : null,
        ]
          .filter(Boolean)
          .join(" · "),
      }
    }
    switch (view) {
      case "signingNone":
      case "signingTheirs":
        if (isUrgent) {
          return {
            due,
            title:
              days !== null && days <= 0 ? "오늘 만료돼요" : "내일 만료돼요",
            sub: `${deadline}까지 서명하지 않으면 계약이 만료되고 공구가 생성되지 않아요${paused}`,
          }
        }
        return view === "signingNone"
          ? {
              due,
              title: "양측 서명을 기다려요",
              sub: `내 서명 기한 ${deadline}${paused}`,
            }
          : {
              due,
              title: "내 서명만 남았어요",
              sub: `브랜드 서명 완료 · ${deadline}까지 · 넘기면 만료${paused}`,
            }
      case "signingMine":
        return {
          title: "브랜드 서명을 기다려요",
          sub: `내 서명 완료 ${formatMonthDay(signature.creatorSignedAt)} · 브랜드 기한 ${deadline}${paused}`,
        }
      case "conclusionPending":
        return {
          title: "계약이 성립했어요",
          sub: "운영팀이 공구를 만드는 중 · 보통 영업일 1일",
        }
      case "concluded":
        return {
          title: "계약이 성립됐어요",
          sub: [
            period.startAt
              ? `공구 ${formatMonthDay(period.startAt)} 오픈`
              : null,
            `${postDueText(content.dueDate, period)} 게시해 주세요`,
          ]
            .filter(Boolean)
            .join(" · "),
        }
      case "declined":
        return {
          title: "거절된 계약",
          sub: "되돌릴 수 없어요 · 연결은 유지돼요",
        }
      case "expired":
        return {
          title: "만료된 계약",
          sub: "되돌릴 수 없어요 · 연결은 유지돼요",
        }
      case "canceled":
        return {
          title: "취소된 계약",
          sub: "되돌릴 수 없어요 · 연결은 유지돼요",
        }
      case "terminated":
        return {
          title: "해지된 계약",
          sub: "되돌릴 수 없어요 · 연결은 유지돼요",
        }
    }
  })()

  // ── 진행 4단계 ──
  const md = (value: string | null) =>
    value ? formatMonthDay(value) : undefined
  const steps: { label: string; meta?: string; state: PanelStepState }[] = [
    {
      label: "운영팀 검토",
      meta: isClosed ? undefined : md(stepper.reviewApprovedAt),
      state: "done",
    },
    {
      label: "서명 요청",
      meta: isClosed ? undefined : md(stepper.signatureRequestedAt),
      state: "done",
    },
  ]
  if (isSigning) {
    steps.push(
      {
        label: "양측 서명",
        meta: `${stepper.signedCount} / 2`,
        state: "current",
      },
      { label: "공구 생성", meta: "성립 후", state: "todo" }
    )
  } else if (view === "conclusionPending") {
    steps.push(
      { label: "양측 서명", meta: md(established), state: "done" },
      { label: "공구 생성", meta: "확인 중", state: "current" }
    )
  } else if (view === "concluded") {
    steps.push(
      { label: "양측 서명", meta: md(established), state: "done" },
      { label: "공구 생성", meta: md(stepper.concludedAt), state: "done" }
    )
  } else if (view === "terminated") {
    steps.push(
      { label: "양측 서명", meta: md(established), state: "done" },
      { label: "계약 해지", meta: md(closure.closedAt), state: "stopped" }
    )
  } else {
    steps.push(
      {
        label:
          view === "declined"
            ? "내가 거절"
            : view === "expired"
              ? "기한 지남"
              : closure.actorType === "SELLER"
                ? "브랜드 철회"
                : "운영팀 취소",
        meta: md(closure.closedAt),
        state: "stopped",
      },
      { label: "공구 생성", meta: "진행 안 됨", state: "skipped" }
    )
  }

  // 해지 요청 검토 중(rev.27) — 원래 단계는 그대로 두고 「공구 생성」 다음에 요청한 날과 함께 한 줄
  if (termination) {
    steps.push({
      label: "해지 요청 검토 중",
      meta: md(termination.requestedAt),
      state: "current",
    })
  }

  const fine: ReactNode = (() => {
    if (termination) {
      return "해지되면 공구는 열리지 않고 계약이 종료돼요 · 반려되면 계약이 그대로 이어져요"
    }
    if (paymentDue) {
      return "SHOWROOMZ는 지급 여부를 알 수 없어요 · 기한까지 받지 못하면 브랜드 스레드에서 확인해 주세요"
    }
    switch (view) {
      case "signingNone":
      case "signingTheirs":
        return "서명은 메일 · 문자로 받은 전자서명 링크에서 해요 · 현황은 운영팀이 확인한 시점 기준이라 방금 서명했다면 아직 반영 전일 수 있어요"
      case "signingMine":
        return "서명한 뒤에는 거절하거나 되돌릴 수 없어요 · 브랜드가 기한까지 서명하지 않으면 만료돼요"
      case "conclusionPending":
        return "여기서 할 일은 없어요 · 공구가 생성되면 알림을 받고, 그때부터 공구 게시물을 작성할 수 있어요"
      case "concluded":
        return (detail.fixedFee.amount ?? 0) > 0
          ? `원고료(고정 지급)는 ${[
              triggerLabel ?? "계약서 기재 시점에",
              detail.fixedFee.paymentBusinessDays
                ? `${detail.fixedFee.paymentBusinessDays}영업일 내에`
                : null,
            ]
              .filter(Boolean)
              .join(
                " "
              )} 브랜드가 직접 지급해요 · SHOWROOMZ는 지급 여부를 알 수 없어요`
          : null
      case "declined":
        return "새 계약은 브랜드가 보내요"
      case "expired":
        return "만료된 계약은 다시 살릴 수 없어요 · 계약이 여전히 필요하면 브랜드가 새 계약을 보내야 해요"
      case "canceled":
        return "새 계약을 기다리거나 스레드에서 일정을 협의해 주세요"
      case "terminated":
        return "공구 판매 중에 종료되는 경우는 해지가 아니라 공구 관리의 「중단」이에요"
    }
  })()

  const showBoxes = isSigning || view === "conclusionPending"
  // 만료 · 종결 계약에는 재발송이 없다(시안 06 rev.7) — 서버도 SIGNING · 내 서명 전에만 허용
  const showResend =
    isSigning &&
    (permissions.canRequestResend || !!permissions.suspensionBlockedMessage)

  return (
    <>
      <PanelCard>
        <PanelStatus due={status.due} title={status.title} sub={status.sub} />

        {showBoxes && (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <SignBox
              who="브랜드"
              name={detail.brand.name}
              tone={signature.brandSignedAt ? "done" : "idle"}
              state={
                signature.brandSignedAt
                  ? `✓ 서명 완료 · ${formatMonthDay(signature.brandSignedAt)}`
                  : "서명 대기"
              }
            />
            <SignBox
              who="나"
              name={myName}
              tone={signature.creatorSignedAt ? "done" : "me"}
              state={
                signature.creatorSignedAt
                  ? `✓ 서명 완료 · ${formatMonthDay(signature.creatorSignedAt)}`
                  : detail.signatureDeadlinePaused
                    ? SANCTION_HOLD_STATUS.mySignPaused
                    : `서명 대기 · ${days !== null && days === 1 ? "내일" : formatMonthDay(signature.deadlineAt)}까지`
              }
            />
          </div>
        )}

        <PanelSteps steps={steps} />

        {/* 공구 상태(rev.29 ④) — 공구 관리와 같은 배지 한 줄 */}
        {view === "concluded" && groupBuy && (
          <div className="mt-3 flex items-center justify-between border-t border-sz-n-100 pt-3 text-[12px] text-sz-n-700">
            <span>공구 상태</span>
            <StatusBadge variant={toneToVariant(groupBuy.statusTone)}>
              {statusText(groupBuy.statusLabel)}
            </StatusBadge>
          </div>
        )}

        <PanelActions>
          {showResend && (
            <SuspendedTooltip active={resendBlocked} className="flex w-full">
              <Button
                type="button"
                className="h-[34px] w-full"
                isLoading={isResending}
                disabled={resendBlocked}
                onClick={onRequestResend}
              >
                서명 안내 다시 받기
              </Button>
            </SuspendedTooltip>
          )}
          {/* S6r — 주 버튼은 [운영팀 채널 열기], 나머지는 보조로 내려간다 */}
          {termination && (
            <Button
              type="button"
              className="h-[34px] w-full"
              onClick={onOpenOperatorChannel}
            >
              운영팀 채널 열기
            </Button>
          )}
          {view === "concluded" && (
            <Button
              type="button"
              variant={termination ? "outline" : "default"}
              className="h-[34px] w-full"
              disabled={!permissions.canOpenGroupBuy}
              title={
                permissions.canOpenGroupBuy
                  ? undefined
                  : "아직 공구가 생성되지 않았어요"
              }
              onClick={onOpenGroupBuy}
            >
              공구 관리에서 보기 ↗
            </Button>
          )}
          {/* S6 — 사전 검수 「있음」인 체결 계약 · 공구가 종료될 때까지(12.31). 해지 검토 중(S6r)과
              원고료 받을 날을 안내하는 동안(S6b)에는 없다 — 그때는 브랜드 스레드 머리의 [초안 보내기]로 보낸다 */}
          {onSendDraft && !termination && !paymentDue && (
            <Button
              type="button"
              variant="outline"
              className="h-[34px] w-full"
              onClick={onSendDraft}
            >
              초안 보내기
            </Button>
          )}
          {permissions.canOpenThread && (
            <Button
              type="button"
              variant="outline"
              className="h-[34px] w-full"
              onClick={onOpenThread}
            >
              브랜드 스레드 열기
            </Button>
          )}
          {view === "conclusionPending" && (
            // 시안 `.ck-dis` — 누를 것이 없어 버튼이 아니라 글자다
            <span className="mt-0.5 text-center text-[11px] text-sz-n-400">
              계약서 PDF · 성립 처리 시 발급
            </span>
          )}
          {permissions.canDecline && (
            <PanelQuietAction onClick={onDecline}>
              이 계약 거절하기
            </PanelQuietAction>
          )}
        </PanelActions>
        {fine && <PanelFine>{fine}</PanelFine>}
      </PanelCard>

      <PanelHistory
        items={toHistoryItems(
          withRequestsAndDrafts({
            ...detail,
            groupBuyOpenedAt: groupBuy?.openedAt,
          }),
          detail.signature,
          { status: detail.status, closure: detail.closure }
        ).map(item => ({
          label: item.label,
          at: item.processedAt ? formatMonthDayTime(item.processedAt) : "—",
        }))}
      />
    </>
  )
}
