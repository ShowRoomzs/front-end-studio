import { statusText } from "@/common/utils/statusText"
import { parseServerDateTime } from "@/common/utils/formatDate"
import { SUSPENSION_CLAUSE_TEXT } from "@/features/groupBuy/constants/params"
import type {
  CreatorGroupBuyDetailResponse,
  GroupBuyEventType,
  GroupBuyHistoryEntry,
} from "@/features/groupBuy/types"

/*
  이력 문구 — 서버는 이벤트 코드와 부가 문구(detail)만 내리고 문장은 FE가 짓는다.
  시안 07 rev.6 패널 이력(`.ck-hist`) 문장을 따른다 · 시각은 「08.14 09:31」.
*/
const EVENT_LABEL: Record<GroupBuyEventType, string> = {
  CREATED: "공구 생성 · 계약 조건 상속",
  STOCK_CONFIRMED: "브랜드 준비 물량 확보",
  POST_SUBMITTED: "게시물 등록 · 검토 요청",
  OPEN_APPROVED: "운영팀 오픈 승인",
  OPEN_REJECTED: "운영팀 오픈 승인 반려",
  READY: "준비 조건 충족 · 준비 완료",
  OPENED: "공구 시작 · 게시물 노출",
  // 이벤트 코드(POST_HIDDEN · POST_UNHIDDEN)는 DB 저장 문자열이라 서버가 그대로 둔다 — 문구만 「노출 중지」(1021 기-08)
  POST_HIDDEN: "게시물 노출 중지",
  POST_UNHIDDEN: "게시물 노출 중지 해제",
  EXTENSION_REQUESTED: "브랜드 기간 연장 요청",
  EXTENSION_ACCEPTED: "연장 수락 · 종료일 변경",
  EXTENSION_REJECTED: "연장 거절",
  EXTENSION_EXPIRED: "연장 요청 무응답 · 변경 없이 종료",
  EARLY_CLOSE_REQUESTED: "브랜드 조기 마감 요청",
  EARLY_CLOSE_REJECTED: "조기 마감 요청 반려",
  EARLY_CLOSED: "조기 마감 · 공구 종료",
  SUSPENSION_REQUESTED: "공구 중단 요청",
  SUSPENSION_REJECTED: "중단 요청 반려",
  SUSPENDED: "공구 중단 · 요청 승인",
  SUSPENSION_NOTICED: "중단 예고",
  APPEAL_SUBMITTED: "의견 제출",
  SUSPENSION_WITHDRAWN: "중단 철회",
  SUSPENDED_BY_ADMIN: "공구 중단 · 운영팀",
  SUSPENDED_EMERGENCY: "공구 중단 · 운영팀 긴급",
  TERMINATED_BY_CONTRACT: "계약 해지 · 공구 종료",
  ENDED: "공구 종료 · 게시물 노출 종료",
  // 계약 이행 확인은 폐기됐다(rev.4) — 옛 기록만 읽는다
  ISSUE_OPENED: "이슈 열림",
  FULFILLMENT_CONFIRMED: "계약 이행 확인 — 이행",
  FULFILLMENT_DISPUTED: "계약 이행 확인 — 미이행",
  FULFILLMENT_AUTO_CONFIRMED: "계약 이행 확인 — 무응답 자동 이행",
  FULFILLMENT_AGREED: "이행 이슈 합의 종료",
  FULFILLMENT_RESOLVED: "정산 보류 해제",
  SALES_FINALIZED: "실적 확정",
  SETTLED: "정산 완료 · 리워드 지급",
}

/** 시안 B9 · B10 — 중단 요청은 주체를 밝힌다(「브랜드 중단 요청」 · 「내 중단 요청」) */
function labelOf(entry: GroupBuyHistoryEntry): string {
  if (entry.eventType === "SUSPENSION_REQUESTED") {
    return entry.actorType === "SELLER" ? "브랜드 중단 요청" : "내 중단 요청"
  }
  return EVENT_LABEL[entry.eventType] ?? entry.eventType
}

/**
 * 이력 한 줄(시안 07 `.ck-hist`) — 위 카드에 이미 있는 긴 사유는 줄이고, 끝난 공구는 짧게 쓴다.
 * 정산 완료(B8)의 「공구 종료」 · 중단(B9)의 「공구 시작」 · 준비 완료(B4)의 「운영팀 오픈 승인 · 준비 완료」.
 */
function historyLabel(
  entry: GroupBuyHistoryEntry,
  detail: CreatorGroupBuyDetailResponse
): string {
  const { status } = detail.groupBuy
  const label = labelOf(entry)
  switch (entry.eventType) {
    // 반려 사유는 게시물 카드가 말한다
    case "OPEN_REJECTED":
      return label
    // 서버 detail 「7일 · 사유」 — 사유는 연장 요청 카드에 있다
    case "EXTENSION_REQUESTED": {
      const days = entry.detail?.match(/^\+?(\d+)일/)?.[1]
      return days ? `${label} · +${days}일` : label
    }
    case "OPEN_APPROVED":
      if (
        status === "READY" &&
        !entry.detail &&
        !detail.history.some(item => item.eventType === "READY")
      ) {
        return `${label} · 준비 완료`
      }
      break
    case "OPENED":
      if (status === "SUSPENDED" && !entry.detail) return "공구 시작"
      break
    // 서버 detail은 계약 조문 전문이다 — 사유 카드와 같은 짧은 말로 쓴다(시안 B13)
    case "SUSPENSION_NOTICED": {
      const clause = detail.adminSuspension?.reasonClause
      const text = clause && SUSPENSION_CLAUSE_TEXT[clause]
      return text ? `${label} · ${text}` : label
    }
    case "ENDED":
      if (status === "SETTLED" && !entry.detail) return "공구 종료"
      break
  }
  return entry.detail ? `${label} · ${entry.detail}` : label
}

const md = (value: string) => parseServerDateTime(value).format("MM.DD HH:mm")

/**
 * 서버 이력(최신순) → 패널 이력(`PanelHistory`). 맨 아래 「계약 체결완료」 줄은 FE가 그린다(서버 계약).
 * 종료 공구에 정산이 생겼으면(B11) 「주문 전부 종결 · 정산 생성」을 맨 위에 둔다.
 */
export function toPanelHistory(
  detail: CreatorGroupBuyDetailResponse,
  /** 원 계약의 브랜드 해지 요청(B4r) — 공구 이력에는 없어 「브랜드 해지 요청 · {사유}」를 시각 순서에 끼운다 */
  termination?: { reasonLabel: string; requestedAt: string } | null
): Array<{ label: string; at: string }> {
  const entries: Array<{ label: string; occurredAt: string }> =
    detail.history.map(entry => ({
      label: historyLabel(entry, detail),
      occurredAt: entry.occurredAt,
    }))
  if (termination) {
    const at = parseServerDateTime(termination.requestedAt).valueOf()
    const index = entries.findIndex(
      entry => parseServerDateTime(entry.occurredAt).valueOf() <= at
    )
    entries.splice(index < 0 ? entries.length : index, 0, {
      label: `브랜드 해지 요청 · ${statusText(termination.reasonLabel)}`,
      occurredAt: termination.requestedAt,
    })
  }
  const rows = entries.map(entry => ({
    label: entry.label,
    at: md(entry.occurredAt),
  }))
  const closedAt = detail.settlement?.ordersClosedAt
  if (detail.groupBuy.status === "ENDED" && closedAt) {
    rows.unshift({
      label: "모든 주문 완료 · 정산 생성",
      at: parseServerDateTime(closedAt).format("MM.DD"),
    })
  }
  if (detail.contract.concludedAt) {
    rows.push({ label: "계약 성립", at: md(detail.contract.concludedAt) })
  }
  return rows
}
