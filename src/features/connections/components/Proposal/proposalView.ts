import { parseServerDateTime } from "@/common/utils/formatDate"
import type {
  ProposalStatus,
  ReceivedProposal,
} from "@/features/connections/services/proposalService"
import {
  formatDateWeekday,
  formatMonthDay,
} from "@/features/connections/utils/format"
import dayjs from "dayjs"

/** 회신 기한이 지나면 자동 마감(AB) — 서버가 바꾸기 전이라도 화면은 「기한 지남」으로 본다 */
export function effectiveStatus(proposal: ReceivedProposal): ProposalStatus {
  if (
    proposal.status === "PENDING" &&
    parseServerDateTime(proposal.replyDueAt).isBefore(dayjs())
  ) {
    return "EXPIRED"
  }
  return proposal.status
}

/** 패널 목록 · 요약 「상태」 줄(S15) */
export const PROPOSAL_STATUS_TEXT: Record<ProposalStatus, string> = {
  PENDING: "답하기 전",
  ACCEPTED: "수락",
  REJECTED: "거절",
  EXPIRED: "기한 지남",
  WITHDRAWN: "거둬들임",
}

/** 받은 길 — 「연결 요청으로 받음」 · 「대화에서 받음」 */
export function sourceText(proposal: ReceivedProposal) {
  return proposal.source === "REQUEST" ? "연결 요청으로 받음" : "대화에서 받음"
}

/** 패널 목록 줄 오른쪽 짧은 받은 길 — 「연결 요청」 · 「대화」 */
export function sourceShort(proposal: ReceivedProposal) {
  return proposal.source === "REQUEST" ? "연결 요청" : "대화"
}

/** 카드 · 요청함 「상품 2개 · 공구 2027.01.19 ~ 01.25」 */
export function cardSubText(proposal: ReceivedProposal) {
  const start = parseServerDateTime(proposal.periodStart)
  const end = parseServerDateTime(proposal.periodEnd)
  return `상품 ${proposal.productCount}개 · 공구 ${start.format("YYYY.MM.DD")} ~ ${end.format("MM.DD")}`
}

/** 확인 창 「2027.01.19(화) ~ 01.25(월)」 */
export function periodText(proposal: ReceivedProposal) {
  const end = formatDateWeekday(proposal.periodEnd)
  return `${formatDateWeekday(proposal.periodStart)} ~ ${end.slice(5)}`
}

/** 패널 「2027.01.12(화) ~ 01.18(월) · 7일」 */
export function periodLongText(proposal: ReceivedProposal) {
  const days =
    parseServerDateTime(proposal.periodEnd)
      .startOf("day")
      .diff(parseServerDateTime(proposal.periodStart).startOf("day"), "day") +
    1
  return `${periodText(proposal)} · ${days}일`
}

/** 「12.29까지 답해 주세요」 */
export function replyDueText(replyDueAt: string) {
  return `${formatMonthDay(replyDueAt)}까지 답해 주세요`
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
