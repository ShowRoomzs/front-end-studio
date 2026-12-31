import { statusText } from "@/common/utils/statusText"
import { formatDateTimeShort } from "@/common/utils/formatDate"
import type { HistoryItem } from "@/common/components/HistoryList/HistoryList"
import {
  EVENT_LABEL,
  HISTORY_TONE,
} from "@/features/contracts/constants/labels"
import type {
  ContractStatus,
  CreatorContractClosure,
  CreatorContractDraftApproval,
  CreatorContractHistoryEntry,
  CreatorContractTerminationRequested,
} from "@/features/contracts/types"

/**
 * 서버 이력 → 처리 이력 목록(최신순). 서버 정렬에 기대지 않고 시각으로 다시 정렬한다.
 * `eventType`이 null인 행은 서버가 합성한 「연결 성립」이다(계약 이벤트가 아니다).
 * 처리한 사람 이름은 붙이지 않는다(시안 06 `.ck-hist`) — 누가 했는지는 문구가 말한다.
 */
export function toHistoryItems(
  history: Array<CreatorContractHistoryEntry>,
  signature: { brandSignedAt: string | null; creatorSignedAt: string | null },
  termination?: { status: ContractStatus; closure: CreatorContractClosure }
): Array<HistoryItem> {
  // 종료된 계약(S7 ~ S9)은 첫 줄을 「서명 요청 도착」으로 짧게 쓴다
  const closed =
    !!termination &&
    ["DECLINED", "EXPIRED", "CANCELED"].includes(termination.status)
  return newestFirst(
    withTermination(withCurrentSignatures(history, signature), termination)
  ).map(entry => {
    // 취소 주체가 브랜드면 시안 S9 「브랜드 철회 · 취소」, 운영자면 「운영자 취소」
    const label =
      entry.eventType === null
        ? "연결 성립"
        : entry.eventType === "CANCELED"
          ? entry.actorType === "SELLER"
            ? "브랜드 철회 · 취소"
            : "운영팀 취소"
          : closed && entry.eventType === "SIGNATURE_SENT"
            ? "서명 요청 도착"
            : (EVENT_LABEL[entry.eventType] ?? entry.eventType)
    return {
      label: entry.detail
        ? `${label} · ${humanizeHistoryDetail(entry.detail)}`
        : label,
      processedAt: entry.occurredAt,
      tone:
        entry.eventType === null
          ? "muted"
          : (HISTORY_TONE[entry.eventType] ?? "muted"),
    }
  })
}

/**
 * 서명 기록 정리 — 어드민이 서명 현황을 정정(체크 해제·일시 수정)해도 서버는 이전 「서명 완료」
 * 이벤트를 지우지 않는다. 지금 서명 칸이 비어 있는 쪽의 기록은 빼고, 여러 번이면 마지막 하나만 둔다.
 */
function withCurrentSignatures<T extends { eventType: string | null }>(
  history: Array<T>,
  signature: { brandSignedAt: string | null; creatorSignedAt: string | null }
) {
  const lastIndex = (type: string) =>
    history.map(entry => entry.eventType).lastIndexOf(type)
  const keep = {
    BRAND_SIGNED: signature.brandSignedAt ? lastIndex("BRAND_SIGNED") : -1,
    CREATOR_SIGNED: signature.creatorSignedAt
      ? lastIndex("CREATOR_SIGNED")
      : -1,
  }
  const bothSigned = !!signature.brandSignedAt && !!signature.creatorSignedAt
  return history.filter((entry, index) => {
    if (
      entry.eventType === "BRAND_SIGNED" ||
      entry.eventType === "CREATOR_SIGNED"
    ) {
      return keep[entry.eventType] === index
    }
    // 같은 일이 두 번 보이지 않게 — 「양측 서명 완료 확인」이 있으면 「양측 서명 완료 · 계약 성립」은 뺀다
    if (entry.eventType === "ESTABLISHED") {
      return !(bothSigned && lastIndex("BOTH_SIGNED_CONFIRMED") >= 0)
    }
    // 「양측 서명 완료 확인」도 지금 양측이 서명돼 있을 때 마지막 한 번만 남긴다
    if (entry.eventType === "BOTH_SIGNED_CONFIRMED") {
      return bothSigned && lastIndex("BOTH_SIGNED_CONFIRMED") === index
    }
    return true
  })
}

/**
 * 해지(S10) — 서버의 스튜디오 이력 화이트리스트에 `TERMINATED`가 아직 없다. 상태가 해지인데 그 행이 없으면
 * 종결 블록(closedAt · 처리 주체)으로 「계약 해지 · 양측 동의 확인」 한 줄을 채운다. 서버가 내리기 시작하면 그 행을 쓴다.
 */
function withTermination(
  history: Array<CreatorContractHistoryEntry>,
  termination?: { status: ContractStatus; closure: CreatorContractClosure }
): Array<CreatorContractHistoryEntry> {
  if (
    !termination ||
    termination.status !== "TERMINATED" ||
    !termination.closure.closedAt ||
    history.some(entry => entry.eventType === "TERMINATED")
  ) {
    return history
  }
  return [
    ...history,
    {
      eventType: "TERMINATED",
      actorType: termination.closure.actorType ?? "ADMIN",
      actorDisplayName: null,
      detail: null,
      occurredAt: termination.closure.closedAt,
    },
  ]
}

/**
 * 브랜드 해지 요청(S6r 「브랜드 해지 요청 · {사유}」) · 초안 승인(S6a 「초안 승인 · {제목}」) 이력 — 서버 스튜디오 이력
 * 화이트리스트에 아직 없을 수 있다. 그 종류의 행이 하나도 없으면 응답의 `terminationRequested` · `draftApprovals`로 채운다.
 */
export function withRequestsAndDrafts(detail: {
  history: Array<CreatorContractHistoryEntry>
  terminationRequested?: CreatorContractTerminationRequested | null
  draftApprovals?: Array<CreatorContractDraftApproval>
  /** 공구 오픈 시각(공구 상세) — 있으면 「공구 시작 · 게시물 공개」(S6b)를 채운다 */
  groupBuyOpenedAt?: string | null
}): Array<CreatorContractHistoryEntry> {
  const { history, terminationRequested, draftApprovals, groupBuyOpenedAt } =
    detail
  const has = (type: string) => history.some(entry => entry.eventType === type)
  const extra: Array<CreatorContractHistoryEntry> = []
  if (terminationRequested && !has("TERMINATION_REQUESTED")) {
    extra.push({
      eventType: "TERMINATION_REQUESTED",
      actorType: terminationRequested.requesterType ?? "SELLER",
      actorDisplayName: null,
      detail: statusText(terminationRequested.reasonLabel),
      occurredAt: terminationRequested.requestedAt,
    })
  }
  if (draftApprovals && !has("DRAFT_APPROVAL_RECORDED")) {
    extra.push(
      ...draftApprovals.map(approval => ({
        eventType: "DRAFT_APPROVAL_RECORDED" as const,
        actorType: "SELLER" as const,
        actorDisplayName: approval.approvedByName,
        detail: approval.title,
        occurredAt: approval.approvedAt,
      }))
    )
  }
  if (groupBuyOpenedAt && !has("GROUP_BUY_OPENED")) {
    extra.push({
      eventType: "GROUP_BUY_OPENED",
      actorType: "SYSTEM",
      actorDisplayName: null,
      detail: null,
      occurredAt: groupBuyOpenedAt,
    })
  }
  return extra.length > 0 ? [...history, ...extra] : history
}

/** 이력 상세 문자열에 서버 시각(ISO)·null이 그대로 섞여 오면 화면 표기로 바꾼다 */
const ISO_IN_TEXT =
  /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?/g

export function humanizeHistoryDetail(detail: string | null) {
  return detail
    ? statusText(detail)
        // 이력에서는 구분(「당사자 요청」)을 빼고 사유만 쓴다(시안 S9)
        .replace(/^당사자 요청 · /, "")
        .replace(ISO_IN_TEXT, match => formatDateTimeShort(match))
        // 「브랜드 서명: null → …」처럼 빈 값이 서버 표기 그대로 온다
        .replace(/\bnull\b/g, "없음")
    : detail
}

/**
 * 최신순으로 맞춘다. 같은 분에 찍힌 이벤트(검토 통과 → 서명 요청 발송)는 서버가 준 순서의
 * 역순이 곧 최신순이므로, 먼저 서버 방향을 최신순으로 뒤집은 뒤 시각으로 안정 정렬한다.
 */
function newestFirst<T extends { occurredAt: string }>(history: Array<T>) {
  const ascending =
    history.length > 1 &&
    history[0].occurredAt <= history[history.length - 1].occurredAt
  const base = ascending ? [...history].reverse() : [...history]
  return base.sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))
}
