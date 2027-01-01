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
import SuspendedTooltip from "@/common/components/Suspension/SuspendedTooltip"
import { SANCTION_HOLD_STATUS } from "@/common/constants/suspension"
import { Button } from "@/components/ui/button"
import type { CreatorContractTerminationRequested } from "@/features/contracts/types"
import { devPostFixReview } from "@/features/groupBuy/utils/devFill"
import { toPanelHistory } from "@/features/groupBuy/utils/history"
import {
  type Detail,
  type EndedSettlement,
  type SellingSituation,
  calendarDaysUntil,
  localMdw,
  localMonthDay,
  md,
  mdDate,
  mdwt,
  num,
} from "@/features/groupBuy/utils/view"
import type { ReactNode } from "react"

export interface StudioPanelActions {
  onWritePost: () => void
  onOpenThread: () => void
  /** 내 운영팀 채널 — 노출 중지(B5a) · 직권 중단 소명(B13)의 문의 창구(기-21) */
  onOpenOperatorChannel: () => void
  onAcceptExtension: () => void
  onRejectExtension: () => void
  onSuspension: () => void
  onGoSettlement: () => void
}

type Step = { label: string; meta?: string; state: PanelStepState }

/** 시안 `.ck-steps` — 준비중 → 준비완료 → 진행중 → 종료 → 정산완료(중단 예정 · 중단은 그 자리를 바꾼다) */
function lifecycleSteps(detail: Detail): Array<Step> {
  const { groupBuy, timeline } = detail
  const status = groupBuy.status
  const preparing = { label: "준비 중", meta: mdDate(groupBuy.createdAt) }
  const ready = {
    label: "준비 완료",
    meta: groupBuy.readyAt ? mdDate(groupBuy.readyAt) : "승인 후",
  }
  const selling = {
    label: "판매 중",
    meta: mdDate(groupBuy.openedAt ?? timeline.startAt),
  }
  const ended = {
    label: "종료",
    meta: mdDate(groupBuy.endedAt ?? timeline.endAt),
  }
  const settled = {
    label: "정산 완료",
    meta: groupBuy.settledAt ? mdDate(groupBuy.settledAt) : "확정 후",
  }

  switch (status) {
    case "PREPARING":
      return [
        { ...preparing, state: "current" },
        { ...ready, state: "todo" },
        { ...selling, meta: mdDate(timeline.startAt), state: "todo" },
        { ...ended, state: "todo" },
        { ...settled, state: "todo" },
      ]
    case "READY":
      return [
        { ...preparing, state: "done" },
        { ...ready, state: "current" },
        { ...selling, meta: mdDate(timeline.startAt), state: "todo" },
        { ...ended, state: "todo" },
        { ...settled, state: "todo" },
      ]
    case "IN_PROGRESS":
      return [
        { ...preparing, state: "done" },
        { ...ready, state: "done" },
        {
          ...selling,
          meta: `${timeline.elapsedDays} / ${timeline.totalDays}일`,
          state: "current",
        },
        { ...ended, state: "todo" },
        { ...settled, state: "todo" },
      ]
    case "SUSPENSION_SCHEDULED":
      // 시안 B13 — 종료 자리에 「중단 예정」, 정산완료는 날짜 없이
      return [
        { ...preparing, state: "done" },
        { ...ready, state: "done" },
        { ...selling, state: "done" },
        {
          label: "중단 예정",
          meta: md(detail.adminSuspension?.executeScheduledAt),
          state: "current",
        },
        { label: "정산 완료", state: "todo" },
      ]
    case "ENDED":
      return [
        { ...preparing, state: "done" },
        { ...ready, state: "done" },
        { ...selling, state: "done" },
        { ...ended, state: "current" },
        { ...settled, state: "todo" },
      ]
    case "SETTLED":
      return [
        { ...preparing, state: "done" },
        { ...ready, state: "done" },
        { ...selling, state: "done" },
        { ...ended, state: "done" },
        { ...settled, state: "current" },
      ]
    case "SUSPENDED":
      // 시안 B9 — 종료 자리에 「중단」(멈춤) · 정산완료는 건너뜀. 시작 전에 중단됐으면 진행중도 건너뜀
      return [
        { ...preparing, state: "done" },
        { ...ready, state: groupBuy.readyAt ? "done" : "skipped" },
        groupBuy.openedAt
          ? { ...selling, state: "done" }
          : { ...selling, meta: undefined, state: "skipped" },
        { label: "중단", meta: mdDate(groupBuy.endedAt), state: "stopped" },
        { label: "정산 완료", state: "skipped" },
      ]
    case "TERMINATED":
    default:
      return [
        { ...preparing, state: "done" },
        {
          label: "계약 해지",
          meta: mdDate(groupBuy.endedAt),
          state: "stopped",
        },
      ]
  }
}

/**
 * 검토 중인 요청 한 줄(rev.22) — 원래 단계는 그대로 두고 지금 단계 바로 다음에 「해지 요청 검토 중 · 요청한 날」.
 * 중단 · 조기 마감은 공구의 `activeRequest`, 해지는 원 계약의 요청이다.
 */
function withRequestStep(
  steps: Array<Step>,
  request: { label: string; requestedAt: string } | null
): Array<Step> {
  if (!request) return steps
  const current = steps.findIndex(step => step.state === "current")
  const at = current < 0 ? steps.length : current + 1
  return [
    // 준비 완료는 이미 끝난 단계라 초록으로 내린다(B4r) · 준비 중 · 판매 중은 계속되고 있다(B10)
    ...steps
      .slice(0, at)
      .map(step =>
        step.label === "준비 완료" ? { ...step, state: "done" as const } : step
      ),
    {
      label: `${request.label} 요청 검토 중`,
      meta: mdDate(request.requestedAt),
      state: "current",
    },
    ...steps.slice(at),
  ]
}

/** D-N 배지 — 마지막 날(D-0 · D-1)은 위험색 */
function dDay(days: number | null) {
  if (days === null) {
    return undefined
  }
  return <DueBadge tone={days <= 1 ? "danger" : "warning"}>D-{days}</DueBadge>
}

/**
 * 오른쪽 고정 패널(K3) — 상태 문장(D-N) → 진행 단계 → 버튼 → 작은 안내 · 별도 카드로 이력.
 * 행동 버튼은 이 패널에만 있고, 노출 여부는 서버 permissions로만 고른다.
 * 계정 이용 정지(시안 13 S4a)는 `acceptBlocked`로 [연장 수락]만 막는다 — 거절 · 중단 요청은 그대로.
 */
export function StudioPanel(props: {
  detail: Detail
  situation: SellingSituation | null
  actions: StudioPanelActions
  /** [연장 수락]이 계정 이용 정지로 막힘 */
  acceptBlocked: boolean
  /** 종료 공구에 생긴 정산(B11) — 없으면 B7 */
  settlement: EndedSettlement | null
  /** 원 계약의 브랜드 해지 요청(B4r · 공구 응답에 없어 계약 상세에서 읽는다) — 없으면 null */
  termination?: CreatorContractTerminationRequested | null
}) {
  const { detail, situation, actions, acceptBlocked, settlement } = props
  const { groupBuy, timeline, post, permissions, orderClosure } = detail

  let due: ReactNode = undefined
  let title: ReactNode = ""
  let sub: ReactNode = undefined
  const buttons: Array<ReactNode> = []
  let quiet: ReactNode = null
  let fine: ReactNode = null

  const threadButton = permissions.canOpenPairThread ? (
    <Button
      key="thread"
      variant="outline"
      className="w-full"
      onClick={actions.onOpenThread}
    >
      브랜드 스레드 열기
    </Button>
  ) : null
  const operatorButton = (primary: boolean, label = "운영팀 채널 열기") => (
    <Button
      key="operator"
      variant={primary ? "default" : "outline"}
      className="w-full"
      onClick={actions.onOpenOperatorChannel}
    >
      {label}
    </Button>
  )
  const editButton = (primary: boolean) =>
    permissions.canEditPost ? (
      <Button
        key="edit"
        variant={primary ? "default" : "outline"}
        className="w-full"
        onClick={actions.onWritePost}
      >
        게시물 수정
      </Button>
    ) : null
  // 「공구 중단 요청」 — 버튼 아래 회색 글자(rev.6 ⑤ · 계약의 「이 계약 거절하기」와 같은 규칙)
  const suspendAction = permissions.canRequestSuspension ? (
    <PanelQuietAction onClick={actions.onSuspension}>
      공구 중단 요청
    </PanelQuietAction>
  ) : null
  const startPassed = timeline.startOverdue || timeline.daysUntilStart === null
  // B4r — 브랜드 해지 요청 · 운영팀 검토 중(준비중 · 준비완료 같은 패널 · Z-6). 배지는 그대로다
  const terminationReview =
    !!props.termination &&
    (groupBuy.status === "PREPARING" || groupBuy.status === "READY")

  const activeRequest =
    groupBuy.status === "IN_PROGRESS" ||
    groupBuy.status === "SUSPENSION_SCHEDULED"
      ? detail.activeRequest
      : null
  const requestStep =
    terminationReview && props.termination
      ? { label: "해지", requestedAt: props.termination.requestedAt }
      : activeRequest
        ? {
            label: activeRequest.type === "EARLY_CLOSE" ? "조기 마감" : "중단",
            requestedAt: activeRequest.requestedAt,
          }
        : null

  switch (terminationReview ? "TERMINATION_REVIEW" : groupBuy.status) {
    case "TERMINATION_REVIEW": {
      due = startPassed ? undefined : dDay(timeline.daysUntilStart)
      title = `${mdwt(timeline.startAt)}에 열릴 예정이에요`
      sub = "브랜드가 계약 해지를 요청해 운영팀이 검토 중이에요"
      buttons.push(operatorButton(true), threadButton)
      fine =
        "해지되면 공구는 열리지 않고 게시물도 공개되지 않아요 · 반려되면 원래 일정대로 열려요"
      break
    }
    case "PREPARING": {
      if (post.status === "PENDING_APPROVAL") {
        // B2 — 내 할 일은 끝났다 · 경고색 없음
        title = "운영팀이 게시물을 검토 중이에요"
        sub = `내가 할 일은 더 없어요 · 결과는 알림으로 와요${post.expectedReviewDate ? ` · ${localMonthDay(post.expectedReviewDate)} 예정` : ""}`
        fine = "검토 중에는 게시물을 수정 · 취소 · 재제출할 수 없어요"
      } else if (post.status === "REJECTED") {
        // B3
        due = startPassed ? undefined : dDay(timeline.daysUntilStart)
        title = "게시물을 고쳐 다시 등록해야 해요"
        sub = startPassed
          ? "시작 시각이 지났어요 · 재승인되면 바로 열리고 종료일은 그대로예요"
          : "시작일까지 반려 상태면 공구가 열리지 않아요"
        fine =
          "반려는 게시물에 대한 조치예요 · 계약은 그대로예요 · 시작 전 승인이 어렵다면 브랜드와 일정을 협의해 주세요"
      } else {
        // B1 — 게시물을 써야 열린다
        const deadline = detail.readiness?.registrationDeadline
        due = startPassed ? undefined : dDay(timeline.daysUntilStart)
        title = "공구 게시물을 써야 열려요"
        sub = startPassed
          ? "시작 시각이 지났어요 · 승인되면 바로 열리고 종료일은 그대로예요"
          : deadline && detail.readiness?.registrationOverdue
            ? `등록 마감일(${localMonthDay(deadline)})이 지났어요 · 지금 등록해도 ${mdwt(timeline.startAt)} 오픈에 늦을 수 있어요`
            : deadline
              ? `${localMdw(deadline)}까지 등록해야 ${mdwt(timeline.startAt)} 오픈에 맞춰 승인돼요`
              : `등록 후 운영팀 승인을 거쳐 ${mdwt(timeline.startAt)}에 열려요`
      }
      if (permissions.canWritePost) {
        buttons.push(
          <Button key="write" className="w-full" onClick={actions.onWritePost}>
            {post.status === "REJECTED"
              ? "게시물 수정 후 재등록"
              : post.status === "WRITING"
                ? "이어서 작성"
                : "공구 게시물 작성"}
          </Button>
        )
      }
      buttons.push(threadButton)
      break
    }
    case "READY": {
      if (post.status === "EXPOSURE_SUSPENDED") {
        // 준비완료에서도 운영자가 노출 중지할 수 있다 — 그대로 시작되면 소비자에게 보이지 않는다
        title = "게시물이 노출 중지됐어요"
        sub =
          "지적된 내용을 고치면 운영팀이 확인 후 해제해요 · 그대로 시작되면 소비자에게 보이지 않아요"
        buttons.push(editButton(true), operatorButton(false))
        fine = `${mdwt(timeline.startAt)}에 그대로 시작돼요 · 시작 전에 고칠수록 좋아요`
        break
      }
      // B4 — 시작 버튼 없음 · 게시물 수정은 오픈 후(기-08)
      due = startPassed ? undefined : dDay(timeline.daysUntilStart)
      title = `${mdwt(timeline.startAt)}에 자동으로 열려요`
      sub = "시작 버튼은 없어요 · 게시물은 그때 소비자에게 공개돼요"
      buttons.push(
        permissions.canEditPost ? (
          editButton(true)
        ) : (
          <Button key="edit" className="w-full" disabled>
            게시물 수정 · 오픈 후 가능
          </Button>
        ),
        threadButton
      )
      fine =
        "시작 시각은 계약 확정값이라 바꿀 수 없어요 · 기간 연장은 시작 후 브랜드가 요청해요"
      break
    }
    case "IN_PROGRESS":
    case "SUSPENSION_SCHEDULED": {
      const endDue = dDay(timeline.daysUntilEnd)
      if (situation === "suspendedPost") {
        // B5a
        const fixReview = devPostFixReview()
        title = "게시물이 노출 중지됐어요"
        sub = fixReview
          ? `고친 내용을 운영팀이 확인하고 있어요 · ${mdDate(fixReview.dueAt)}까지 알려 드려요`
          : "지적된 내용을 고치면 운영팀이 확인 후 해제해요 · 그동안 새 주문이 들어오지 않아요"
        buttons.push(editButton(true), operatorButton(false))
        quiet = suspendAction
        fine =
          "공구 기간은 그대로 흘러가요 · 빨리 고칠수록 판매할 날이 남아요 · 이미 들어온 주문은 브랜드가 계속 처리해요"
      } else if (situation === "notice" && detail.adminSuspension) {
        // B13 — 소명 창구는 운영팀 채널 하나(기-21)
        const { appealDeadlineAt, executeScheduledAt } = detail.adminSuspension
        const days = appealDeadlineAt ? calendarDaysUntil(appealDeadlineAt) : -1
        due = days >= 0 ? dDay(days) : undefined
        title = `${md(executeScheduledAt)}에 중단될 예정이에요`
        sub =
          days >= 0
            ? `${mdwt(appealDeadlineAt)}까지 의견을 낼 수 있어요 · 받아들여지면 철회돼요`
            : appealDeadlineAt
              ? "의견 제출 기한이 지났어요 · 받아들여지면 철회돼요"
              : "의견이 받아들여지면 철회돼요"
        buttons.push(operatorButton(true, "운영팀 채널에서 의견"), threadButton)
        quiet = suspendAction
      } else if (situation === "brandRequest" || situation === "myRequest") {
        // B10
        const request = detail.activeRequest
        const label = request?.type === "EARLY_CLOSE" ? "조기 마감" : "중단"
        due = endDue
        title = "판매는 계속되고 있어요"
        sub =
          situation === "myRequest"
            ? `내 ${label} 요청을 운영팀이 검토 중이에요`
            : `브랜드가 ${label}을 요청해 운영팀이 검토 중이에요`
        buttons.push(editButton(true), threadButton)
        fine =
          situation === "myRequest"
            ? "요청은 취소할 수 없어요 · 결과는 알림으로 와요 · 그동안 공구는 계속 팔려요"
            : "수락 · 거절 권한은 없어요(연장과 달라요) · 의견은 스레드로 남겨요 · 검토 중에는 추가로 중단 요청할 수 없어요"
      } else if (situation === "extensionPending" && detail.extension) {
        // B6 — 응답 기한 = 현재 종료 시각 · 무응답 = 변경 없이 종결
        const extension = detail.extension
        due = endDue
        title = "연장 요청에 답해 주세요"
        sub = `${mdwt(extension.respondDeadlineAt ?? timeline.endAt)}까지 · 답하지 않으면 변경 없이 종료`
        if (permissions.canRespondExtension) {
          buttons.push(
            // 툴팁은 1220 공통 「막힌 버튼」 문구 하나(서버 `acceptExtensionBlockedMessage`는 홈 할 일 카드용)
            <SuspendedTooltip
              key="accept"
              active={acceptBlocked}
              // 아래에 두면 [연장 거절]을 가린다(시안 13 S4a)
              placement="left"
              className="flex w-full"
            >
              <Button
                className="w-full"
                disabled={acceptBlocked}
                onClick={actions.onAcceptExtension}
              >
                연장 수락
              </Button>
            </SuspendedTooltip>,
            <Button
              key="reject"
              variant="outline"
              className="w-full"
              onClick={actions.onRejectExtension}
            >
              연장 거절
            </Button>
          )
        }
        buttons.push(threadButton)
        quiet = suspendAction
        fine =
          "요청은 공구 상태를 바꾸지 않아요 · 조건을 바꾸고 싶으면 답하기 전에 스레드에서 이야기해 주세요"
      } else {
        // B5
        due = endDue
        title = "판매 중이에요"
        sub = `${mdwt(timeline.endAt)} 종료`
        buttons.push(editButton(true), threadButton)
        quiet = suspendAction
        if (suspendAction) {
          fine =
            "공구 중단은 운영팀 검토 뒤 처리돼요 · 요청해도 바로 멈추지 않아요"
        }
      }
      break
    }
    case "ENDED": {
      if (settlement) {
        // B11
        title = "정산으로 넘어갔어요"
        sub =
          settlement.status === "REVIEWING" && settlement.reviewDueAt
            ? `금액이 맞지 않으면 ${md(settlement.reviewDueAt)}까지 정산 관리에서 조정 요청`
            : `${settlement.statusLabel} · 금액 확인 · 지급은 정산 관리에서 해요`
        buttons.push(
          <Button
            key="settlement"
            className="w-full"
            onClick={actions.onGoSettlement}
          >
            정산 보기
          </Button>,
          threadButton
        )
        break
      }
      // B7 — 할 일 없음
      const unclosed = orderClosure?.unclosed
      title = "주문이 정리되면 정산으로 넘어가요"
      sub =
        unclosed && unclosed.total > 0
          ? `배송중 ${num(unclosed.awaitingShipment)}건 · 반품 처리 중 ${num(unclosed.inReturnOrExchange)}건 · 처리는 브랜드가 해요`
          : "정산이 생성되면 알림으로 알려 드려요"
      buttons.push(threadButton)
      fine =
        "할 일은 없어요 · 공구를 다시 열 수 없고, 이어가려면 브랜드가 새 계약을 보내야 해요"
      break
    }
    case "SETTLED": {
      // B8 — 공제 내역 · 실입금액은 정산 관리 소관
      const settledAt = detail.settlement?.settledAt ?? groupBuy.settledAt
      title = "정산이 완료됐어요"
      sub = `${mdDate(settledAt)} 지급 완료 · 실입금액은 정산 관리에서`
      buttons.push(
        <Button
          key="settlement"
          className="w-full"
          onClick={actions.onGoSettlement}
        >
          정산 명세 보기
        </Button>,
        threadButton
      )
      break
    }
    case "SUSPENDED": {
      // B9
      const closure = detail.closure
      const isAdmin =
        closure?.source === "ADMIN_NOTICE" ||
        closure?.source === "ADMIN_EMERGENCY"
      title = "공구가 중단됐어요"
      sub = isAdmin
        ? "운영팀이 중단했어요 · 되돌릴 수 없어요"
        : `${closure?.requester?.mine ? "내" : "브랜드"} 요청을 운영팀이 승인해 종료됐어요 · 되돌릴 수 없어요`
      buttons.push(threadButton)
      fine = "같은 상품으로 다시 하려면 브랜드가 새 계약을 보내야 해요"
      break
    }
    case "TERMINATED":
    default: {
      title = "계약 해지로 공구가 종료됐어요"
      sub = "해지 내용은 계약 관리에서 확인해요"
      buttons.push(threadButton)
      break
    }
  }

  /*
    시안 13 rev.4 ② · R2 — 오픈 전 공구의 정지 보류는 머리 배지 · 안내 띠 없이 이 상태 카드가 말한다.
    서버 `sanctionHold`는 준비중 · 준비완료에만 온다. 상태 · 버튼은 그대로 두고 문장만 바꾼다.
    상대 브랜드 사정 = 회색 「보류」(정지 사실 · 사유는 말하지 않는다) · 내 정지 = 경고 「보류」(S4 칩 말풍선과 같은 말)
  */
  const hold = detail.sanctionHold
  if (
    !terminationReview &&
    (groupBuy.status === "PREPARING" || groupBuy.status === "READY") &&
    (hold?.kind === "MINE" || hold?.kind === "COUNTERPARTY")
  ) {
    const mine = hold.kind === "MINE"
    const copy = mine
      ? SANCTION_HOLD_STATUS.groupBuyMine
      : SANCTION_HOLD_STATUS.groupBuyCounterparty
    due = (
      <DueBadge tone={mine ? "warning" : "muted"}>
        {SANCTION_HOLD_STATUS.dueLabel}
      </DueBadge>
    )
    title = copy.title
    sub = copy.sub
  }

  const visibleButtons = buttons.filter(Boolean)

  return (
    <>
      <PanelCard>
        <PanelStatus due={due} title={title} sub={sub} />
        <PanelSteps
          steps={withRequestStep(lifecycleSteps(detail), requestStep)}
        />
        {visibleButtons.length > 0 && (
          <PanelActions>
            {visibleButtons}
            {quiet}
          </PanelActions>
        )}
        {visibleButtons.length === 0 && quiet && (
          <PanelActions>{quiet}</PanelActions>
        )}
        {fine && <PanelFine>{fine}</PanelFine>}
      </PanelCard>
      <PanelHistory
        items={toPanelHistory(
          detail,
          terminationReview ? props.termination : null
        )}
      />
    </>
  )
}
