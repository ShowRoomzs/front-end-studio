import type { StatusBadgeVariant } from "@/common/components/StatusBadge/StatusBadge"
import type {
  SettlementConfirmReason,
  SettlementListParams,
  SettlementPartySort,
  SettlementStatus,
  SettlementTone,
} from "@/features/settlement/types"

export const SETTLEMENT_LIST_PATH = "/settlement"
export const GROUP_BUY_LIST_PATH = "/group-buy"
/** 연결·소통 — 이슈 스레드는 `?threadId=`로 연다 */
export const CONNECTIONS_PATH = "/connections"

export const SETTLEMENT_QUERY_KEYS = {
  LIST: "creatorSettlementList",
  SUMMARY: "creatorSettlementSummary",
  DETAIL: "creatorSettlementDetail",
  ITEMS: "creatorSettlementItems",
  ADJUSTMENT_PREVIEW: "creatorSettlementAdjustmentPreview",
  PROFILE_TAX: "creatorSettlementProfileTax",
} as const

/** GNB 배지 — 계약 · 공구 배지와 같은 주기 */
export const SETTLEMENT_SUMMARY_POLL_INTERVAL = 30_000

/**
 * 상태 문구 — 칩 · 표 · 상세 배지가 같은 말을 쓴다(시안 10 rev.10). 서버 라벨과 같되 PAYOUT_FAILED만 서버가 아직
 * 「분배 실패」라 화면 이름 「지급 실패」로 바꿔 둔다(1220 Z-8 ① · 서버 라벨 변경은 61 5-2).
 */
export const SETTLEMENT_STATUS_LABEL: Record<SettlementStatus, string> = {
  REVIEWING: "정산 확인 중",
  ADJUSTING: "조정 협의",
  PAYOUT_SCHEDULED: "지급 예정",
  PAID: "지급 완료",
  PAYOUT_FAILED: "지급 실패",
}

/**
 * 상태 배지 톤(DS v1.4 상태 배지 사전 · 1220 1장) — 정상 진행 · 대기 = 정보(파랑) · 지급 완료 = 성공 · 조정 협의 =
 * 경고 · 「지급 실패」만 위험. 서버는 지급 예정을 NEUTRAL로 내려 화면이 덮는다(Y-17 · 시안 10 rev.8 ②).
 */
export const SETTLEMENT_STATUS_TONE: Record<SettlementStatus, SettlementTone> =
  {
    REVIEWING: "INFO",
    ADJUSTING: "WARNING",
    PAYOUT_SCHEDULED: "INFO",
    PAID: "SUCCESS",
    PAYOUT_FAILED: "DANGER",
  }

/** 상태 칩 순서(시안 10 L3) — 지급 실패는 지급 예정과 지급 완료 사이 · 건이 있을 때만 보인다 */
export const SETTLEMENT_CHIP_ORDER: ReadonlyArray<SettlementStatus> = [
  "REVIEWING",
  "ADJUSTING",
  "PAYOUT_SCHEDULED",
  "PAYOUT_FAILED",
  "PAID",
]

/** 정산 계좌(기본정보 관리 › 정산 탭) — D7 [정산 계좌 확인] · 지급 정보 카드 링크 */
export const BASIC_INFO_SETTLEMENT_PATH = "/basic-info?tab=settlement"

/** 톤 → 배지 색 */
export const TONE_VARIANT: Record<SettlementTone, StatusBadgeVariant> = {
  NEUTRAL: "neutral",
  INFO: "info",
  WARNING: "warning",
  SUCCESS: "success",
  DANGER: "danger",
}

/** 요약 바 「정산 근거」 꼬리 — 시안 문구(서버 `confirmReasonLabel`은 「자동 확정」 같은 이름이라 근거 문장으로 쓴다) */
export const CONFIRM_REASON_TEXT: Record<SettlementConfirmReason, string> = {
  AUTO: "확인 기간 중 요청 없음",
  AGREED: "조정 합의로 확정",
  EXPIRED: "합의 기한 경과 · 원래 금액 확정",
  // 시안에 없다 — 서버 `SettlementConfirmReason.WITHDRAWN` 설명(「조정 요청 철회 · 원래 금액」)을 같은 꼴로
  WITHDRAWN: "조정 요청 철회 · 원래 금액 확정",
}

/** 기-11 — 판매 리워드 산식 표기(rev.4) */
export const REWARD_FORMULA = "확정 거래액 × 리워드율"

/**
 * 13 S6 — 계정 이용 정지로 내 몫 지급이 멈췄을 때(`payoutHold.sanction`) 상태 옆 보조 배지 · 내 분배 행 상태.
 * 정산 상태는 「지급 예정」 그대로다(「보류」는 조정 협의 전용).
 * 어순은 서버 라벨(`PayoutHoldView.label`)과 같다 — BE 5d6789ec(어-29)가 브랜드 · 인플루언서를 「계정 이용 정지 · 지급 정지」로 통일했다.
 */
export const PAYOUT_HOLD_SANCTION_LABEL = "계정 이용 정지 · 지급 정지"

export const SETTLEMENT_SORT_OPTIONS: Array<{
  value: SettlementPartySort
  label: string
}> = [
  { value: "CREATED_DESC", label: "정산 생성일 최신순" },
  { value: "PAYOUT_DESC", label: "실지급액 높은순" },
]

export const SETTLEMENT_PAGE_SIZES = [20, 50] as const

export const SETTLEMENT_INITIAL_PARAMS: SettlementListParams = {
  status: [
    "REVIEWING",
    "ADJUSTING",
    "PAYOUT_SCHEDULED",
    "PAID",
    "PAYOUT_FAILED",
  ],
  keyword: "",
  sort: "CREATED_DESC",
  page: 1,
  size: 20,
}

/** 명세 전체 보기 한 쪽 크기(서버 상한 100) */
export const SETTLEMENT_ITEMS_PAGE_SIZE = 20

/**
 * 증빙 파일(세금계산서 D5 · 현금영수증 D6) — PDF · JPG · PNG 파일 하나 · 10MB(서버 `SettlementEvidenceUploads`
 * · `settlement.tax-invoice-attachment-max-bytes`). 승인번호 입력은 없다(12.09 폐기 · 운영팀이 파일에서 읽는다).
 * 서버는 확장자가 아니라 파일 머리로 형식을 가린다.
 */
export const EVIDENCE_ACCEPT =
  ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
export const EVIDENCE_EXTENSIONS = ["pdf", "jpg", "jpeg", "png"] as const
export const EVIDENCE_FORMAT_LABEL = "PDF · JPG · PNG"
export const EVIDENCE_ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024

/** 원천징수 신고 · 납부 — 12.10 문구(신고 주체는 세무 · 법률 회신 전까지 적지 않는다) */
export const WITHHOLDING_FILING_TEXT = "지급 다음 달 10일 신고 · 납부"

/** 조정 사유 상한 — 서버 `settlement.adjustment.reason-max-length`(설계서 1,000자) */
export const ADJUSTMENT_REASON_MAX_LENGTH = 1000
