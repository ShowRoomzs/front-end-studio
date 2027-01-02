import {
  COUNTERPART_LABEL,
  otherParty,
  proposalNoun,
} from "@/features/connections/components/IssueThread/issueView"
import CloseConsentCard from "@/features/connections/components/IssueThread/CloseConsentCard"
import SanctionCard from "@/features/connections/components/IssueThread/SanctionCard"
import {
  PARTY_LABEL,
  VIEWER_PARTY,
} from "@/features/connections/constants/params"
import type { AdjustmentView } from "@/features/connections/services/adjustmentService"
import type {
  MessageItem,
  SettlementParty,
} from "@/features/connections/services/threadService"
import {
  formatMessageTime,
  formatWon,
} from "@/features/connections/utils/format"
import { parseServerDateTime } from "@/common/utils/formatDate"
import type { ReactNode } from "react"

/** 오른쪽 패널의 응답 버튼 — 어느 제안에 답하는지 함께 올린다. WITHDRAW = 내 요청 철회(기-14) */
export type AdjustmentResponse = "ACCEPT" | "COUNTER" | "WITHDRAW"

/** 대화 가운데 회색 한 줄(시안 `.th-sys`) — 날짜 구분 · 고지와 같은 글자 */
export function SysLine(props: { children: ReactNode }) {
  return (
    <div className="self-center text-center text-[11px] leading-[1.6] text-sz-n-500">
      {props.children}
    </div>
  )
}

/** 받침이 있으면 「이」, 없으면 「가」 — 「퓨어랩이」 · 「○○ 브랜드가」 */
function subject(name: string) {
  const code = name.charCodeAt(name.length - 1)
  const hasFinal = code >= 0xac00 && code <= 0xd7a3 && (code - 0xac00) % 28 > 0
  return `${name}${hasFinal ? "이" : "가"}`
}

/** 「내가」 · 「퓨어랩이」 — 이름이 없으면 「브랜드가」 */
function actor(type: SettlementParty | undefined, name: string | undefined) {
  if (type === VIEWER_PARTY) return "내가"
  return subject(name || (type ? PARTY_LABEL[type] : COUNTERPART_LABEL))
}

/**
 * 시스템 메시지 — 절차의 기록(시안 05 rev.4 ② · 04 계약 카드 · 13 정지 카드).
 *
 * 정산 조정은 큰 카드 · 요청 카드를 걷어내고 한 줄로 남긴다(요청 · 제안 · 동의 · D-1 · 종결). 금액 · 사유 · 버튼은
 * 오른쪽 패널이 맡는다. 계정 이용 정지 · 해제 카드(운영팀 채널)는 그대로 카드다.
 */
export default function SystemCard(props: {
  message: MessageItem
  view: AdjustmentView | null
}) {
  const { message, view } = props
  const card = message.card

  if (!card) {
    return message.content ? <SysLine>{message.content}</SysLine> : null
  }

  const adjustment = card.detail?.adjustment ?? {}
  const time = formatMessageTime(message.createdAt)
  const original =
    adjustment.originalRewardAmount ?? view?.originalRewardAmount ?? null

  switch (card.cardType) {
    case "SETTLEMENT_ADJUSTMENT_OPENED": {
      const requester = view?.requesterType ?? adjustment.proposerType
      return (
        <SysLine>
          {requester && requester !== VIEWER_PARTY
            ? `${PARTY_LABEL[requester]}의 정산 조정 요청으로 이슈가 열렸어요`
            : "정산 조정 요청으로 이슈가 열렸어요"}{" "}
          · 합의 전까지 이 공구 정산은 전액 보류돼요
        </SysLine>
      )
    }
    case "SETTLEMENT_ADJUSTMENT_REQUEST":
    case "SETTLEMENT_ADJUSTMENT_COUNTER": {
      const isCounter = card.cardType === "SETTLEMENT_ADJUSTMENT_COUNTER"
      // 요청 줄은 브랜드 이름(시안 05 T1a · T4), 다른 금액 제안 줄은 「브랜드가」(T2 · T3)
      const who = actor(
        adjustment.proposerType,
        isCounter ? undefined : adjustment.proposerName
      )
      const amount =
        adjustment.rewardAmount !== undefined
          ? formatWon(adjustment.rewardAmount)
          : null
      return (
        <SysLine>
          {time} · {who}{" "}
          {isCounter
            ? amount
              ? `${amount}을 제안했어요`
              : "다른 금액을 제안했어요"
            : amount
              ? `${amount}으로 조정을 요청했어요`
              : "조정을 요청했어요"}
          {isCounter && adjustment.reason && ` · ${adjustment.reason}`}
        </SysLine>
      )
    }
    case "SETTLEMENT_ADJUSTMENT_ACCEPTED":
    case "SETTLEMENT_ADJUSTMENT_REJECTED": {
      const who = actor(adjustment.responderType, adjustment.responderName)
      const at = formatMessageTime(adjustment.respondedAt ?? message.createdAt)
      // 동의한 제안은 상대가 낸 것이다 — 「내가 브랜드 제안 1,591,512원에 동의했어요」
      const target = adjustment.responderType
        ? otherParty(adjustment.responderType) === VIEWER_PARTY
          ? `내 ${proposalNoun(adjustment.seq)}`
          : `${PARTY_LABEL[otherParty(adjustment.responderType)]} ${proposalNoun(adjustment.seq)}`
        : proposalNoun(adjustment.seq)
      const amount =
        adjustment.rewardAmount !== undefined
          ? ` ${formatWon(adjustment.rewardAmount)}`
          : ""
      // 반대(옛 기록) — 응답에서 뺐지만 지난 대화의 기록은 남긴다
      return (
        <SysLine>
          {at} · {who} {target}
          {amount}
          {card.cardType === "SETTLEMENT_ADJUSTMENT_ACCEPTED"
            ? "에 동의했어요"
            : "에 동의하지 않았어요"}
        </SysLine>
      )
    }
    case "SETTLEMENT_ADJUSTMENT_DEADLINE_NOTICE": {
      const deadline = adjustment.deadlineAt ?? view?.deadlineAt
      return (
        <SysLine>
          합의 기한 D-1 ·{" "}
          {deadline
            ? `${parseServerDateTime(deadline).format("MM.DD")}까지`
            : "기한까지"}{" "}
          합의가 없으면 원래 금액으로 확정돼요
        </SysLine>
      )
    }
    case "SETTLEMENT_ADJUSTMENT_AGREED":
      return (
        <SysLine>
          합의 완료 · 정산 보류가 풀리고 정산 관리에 바로 반영됐어요
        </SysLine>
      )
    case "SETTLEMENT_ADJUSTMENT_EXPIRED": {
      const final = adjustment.finalRewardAmount ?? original
      return (
        <SysLine>
          기한 만료 · 원래 금액{final !== null && ` ${formatWon(final)}`}으로
          확정 · 정산 관리에 바로 반영됐어요
        </SysLine>
      )
    }
    case "SETTLEMENT_ADJUSTMENT_WITHDRAWN": {
      // 철회한 쪽은 결과 카드의 withdrawnBy*(BE 58 5-10) — 옛 카드는 agreedBy*에 담겼다
      const withdrawnBy = adjustment.withdrawnByType ?? adjustment.agreedByType
      const name = adjustment.withdrawnByName ?? adjustment.agreedByName
      const final = adjustment.finalRewardAmount ?? original
      return (
        <SysLine>
          {withdrawnBy ? `${actor(withdrawnBy, name)} 요청을 철회 · ` : ""}
          원래 금액{final !== null && ` ${formatWon(final)}`}으로 확정 · 정산
          관리에 바로 반영됐어요
        </SysLine>
      )
    }
    case "ACCOUNT_SUSPENDED":
    case "ACCOUNT_SUSPENSION_RELEASED":
      // 시안 13 S8 — 운영팀 채널의 계정 이용 정지 · 해제 카드. 소명은 이 카드 아래 일반 답글이다
      return <SanctionCard message={message} card={card} />
    case "CONTRACT_CLOSE_CONSENT_REQUEST":
      // 04b W3a — 운영팀 채널의 계약 해지 · 취소 동의 확인 카드(회색 한 줄이 아니라 사유 · 메모를 읽고 답하는 카드)
      return <CloseConsentCard card={card} createdAt={message.createdAt} />
    default:
      // 계약 카드 — 1:1 대화의 절차 기록. 처리는 계약 관리에서 한다
      return (
        <SysLine>
          <b className="font-semibold text-sz-n-700">{card.title}</b>
          {[card.contractNumber, card.groupBuyTitle].some(Boolean) &&
            ` · ${[card.contractNumber, card.groupBuyTitle]
              .filter(Boolean)
              .join(" ")}`}
        </SysLine>
      )
  }
}
