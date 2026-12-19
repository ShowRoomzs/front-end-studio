import type { BaseParams } from "@/common/types/page"

/*
  쇼룸 스튜디오 정산 관리(ui-studio-12 rev.4) — 서버 DTO 그대로.

  원본: back-end `api/creator/settlement/dto/CreatorSettlementDto.java`
  · `api/common/settlement/dto/SettlementPartyDto.java` · `SettlementAdjustmentDto.java`
  · enum `domain/settlement/type/*`. 이름 · nullable을 서버와 맞춘다 — 화면 문구로 바꾸는 일은
  컴포넌트가 한다.

  날짜: `LocalDateTime`은 `"…Z"` 문자열(`parseServerDateTime`으로 읽는다), `LocalDate`는 `"YYYY-MM-DD"`.
  비율: 원천징수 · 부가세 율은 소수(0.03 · 0.003 · 0.10), 리워드율은 퍼센트 숫자(12.0)다.

  응답에 **없는 것**(서버가 안 내린다) — 고정 지급비 · PG · 플랫폼 수수료 행 · 브랜드 수취액(분배 행 금액으로만)
  · 반품 · 교환 배송비 블록 · 이력 · 소비자 정보.
*/

/**
 * 정산 상태 칩 4종(시안 L1 · 정산 확인 중 · 조정 협의 · 지급 예정 · 지급 완료).
 */
export const SETTLEMENT_STATUSES = [
  "REVIEWING",
  "ADJUSTING",
  "PAYOUT_SCHEDULED",
  "PAID",
] as const

/**
 * 서버가 내리는 상태 전부 — 시안 칩 4종 + 분배 실패. 분배 실패는 건이 있을 때만 칩으로 보이고,
 * 「전체」(파라미터 없음) 판정에 들어가야 칩을 하나 꺼도 목록에서 빠지지 않는다(12-19 운영 점검).
 */
export const SETTLEMENT_ALL_STATUSES = [
  ...SETTLEMENT_STATUSES,
  "PAYOUT_FAILED",
] as const

/**
 * 서버 `SettlementStatus` 5종 — 「분배 실패」(PAYOUT_FAILED)는 2026-11-10부터 수취자 화면에도 그대로 온다
 * (예전에는 지급 완료로 접었다). 칩은 4종이라 칩에는 없고, 배지 · 상세는 서버 라벨 · 톤 그대로 그린다.
 */
export type SettlementStatus =
  (typeof SETTLEMENT_STATUSES)[number] | "PAYOUT_FAILED"

/** 배지 색 — 서버 enum이 든다(FE 매핑표 없음) */
export type SettlementTone =
  "NEUTRAL" | "INFO" | "WARNING" | "SUCCESS" | "DANGER"

/** 정산 생성일 최신순(기본) · 실지급액 높은순 */
export type SettlementPartySort = "CREATED_DESC" | "PAYOUT_DESC"

/** 화면 상태(URL) — 서버에는 `toListSearchParams`로 바꿔 보낸다 */
export interface SettlementListParams extends BaseParams {
  status: Array<SettlementStatus>
  keyword: string
  sort: SettlementPartySort
}

/** 세무 구분 — 스튜디오는 법인을 받지 않는다(개인 비사업자 · 개인사업자) */
export type CreatorBusinessType = "INDIVIDUAL" | "BUSINESS"

/**
 * 정산 1건의 증빙 유형(12.10 백엔드용 2-2 `evidence_type`) — 정산 확정일에 승인된 사업자 여부 · 과세유형
 * 스냅샷으로 서버가 정한다(화면에서 계산하지 않는다). **서버에 아직 없다**(origin/main 49247d3e) — 없으면
 * 지금처럼 세무 구분으로 가른다(사업자 = 세금계산서 · 비사업자 = 원천징수 · `utils/detail.ts` `evidenceType`).
 * WITHHOLDING = 비사업자 · TAX_INVOICE = 일반 · 간이(세금계산서 발급 가능) · CASH_RECEIPT = 간이(발급 불가)
 */
export type EvidenceType = "WITHHOLDING" | "TAX_INVOICE" | "CASH_RECEIPT"

// ── 목록(2-2) ───────────────────────────────────────

export interface SettlementListItem {
  settlementId: number
  settlementNumber: string
  groupBuyId: number
  groupBuyTitle: string
  brandName: string
  periodStartAt: string
  periodEndAt: string
  confirmedSalesAmount: number
  /** 「15%」 · 상품마다 다르면 「상품별」 · 명세 행이 없으면 null */
  rewardRateLabel: string | null
  rewardAmount: number
  /**
   * 지급 후 환불 리워드 차감 — 2026-12-04 폐지(12-03_1 G)로 새 정산은 항상 0. 화면에 그리지 않고 부가세 포함 판정에만 쓴다
   */
  rewardClawbackAmount: number
  withholdingAmount: number
  creatorVatAmount: number
  /** 실지급액 */
  creatorPayoutAmount: number
  status: SettlementStatus
  statusLabel: string
  statusTone: SettlementTone
  /** 내 행의 지급 예정일 · 지급일 — 확인 중 · 협의 · 보류 · 실패면 null */
  payoutDate: string | null
  payoutDateKind: "SCHEDULED" | "PAID" | null
  /**
   * 내 지급 행 보류 이유 — 상태는 「지급 예정」 그대로 · `sanction`이면 보조 배지
   * 「계정 이용 정지 · 지급 정지」(13 S6 · 어순은 BE 5d6789ec). 보류가 아니면 null
   */
  payoutHold: PayoutHoldView | null
}

/**
 * 내 지급 행 보류 이유(1017 설계서 8-8 · `api/common/settlement/dto/PayoutHoldView.java`).
 * 정산 상태 라벨은 바꾸지 않고 이 보조 정보로 보인다 — 「보류」는 조정 협의 전용이다.
 */
export interface PayoutHoldView {
  /** `PayoutBlockReason` 코드 — 「BRAND_SUSPENDED」 · 「CREATOR_SUSPENDED」 · 「TAX_INVOICE_UNVERIFIED」 등 */
  reason: string
  /** 「계정 이용 정지 · 지급 정지」(BE 58 6-8 · 어순 BE 5d6789ec) */
  label: string
  /** 지급일 문구 — 「정지 해제 다음 영업일 지급」 · 「발행 확인 후 + 3영업일」(서버 문장) */
  scheduleLabel: string
  /** 원래 지급 예정일(LocalDate) — 「원래 2026.09.09」 · 사업자 확인 전이면 null */
  originalDueDate: string | null
  /** 계정 이용 정지로 인한 보류인가 — 보조 배지는 이때만 */
  sanction: boolean
}

// ── 요약(2-3) ───────────────────────────────────────

/** KPI 칸 — 건수 0이면 amount = null(「0원은 실적처럼 읽힌다」 · 「—」) */
export interface SettlementKpi {
  amount: number | null
  count: number
}

export interface SettlementScheduledKpi extends SettlementKpi {
  /** 가장 가까운 지급 예정일(보류 건 제외) */
  nearestDate: string | null
}

export interface SettlementReviewingKpi {
  count: number
  /** 요청 가능 창이 열린 정산 중 가장 빠른 확인 마감 */
  nearestDueAt: string | null
}

export type SettlementStatusCounts = Record<SettlementStatus, number>

/** 인플루언서 전체 기준 — 검색어 · 상태 칩과 무관 */
export interface SettlementSummary {
  /** 누적 수령 — 내 행 PAID · 실지급액 */
  totalPaid: SettlementKpi
  /** 지급 예정 — 내 행 SCHEDULED · BLOCKED */
  payoutScheduled: SettlementScheduledKpi
  reviewing: SettlementReviewingKpi
  adjusting: { count: number }
  statusCounts: SettlementStatusCounts
  /** GNB 배지 = 요청 가능 창이 열린 정산 확인 중 + 세금계산서 입력 대기 · 반려 */
  attentionCount: number
  /** `TAX_INVOICE_UNVERIFIED`면 지급 예정 중 세금계산서 확인 전이라 보류된 건이 있다 · 없으면 null */
  payoutCondition: string | null
}

// ── 상세(2-4) ───────────────────────────────────────

export interface SettlementHeader {
  settlementId: number
  settlementNumber: string
  groupBuyId: number
  groupBuyTitle: string
  brandName: string
  marketId: number
  periodStartAt: string
  periodEndAt: string
  status: SettlementStatus
  statusLabel: string
  statusTone: SettlementTone
  /** 정산 생성 시점의 세무 구분 스냅샷 */
  creatorBusinessType: CreatorBusinessType
  taxInvoiceRequired: boolean
  /** 12.10 증빙 유형 — 서버에 아직 없다(없으면 세무 구분으로 가른다) */
  evidenceType?: EvidenceType | null
  /** 내 지급 행 보류 이유 — 지급 예정일 「정지 해제 다음 영업일 · 원래 09.09」 */
  payoutHold: PayoutHoldView | null
}

/** 확정 사유 — 자동 확정 · 합의 확정 · 기한 만료 확정 · 철회 확정 */
export type SettlementConfirmReason =
  "AUTO" | "AGREED" | "EXPIRED" | "WITHDRAWN"

export interface SettlementTimeline {
  createdAt: string
  ordersClosedAt: string
  reviewDueAt: string
  confirmedAt: string | null
  confirmReason: SettlementConfirmReason | null
  confirmReasonLabel: string | null
  /** 내 행 지급 예정일 — 사업자 발행 전 · 확인 중 · 협의면 null */
  payoutDueDate: string | null
  /** 「자동 확정 08.28 + 3영업일」 · 「발행 확인 후 + 3영업일」 등 — 서버 문장 */
  payoutDueNote: string | null
  paidAt: string | null
}

/** 정산 확인 중에서만 */
export interface SettlementReview {
  canRequestAdjustment: boolean
  requestDeadlineAt: string
  /** 조정 상한 — 「조정 후 브랜드 수취액 ≥ 0」 · 10원 절사 */
  maxRewardAmount: number
}

export interface AmountCount {
  amount: number
  count: number
}

export interface ProductRate {
  productName: string
  /** 퍼센트(12.0) */
  rate: number
}

/** 분해 — 브랜드 축 상단(확정 거래액까지) + 인플루언서 축 */
export interface SettlementBreakdown {
  grossOrderAmount: number
  cancel: AmountCount
  return: AmountCount
  deliveryException: AmountCount
  confirmedSalesAmount: number
  rewardRateLabel: string | null
  /** 「상품별」일 때 주석 */
  rewardRates: Array<ProductRate>
  /** 합의로 바뀌면 rewardAmount와 다르다 */
  originalRewardAmount: number
  rewardAmount: number
  /** 리워드 차감 폐지(2026-12-04) 뒤로 항상 0 — 그리지 않는다 */
  rewardClawbackAmount: number
  /** = 판매 리워드 − 차감(폐지 뒤 = 판매 리워드) — 부가세 포함 정산 판정(실지급액과 비교)에 쓴다 */
  rewardAfterClawback: number
  /** 소수(0.03) */
  withholdingIncomeRate: number
  /** 소수(0.003) */
  withholdingLocalRate: number
  /** 소득세 + 지방소득세(각각 원 단위 내림 후 합산) */
  withholdingAmount: number
  /**
   * 12.10 원천징수 분리(백엔드용 2-2 `income_tax` · `local_tax`) — **응답에 아직 없다**. 서버는 이미 따로
   * 계산해 합만 내린다(`SettlementCalculator` — 각각 내림). 없으면 `utils/detail.ts` `withholdingSplit`이
   * 같은 식으로 나눈다(소득세 = 내림(기준 × 소득세율) · 지방소득세 = 합 − 소득세).
   */
  incomeTax?: number
  localTax?: number
  /** 소수(0.10) */
  creatorVatRate: number
  creatorVatAmount: number
  creatorPayoutAmount: number
}

export type SettlementPayee = "BRAND" | "CREATOR" | "PLATFORM"

/**
 * 수취자별 지급 상태. 스튜디오에서는 내 행 실패만 FAILED(「지급 확인 중」)로 오고 브랜드 행 실패는
 * SCHEDULED로 접힌다.
 */
export type PayoutStatus =
  | "WAITING"
  | "HELD"
  | "BLOCKED"
  | "SCHEDULED"
  | "REQUESTED"
  | "PAID"
  | "FAILED"
  | "NOT_APPLICABLE"

export interface SettlementPayoutRow {
  payee: SettlementPayee
  /** 「인플루언서」 · 「브랜드」 · 「플랫폼」 */
  payeeLabel: string
  name: string
  amount: number
  /** 내 행 = 「리워드 282,000 − 원천징수 9,306(3.3%)」 · 플랫폼 = 「플랫폼 신고 · 납부」 */
  note: string | null
  status: PayoutStatus
  /** 「10.12 지급 예정」 · 「보류 중」 · 「발행 필요」 */
  statusLabel: string
  date: string | null
  /** [내 행] 보류 이유 — 남의 행은 null */
  hold: PayoutHoldView | null
}

export interface SettlementPayouts {
  /** 확정 전(REVIEWING · ADJUSTING)이면 true — 금액만 보이고 상태는 「확인 기간 후 지급」 · 「보류 중」 */
  shownAfterConfirm: boolean
  /** 인플루언서(내 행) 첫 행 · 브랜드 · 플랫폼 */
  rows: Array<SettlementPayoutRow>
}

/** 내 계좌 · 뒤 6자리 */
export interface SettlementPayment {
  bankName: string | null
  accountNumberMasked: string | null
  accountHolder: string | null
  dueDate: string | null
  dueNote: string | null
  paidAt: string | null
  /** 내 행 PAID일 때만 */
  pgReference: string | null
}

export type SettlementParty = "SELLER" | "CREATOR"

export type AdjustmentStatus = "OPEN" | "AGREED" | "EXPIRED" | "WITHDRAWN"

/** 뷰어(나) 기준 차례 */
export type AdjustmentTurn = "MY_TURN" | "THEIR_TURN" | "OPEN_FLOOR" | "CLOSED"

export type AdjustmentProposalStatus =
  "PENDING" | "ACCEPTED" | "REJECTED" | "COUNTERED" | "CLOSED"

export interface SettlementAdjustmentProposal {
  seq: number
  proposerType: SettlementParty
  /** 내가 낸 제안인가 */
  mine: boolean
  rewardAmount: number
  reason: string | null
  status: AdjustmentProposalStatus
  proposedAt: string
  respondedAt: string | null
}

/** 조정 내역 — 협의가 열린 뒤 항상(종결 뒤에도 이력으로) · 없으면 null */
export interface SettlementAdjustmentBlock {
  adjustmentId: number
  /** 3자 이슈 스레드 */
  threadId: number
  status: AdjustmentStatus
  statusLabel: string
  /** 처음 요청한 쪽 */
  requesterType: SettlementParty
  openedAt: string
  /** 합의 기한 — 개설 + 10영업일 23:59:59 */
  deadlineAt: string
  /** D-N — 종결 뒤 null */
  remainingBusinessDays: number | null
  originalRewardAmount: number
  maxRewardAmount: number
  agreedRewardAmount: number | null
  finalRewardAmount: number | null
  myLatestAmount: number | null
  counterpartLatestAmount: number | null
  counterpartLatestAt: string | null
  turn: AdjustmentTurn
  turnLabel: string
  turnTone: SettlementTone
  /** seq 오름차순 전량 */
  proposals: Array<SettlementAdjustmentProposal>
}

/** 비사업자만 */
export interface SettlementWithholding {
  receiptIssuer: string
  amount: number
  /** 지급 완료 ∧ 원천징수영수증 생성 완료 */
  receiptAvailable: boolean
  /** 「징수 예정액」 · 「징수액」 */
  receiptLabel: string
}

/** 세금계산서 카드 4상태 — 발행 필요 · 확인 중 · 반려 · 확인 완료 */
export type TaxInvoiceCardStatus =
  "PENDING_INPUT" | "SUBMITTED" | "REJECTED" | "VERIFIED"

export type TaxInvoiceRejectReason =
  "AMOUNT_MISMATCH" | "RECIPIENT_MISMATCH" | "NOT_FOUND"

/**
 * 공급받는자 — 서버는 아직 운영사(`company.*` 설정 · 기-35)를 내린다. 시안 rev.5(2026-12-08 세무 처리 구조
 * v1.0)는 공구를 진행한 브랜드다 — 서버가 바꾸면 값만 바뀐다. 업태 필드는 응답에 없다.
 */
export interface TaxInvoiceSupplier {
  /** 빈 값은 서버가 null로 내린다(`blankToNull`) */
  name: string | null
  representative: string | null
  registrationNumber: string | null
  address: string | null
  /** 세금계산서 수신 — 설정 전이면 null · 화면은 「—」 */
  taxEmail: string | null
}

/** 사업자 ∧ 확정 후만 */
export interface SettlementTaxInvoice {
  cardStatus: TaxInvoiceCardStatus
  supplier: TaxInvoiceSupplier
  supplyAmount: number
  vatAmount: number
  totalAmount: number
  approvalNumber: string | null
  submittedAt: string | null
  attachmentName: string | null
  rejectReason: TaxInvoiceRejectReason | null
  rejectReasonLabel: string | null
  rejectedAt: string | null
  verifiedAt: string | null
}

// ── 현금영수증(12.10 · 간이과세자 세금계산서 발급 불가 · 시안 D6 ~ D6c) ──

/** 12.10 백엔드용 2-2 — 제출 전 → 확인 대기 → 확인 / 반려(→ 다시 제출) */
export type CashReceiptStatus =
  "REQUIRED" | "SUBMITTED" | "CONFIRMED" | "REJECTED"

/** 확인 주체(`confirmed_by`) — 브랜드가 확인 / 기한(제출 후 2영업일)이 지나 자동 확인 */
export type CashReceiptConfirmedBy = "BRAND" | "AUTO"

/**
 * 현금영수증 블록 — **서버에 아직 없다**(origin/main 49247d3e · 이름은 12.10 백엔드용 문서 기준 camelCase).
 * 개발 서버만 `?mock=d6 | d6a | d6b | d6c | d6c-auto` 목업으로 채운다(`services/settlement.mock.ts`).
 * 공급받는자는 공구를 진행한 브랜드(사업자등록번호 · 상호)이고, 금액은 부가세 구분 없이 리워드 전액 한 값이다.
 */
export interface SettlementCashReceipt {
  status: CashReceiptStatus
  /** 공급받는자 상호(브랜드) */
  recipientName: string | null
  /** 공급받는자 사업자등록번호(브랜드) */
  recipientRegistrationNumber: string | null
  /** 발급 금액 = 리워드 전액(부가세 구분 없음) */
  amount: number
  attachmentName: string | null
  submittedAt: string | null
  /** 자동 확인 예정일(LocalDate) — 서버가 영업일(주말 · 공휴일 제외) 2일로 계산해 내린다 */
  autoConfirmDueDate: string | null
  confirmedBy: CashReceiptConfirmedBy | null
  confirmedAt: string | null
  /** 브랜드가 적은 반려 사유 */
  rejectReason: string | null
  rejectedAt: string | null
}

/** 명세 「상태」 열 */
export type SettlementItemStatus =
  | "CONFIRMED"
  | "PARTIAL_RETURNED"
  | "RETURNED"
  | "CANCELLED"
  | "DELIVERY_EXCEPTION"

/** 명세 행 — 소비자 열 없음 */
export interface SettlementItem {
  orderNumber: string
  productName: string
  optionName: string | null
  quantity: number
  settledQuantity: number
  paidAmount: number
  status: SettlementItemStatus
  statusLabel: string
  settledAmount: number
  /** 퍼센트 */
  rewardRate: number
  /** 내 리워드 */
  rewardAmount: number
}

export interface SettlementItems {
  /** 미리보기 5건 · 주문번호 내림차순 */
  preview: Array<SettlementItem>
  totalCount: number
  /** 확정 후만 */
  downloadAvailable: boolean
}

/**
 * 응답의 `clawbacks`(차감 반영 · D3)는 타입에 두지 않는다 — 지급 후 환불 리워드 차감이 폐지됐고(2026-12-04 ·
 * 시안 rev.5 ⑥) 화면에 그리지 않는다.
 */
export interface SettlementDetail {
  settlement: SettlementHeader
  timeline: SettlementTimeline
  review: SettlementReview | null
  breakdown: SettlementBreakdown
  payouts: SettlementPayouts
  /** 계좌가 없으면 null */
  payment: SettlementPayment | null
  adjustment: SettlementAdjustmentBlock | null
  /** 비사업자만 · 사업자 null */
  withholding: SettlementWithholding | null
  /** 사업자 ∧ 확정 후만 · 그 전 null */
  taxInvoice: SettlementTaxInvoice | null
  /** 12.10 간이(발급 불가) ∧ 확정 후만 — 서버에 아직 없다 */
  cashReceipt?: SettlementCashReceipt | null
  items: SettlementItems
}

// ── 세금계산서 제출(3-1) ────────────────────────────

/**
 * 세금계산서 파일 제출(시안 D5 · rev.5) — 승인번호 입력은 폐기됐다. 운영팀이 파일의 승인번호 · 작성일자 ·
 * 공급가액으로 홈택스에서 조회한다. multipart `attachment` 하나만 보낸다(`approvalNumber`는 보내지 않는다).
 */
export interface TaxInvoiceSubmitBody {
  /** PDF · 10MB(서버가 JPG · PNG를 받으면 시안대로 넓힌다) */
  attachment: File
  /** 서버가 아직 필수로 받는다 — 24자리(8-8-8) */
  approvalNumber: string
}

/** 현금영수증 파일 제출(시안 D6 · D6b) — 승인번호 없이 파일 하나(PDF · JPG · PNG · 10MB) · 서버 API 없음 */
export interface CashReceiptSubmitBody {
  attachment: File
}

export interface TaxInvoiceSubmitResponse {
  settlementId: number
  taxInvoice: SettlementTaxInvoice
}

// ── 조정 요청(이슈 스레드 설계서 3-2 · 3-3) ──────────

/** 정산 포트의 계산값 — 전 항목 절사 */
export interface AdjustmentAmounts {
  rewardAmount: number
  rewardVatAmount: number
  withholdingAmount: number
  /** 인플루언서 실지급 */
  creatorNetAmount: number
  /** 브랜드 수취액 */
  brandPayoutAmount: number
}

export interface AdjustmentPreviewResponse {
  settlementId: number
  settlementNumber: string
  /** 확인 기간 안 ∧ 협의 없음 — false면 버튼 비활성(에러 문구 없이) */
  canRequest: boolean
  cannotRequestReason: "REVIEW_CLOSED" | "ALREADY_ADJUSTING" | null
  reviewEndsAt: string
  originalRewardAmount: number
  maxRewardAmount: number
  input: { rewardAmount: number } | null
  /** 입력 금액의 자동 계산 — 입력이 없거나 범위 밖이면 null */
  preview: AdjustmentAmounts | null
  original: AdjustmentAmounts
  /** 0 ≤ 입력 ≤ 상한 — 입력이 없으면 null */
  inRange: boolean | null
}

export interface AdjustmentRequestBody {
  /** 요청 리워드(공급가) */
  rewardAmount: number
  /** 필수 · 1,000자 */
  reason: string
}

export interface AdjustmentRequestResponse {
  adjustmentId: number
  /** 자동 개설된 3자 이슈 스레드 */
  threadId: number
  proposalId: number
  deadlineAt: string
}

/** `GET /creator/profile`에서 세무 구분만 읽는다(목록 응답에 없다) */
export interface CreatorProfileTaxInfo {
  businessType: CreatorBusinessType | null
}
