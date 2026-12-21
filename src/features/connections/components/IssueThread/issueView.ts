import {
  PARTY_LABEL,
  VIEWER_PARTY,
} from "@/features/connections/constants/params"
import type {
  AdjustmentProposal,
  AdjustmentView,
} from "@/features/connections/services/adjustmentService"
import type {
  AdjustmentStatus,
  SettlementParty,
  ThreadAdjustmentBadge,
} from "@/features/connections/services/threadService"

export const isClosedStatus = (status: AdjustmentStatus) => status !== "OPEN"

export const otherParty = (party: SettlementParty): SettlementParty =>
  party === "SELLER" ? "CREATOR" : "SELLER"

/** 상대 호칭 — 파트너센터에서는 「인플루언서」 */
export const COUNTERPART_LABEL = PARTY_LABEL[otherParty(VIEWER_PARTY)]

/** 몇 번째 제안인가 — 첫 제안은 「요청」, 그 뒤는 「제안」 */
export const proposalNoun = (seq: number | undefined) =>
  seq === undefined || seq === 1 ? "요청" : "제안"

/** 「내 요청」 · 「브랜드 제안」 — 패널 금액 라벨 · 이력에 쓴다 */
export function proposalTitle(
  proposal: Pick<AdjustmentProposal, "proposerType" | "seq">
) {
  const who =
    proposal.proposerType === VIEWER_PARTY
      ? "내"
      : PARTY_LABEL[proposal.proposerType]
  return `${who} ${proposalNoun(proposal.seq)}`
}

/** [요청 철회] 노출(1021 기-14) — 서버 `permissions.canWithdraw`(처음 요청한 쪽 ∧ 최신 제안이 내 것 ∧ 응답 대기) */
export function canWithdrawOf(view: AdjustmentView) {
  return view.permissions.canWithdraw === true
}

/** 종결 결과 한 마디 — 서버 `resultLabel`이 없을 때(옛 응답)만 쓴다. 시안 05 T4 「종결 · 기한 만료」 */
const CLOSED_RESULT_LABEL: Record<Exclude<AdjustmentStatus, "OPEN">, string> = {
  AGREED: "합의 완료",
  EXPIRED: "기한 만료",
  WITHDRAWN: "요청 철회",
}

/**
 * 목록 줄 미리보기(시안 05 rev.4 ①) — 노란 「이슈」 칩 뒤에 차례만 적는다.
 * 「내가 답할 차례 · D-10」 · 「브랜드 응답 대기 · D-10」 · 「종결 · 합의 완료」.
 * 차례 = `turn` · D-N = `remainingBusinessDays` · 종결 결과 = `resultLabel`(서버 · 12-09 2-3).
 * 반대 뒤 양측 모두 제안할 수 있던 옛 상태(OPEN_FLOOR)는 「협의 중」이다.
 */
export function issueListPreview(badge: ThreadAdjustmentBadge | null) {
  if (!badge) return "정산 조정"
  if (badge.status !== "OPEN") {
    return `종결 · ${badge.resultLabel ?? CLOSED_RESULT_LABEL[badge.status]}`
  }
  const turn =
    badge.turn === "MY_TURN"
      ? "내가 답할 차례"
      : badge.turn === "THEIR_TURN"
        ? `${COUNTERPART_LABEL} 응답 대기`
        : "협의 중"
  return badge.remainingBusinessDays !== null
    ? `${turn} · D-${badge.remainingBusinessDays}`
    : turn
}
