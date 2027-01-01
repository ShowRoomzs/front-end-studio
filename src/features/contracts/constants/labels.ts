import { statusText } from "@/common/utils/statusText"
import type { HistoryDotTone } from "@/common/components/HistoryList/HistoryList"
import type {
  ContractActorType,
  ContractEventType,
  CreatorDeadlineDisplayType,
  FixedFeeTrigger,
} from "@/features/contracts/types"

/** 상태 배지 — 서버 라벨. 옛 이름(「서명 진행중」 등)만 용어 표의 새 말로 바꾼다(12.29 · AK-51) */
export function contractStatusLabel(row: { statusLabel: string }): string {
  return statusText(row.statusLabel)
}

/** 스튜디오 호칭 — 운영자는 「운영팀」(익명 · 1220 Y-12). 인플루언서가 보는 화면에 사내 용어를 쓰지 않는다(§25-10) */
export const ACTOR_LABEL: Record<ContractActorType, string> = {
  SELLER: "브랜드",
  CREATOR: "나",
  ADMIN: "운영팀",
  SYSTEM: "시스템",
}

/** 이력 문구 — 시안 S3~S9 `.htxt`. 서버는 화이트리스트만 내리지만 모르는 값도 코드로 보인다 */
export const EVENT_LABEL: Record<ContractEventType, string> = {
  CREATED: "연결 성립",
  REVIEW_REQUESTED: "검토 요청",
  REVIEW_REQUEST_CANCELED: "검토 요청 취소",
  REVIEW_APPROVED: "운영팀 검토 통과",
  REVIEW_REJECTED: "운영팀 검토 반려",
  SIGNATURE_SENT: "서명 요청 도착 · 운영팀 검토 통과",
  SIGNATURE_DEADLINE_NOTICED: "서명 기한 임박 알림",
  BRAND_SIGNED: "브랜드 서명 완료",
  CREATOR_SIGNED: "내 서명 완료",
  SIGNATURE_UPDATED: "서명 현황 갱신 · 운영팀 확인",
  BOTH_SIGNED_CONFIRMED: "양측 서명 완료 확인",
  RESEND_REQUESTED: "서명 안내 재발송 요청 · 스레드 자동 등록",
  RESEND_HANDLED: "서명 안내 재발송 · 스레드 답글",
  CONTRACT_PDF_GENERATED: "계약서 생성본 발급",
  DOCUMENT_UPLOADED: "계약 문서 등록",
  DOCUMENT_DELETED: "계약 문서 삭제",
  CONCLUDED: "공구 생성 · 문서 발급",
  DECLINED: "내가 거절",
  EXPIRED: "서명 기한이 지나 만료",
  CANCELED: "계약 취소",
  FIXED_FEE_PAID: "원고료(고정 지급) 지급 완료 기록 · 브랜드",
  GROUP_BUY_CREATED: "공구 생성",
  // 1021 신설 — 시안 S10 이력 문구
  ESTABLISHED: "양측 서명 완료 · 계약 성립",
  TERMINATION_REQUESTED: "브랜드 해지 요청",
  TERMINATION_REQUEST_WITHDRAWN: "해지 요청 철회",
  TERMINATED: "계약 해지 · 양측 동의 확인",
  DRAFT_APPROVAL_RECORDED: "초안 승인",
  GROUP_BUY_OPENED: "공구 시작 · 게시물 공개",
  DELETED: "삭제",
}

export const HISTORY_TONE: Partial<Record<ContractEventType, HistoryDotTone>> =
  {
    SIGNATURE_SENT: "accent",
    SIGNATURE_UPDATED: "accent",
    RESEND_REQUESTED: "accent",
    RESEND_HANDLED: "accent",
    GROUP_BUY_CREATED: "accent",
    BRAND_SIGNED: "success",
    CREATOR_SIGNED: "success",
    BOTH_SIGNED_CONFIRMED: "success",
    ESTABLISHED: "success",
    CONCLUDED: "success",
    FIXED_FEE_PAID: "success",
    DECLINED: "danger",
  }

/**
 * 목록 「다음 할 일」 열(시안 06 S1 rev.30 · AK-133) — 서버는 표시 종류만 내리고 문구는 여기서 고른다.
 * 해지 요청 · 원고료 지급 기한은 `utils/nextTodo.ts`가 먼저 본다. 「서명 완료」(SIGNED)는 할 일이 없어 「—」.
 */
export const NEXT_TODO_TEXT: Record<
  Exclude<CreatorDeadlineDisplayType, "DEADLINE">,
  string
> = {
  MY_SIGNED: "브랜드 서명 대기",
  BOTH_SIGNED: "양측 서명 완료",
  SIGNED: "—",
  PASSED: "기한 지남",
  NONE: "—",
}

/**
 * 원고료(고정 지급) 지급 시점 4택 라벨(요청서 J · 계약서 제7조②) — 서버 `triggerLabel`이 없을 때만 쓴다.
 * 「브랜드가 {라벨} 직접 지급」 보조 문구에 그대로 들어간다(J-5).
 */
export const FIXED_FEE_TRIGGER_LABEL: Record<FixedFeeTrigger, string> = {
  CONTRACT_SIGNED: "계약 성립 후",
  POST_REGISTERED: "공구 게시물 등록 후",
  GROUP_BUY_ENDED: "공구 종료 후",
  SETTLEMENT_COMPLETED: "정산 완료 후",
}

/** 원고료 받을 날(시안 06 S6b) 보조 문장 — 「게시물이 공개된 08.24부터 7영업일이에요」 */
export const FIXED_FEE_BASE_TEXT: Record<FixedFeeTrigger, string> = {
  CONTRACT_SIGNED: "계약이 성립한",
  POST_REGISTERED: "게시물이 공개된",
  GROUP_BUY_ENDED: "공구가 종료된",
  SETTLEMENT_COMPLETED: "정산이 완료된",
}

/** 지급 시점 라벨 — 서버 라벨 → 4택 라벨 → null */
export function fixedFeeTriggerLabel(fee: {
  trigger: FixedFeeTrigger | null
  triggerLabel: string | null
}): string | null {
  return (
    fee.triggerLabel ??
    (fee.trigger ? (FIXED_FEE_TRIGGER_LABEL[fee.trigger] ?? null) : null)
  )
}

/** 「정산」 줄 ⓘ — 계약 상세 · 공구 상세가 같은 글을 쓴다(12.31 · AK-127) */
export function settlementFlowText(policy: {
  settlementReviewBusinessDays: number
  settlementPayoutBusinessDays: number
}): string {
  return `모든 주문 구매확정 또는 취소 · 환불 → 금액 확인 ${policy.settlementReviewBusinessDays}영업일 → 자동 확정 → ${policy.settlementPayoutBusinessDays}영업일 내 지급`
}
