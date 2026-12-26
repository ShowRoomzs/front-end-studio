import { HOME_PATHS } from "@/features/home/constants/params"
import type { HomeTarget, NotificationTarget } from "@/features/home/types"

/** 요청함의 그 요청 — 없으면 요청함(가장 최근 대기 요청이 골라진다) */
const requestPath = (requestId: number | null | undefined) =>
  requestId == null
    ? HOME_PATHS.CONNECTION_REQUESTS
    : `${HOME_PATHS.CONNECTION_REQUESTS}&requestId=${requestId}`

/**
 * 홈 할 일 · 다가오는 일정의 목적지 — 목록이 아니라 그 건의 상세.
 * 제안 답하기(PROPOSAL_RESPOND)는 대화방의 그 제안서 카드로 — `extra.messageId`로 스크롤 · 강조한다.
 */
export function homeTargetPath(
  target: HomeTarget,
  extra?: Record<string, unknown> | null
): string | null {
  switch (target.type) {
    case "SETTLEMENT":
      return target.id == null
        ? HOME_PATHS.SETTLEMENT_LIST
        : HOME_PATHS.settlement(target.id)
    case "CONTRACT":
      return target.id == null ? null : HOME_PATHS.contract(target.id)
    case "GROUP_BUY":
      return target.id == null ? null : HOME_PATHS.groupBuy(target.id)
    case "THREAD": {
      // 정산 조정 응답 · 제안 답하기 — 그 대화방을 바로 연다. id 가 없으면 연결·소통 첫 화면
      if (target.id == null) return "/connections"
      const messageId = extra?.messageId
      return typeof messageId === "number"
        ? `${HOME_PATHS.thread(target.id)}&messageId=${messageId}`
        : HOME_PATHS.thread(target.id)
    }
    case "CONNECTION_REQUESTS":
      return requestPath(target.id)
    default:
      return null
  }
}

/**
 * 알림의 목적지 · 줄 끝 표시(시안 `.nt-to` 「계약 상세 ›」).
 * 상태를 재현하지 않고 지금 상태의 상세로 간다(1017 설계서 1-0 ④). 스튜디오에 화면이 없는 대상(주문 · 문의 · 상품 ·
 * 약관 · 앱 설정)은 이동하지 않는다 — 읽음 처리만 한다.
 */
export function notificationDestination(
  target: NotificationTarget | null
): { path: string; label: string } | null {
  if (!target?.type) {
    return null
  }
  const { type, id, sub } = target
  switch (type) {
    case "CONTRACT":
      return id == null
        ? null
        : { path: HOME_PATHS.contract(id), label: "계약 상세" }
    case "GROUP_BUY":
      return id == null
        ? null
        : { path: HOME_PATHS.groupBuy(id), label: "공구 상세" }
    case "SETTLEMENT":
    case "ADJUSTMENT":
      // ADJUSTMENT 의 id 는 settlement_id — 조정 협의는 정산 상세에서 이슈 스레드로 이어진다
      return id == null
        ? null
        : { path: HOME_PATHS.settlement(id), label: "정산 상세" }
    case "CONNECTION_REQUESTS":
      // 새 연결 요청 — id 는 요청 id(요청함의 그 요청)
      return { path: requestPath(id), label: "연결 요청" }
    case "THREAD": {
      if (id == null) return null
      // 새 제안서(PROPOSAL_RECEIVED) — sub 「proposalSend:{보낸 건 id}」 → 그 대화의 제안서 패널
      const sendId = sub?.startsWith("proposalSend:")
        ? Number(sub.slice("proposalSend:".length))
        : NaN
      return {
        path: Number.isFinite(sendId)
          ? `${HOME_PATHS.thread(id)}&proposal=${sendId}`
          : HOME_PATHS.thread(id),
        label: "연결·소통",
      }
    }
    case "POST":
      return id == null ? null : { path: HOME_PATHS.post(id), label: "게시물" }
    case "SHOWROOM":
      return { path: HOME_PATHS.SHOWROOM, label: "쇼룸 관리" }
    case "BASIC_INFO_TAB": {
      // 탭 키 — BE 58 6-4부터 소문자(account · settlement · 변경 요청 유형). 옛 행의 대문자도 받는다
      const tab = sub?.toLowerCase()
      return {
        path: HOME_PATHS.basicInfo(
          tab === "account" || tab === "settlement" ? tab : undefined
        ),
        label: "기본정보 관리",
      }
    }
    default:
      return null
  }
}

/**
 * [운영팀에 소명하기] 목적지 — 정지 카드가 붙은 내 운영팀 채널(시안 13 S8). 스레드 id가 없으면 연결·소통 첫 화면.
 */
export function appealPath(
  sanction: { operatorChannelThreadId: number | null } | null
): string {
  return sanction?.operatorChannelThreadId != null
    ? HOME_PATHS.thread(sanction.operatorChannelThreadId)
    : "/connections"
}
