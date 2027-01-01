import { parseServerDateTime } from "@/common/utils/formatDate"
import type {
  ProposalStatus,
  ReceivedProposal,
} from "@/features/connections/services/proposalService"
import { formatMonthDay } from "@/features/connections/utils/format"
import dayjs from "dayjs"

/** 회신 기한이 지나면 자동 마감(AB) — 서버가 바꾸기 전이라도 화면은 「기한 지남」으로 본다 */
export function effectiveStatus(proposal: ReceivedProposal): ProposalStatus {
  if (
    proposal.status === "PENDING" &&
    proposal.replyDueAt &&
    parseServerDateTime(proposal.replyDueAt).isBefore(dayjs())
  ) {
    return "EXPIRED"
  }
  return proposal.status
}

/** 답하기 전이고 지금 대화방에서 [거절] [수락]을 누를 수 있다(서버 `canRespond`) */
export function isRespondable(proposal: ReceivedProposal) {
  return effectiveStatus(proposal) === "PENDING" && proposal.canRespond
}

/** 패널 목록 · 요약 「상태」 줄(S15) */
export const PROPOSAL_STATUS_TEXT: Record<ProposalStatus, string> = {
  PENDING: "답하기 전",
  ACCEPTED: "수락",
  REJECTED: "거절",
  EXPIRED: "기한 지남",
  WITHDRAWN: "거둬들임",
}

/** 공구 전용 링크로 파는 제안 — 계약서 안내 대신 쓴다(S16a) */
export const EXTERNAL_LINK_TERMS = "계약과 리워드 지급은 브랜드와 직접 정해요."

/** 받은 길 — 「연결 요청으로 받음」 · 「대화에서 받음」 */
export function sourceText(proposal: ReceivedProposal) {
  return proposal.source === "REQUEST" ? "연결 요청으로 받음" : "대화에서 받음"
}

/** 패널 목록 줄 오른쪽 짧은 받은 길 — 「연결 요청」 · 「대화」 */
export function sourceShort(proposal: ReceivedProposal) {
  return proposal.source === "REQUEST" ? "연결 요청" : "대화"
}

/** 카드 · 요청함 「상품 2개 · 공구 1월 19일 ~ 1월 25일 (7일)」 */
export function cardSubText(proposal: ReceivedProposal) {
  const count = `상품 ${proposal.productCount}개`
  return proposal.period ? `${count} · 공구 ${proposal.period}` : count
}

/** 「12.29까지 답해 주세요」 · 날짜 없는 기한이면 「마감 전까지 답해 주세요」(AK-69) */
export function replyDueText(replyDueAt: string | null) {
  return replyDueAt
    ? `${formatMonthDay(replyDueAt)}까지 답해 주세요`
    : "마감 전까지 답해 주세요"
}

/** 답하기 전 줄 — 「12.29까지 답해 주세요」, 요청함 건이면 「요청함에서 답해 주세요」 */
export function pendingText(proposal: ReceivedProposal) {
  if (!proposal.canRespond && proposal.answerInRequestInbox) {
    return "요청함에서 답해 주세요"
  }
  return replyDueText(proposal.replyDueAt)
}

/** 답한 뒤 · 마감 뒤 카드 아래 줄(S18 · S18a) */
export function resolvedText(proposal: ReceivedProposal): string | null {
  const status = effectiveStatus(proposal)
  const at = proposal.respondedAt ? formatMonthDay(proposal.respondedAt) : null
  switch (status) {
    case "ACCEPTED":
      return at ? `${at}에 수락했어요` : "수락했어요"
    case "REJECTED":
      return at ? `${at}에 거절했어요` : "거절했어요"
    case "EXPIRED":
      return "회신 기한이 지났어요"
    case "WITHDRAWN":
      return "브랜드가 제안을 거둬들였어요"
    default:
      return null
  }
}

/** 받침이 있으면 앞 조사, 없으면 뒤 조사 — 「제안을」 · 「브랜드가」 */
function particle(word: string, withFinal: string, withoutFinal: string) {
  const code = word.charCodeAt(word.length - 1)
  const hasFinal = code >= 0xac00 && code <= 0xd7a3 && (code - 0xac00) % 28 > 0
  return hasFinal ? withFinal : withoutFinal
}

/**
 * 제안 회색 한 줄(시안 04 S18 · S18a · 서버 PROPOSAL_ACCEPTED · PROPOSAL_REJECTED · PROPOSAL_CANCELED) —
 * 「12.15 '글로우 세럼 50ml 공구 제안'을 수락했어요」 · 「12.16 ○○ 브랜드가 '… 공구 제안'을 거둬들였어요」
 */
export function proposalLineText(
  cardType: string,
  proposal: { name: string | null; responderName: string | null },
  createdAt: string
): string | null {
  const at = formatMonthDay(createdAt)
  const name = proposal.name ?? "제안서"
  const quoted = `'${name}'${particle(name, "을", "를")}`
  switch (cardType) {
    case "PROPOSAL_ACCEPTED":
      return `${at} ${quoted} 수락했어요`
    case "PROPOSAL_REJECTED":
      return `${at} ${quoted} 거절했어요`
    case "PROPOSAL_CANCELED": {
      const brand = proposal.responderName
      return brand
        ? `${at} ${brand}${particle(brand, "이", "가")} ${quoted} 거둬들였어요`
        : `${at} 브랜드가 ${quoted} 거둬들였어요`
    }
    default:
      return null
  }
}
