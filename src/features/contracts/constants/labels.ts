import type { HistoryDotTone } from "@/common/components/HistoryList/HistoryList"
import type {
  ContractActorType,
  ContractEventType,
  ContractStatus,
  CreatorDeadlineDisplayType,
  FixedFeeTrigger,
} from "@/features/contracts/types"

/**
 * 상태 배지 — 서버 라벨 그대로, 단 CONCLUDED만 시안 08 배지 「체결완료」로 둔다.
 * BE 58 6-8이 서버 라벨을 「계약 성립」으로 바꿨는데(다른 앱 요청), 스튜디오 시안은 「계약 성립」을 3단계
 * 「양측 서명 완료 · 계약 성립」(성립 시점)에만 쓰고 상태 배지 · 탭은 「체결완료」다.
 */
export function contractStatusLabel(row: {
  status: ContractStatus
  statusLabel: string
}): string {
  return row.status === "CONCLUDED" ? "체결완료" : row.statusLabel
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
  BRAND_SIGNED: "브랜드 서명 완료",
  CREATOR_SIGNED: "내 서명 완료",
  SIGNATURE_UPDATED: "서명 현황 갱신 · 운영팀 확인",
  BOTH_SIGNED_CONFIRMED: "양측 서명 완료 확인",
  RESEND_REQUESTED: "서명 안내 재발송 요청 · 대화방 자동 등록",
  RESEND_HANDLED: "서명 안내 재발송 · 대화방 답글",
  CONTRACT_PDF_GENERATED: "계약서 생성본 발급",
  DOCUMENT_UPLOADED: "체결 문서 등록",
  DOCUMENT_DELETED: "체결 문서 삭제",
  CONCLUDED: "공구 생성 · 문서 발급",
  DECLINED: "내가 거절",
  EXPIRED: "서명 기한 경과 · 만료 처리",
  CANCELED: "계약 취소",
  FIXED_FEE_PAID: "고정 지급비 지급 완료 기록 · 브랜드",
  GROUP_BUY_CREATED: "공구 생성",
  // 1021 신설 — 시안 S10 이력 문구
  ESTABLISHED: "양측 서명 완료 · 계약 성립",
  TERMINATION_REQUESTED: "브랜드 해지 요청",
  TERMINATION_REQUEST_WITHDRAWN: "해지 요청 철회",
  TERMINATED: "계약 해지 · 양측 동의 확인",
  DRAFT_APPROVAL_RECORDED: "초안 승인",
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

/** 「내 서명 기한」 열 — 서버는 표시 종류만 내리고 문구는 여기서 고른다(§27 설계서 2-2) */
export const DEADLINE_TEXT: Record<
  Exclude<CreatorDeadlineDisplayType, "DEADLINE">,
  string
> = {
  MY_SIGNED: "내 서명 완료",
  BOTH_SIGNED: "양측 서명 완료",
  SIGNED: "서명 완료",
  PASSED: "기한 경과",
  NONE: "—",
}

/**
 * 고정 지급비 지급 시점의 정의(기-28 · 시안 rev.5 머리 규칙) — 「(= …)」 괄호로 붙인다.
 * 시안이 정의 문구를 정한 값만 둔다. 나머지는 서버 `fixedFee.triggerDescription`을 쓴다.
 * 「계약 체결 후」 정의는 파트너센터 08 rev.14 · 요청서 J-3과 같은 말.
 */
export const FIXED_FEE_TRIGGER_DEFINITION: Partial<
  Record<FixedFeeTrigger, string>
> = {
  CONTRACT_SIGNED: "양측 서명이 끝나 계약이 성립한 날",
  POST_REGISTERED: "운영팀 오픈 승인 후 게시물이 노출된 시점",
  GROUP_BUY_ENDED: "공구 종료(중단 포함)",
}

/**
 * 고정 지급비 지급 시점 4택 라벨(요청서 J · 계약서 제7조②) — 서버 `triggerLabel`이 없을 때만 쓴다.
 * 「브랜드가 {라벨} 직접 지급」 보조 문구에 그대로 들어간다(J-5).
 */
export const FIXED_FEE_TRIGGER_LABEL: Record<FixedFeeTrigger, string> = {
  CONTRACT_SIGNED: "계약 체결 후",
  POST_REGISTERED: "공구 게시물 등록 후",
  GROUP_BUY_ENDED: "공구 종료 후",
  SETTLEMENT_COMPLETED: "정산 완료 후",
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
