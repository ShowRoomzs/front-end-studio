import type { TaxType } from "@/common/constants/taxType"
import type { BaseParams } from "@/common/types/page"

/*
  쇼룸 스튜디오 정산 관리(ui-studio-12 rev.4) — 서버 DTO 그대로.

  원본: back-end `api/creator/settlement/dto/CreatorSettlementDto.java`
  · `api/common/settlement/dto/SettlementPartyDto.java` · `SettlementAdjustmentDto.java`
  · enum `domain/settlement/type/*`. 이름 · nullable을 서버와 맞춘다 — 화면 문구로 바꾸는 일은
  컴포넌트가 한다.

  날짜: `LocalDateTime`은 `"…Z"` 문자열(`parseServerDateTime`으로 읽는다), `LocalDate`는 `"YYYY-MM-DD"`.
  비율: 원천징수 · 부가세 율은 소수(0.03 · 0.003 · 0.10), 리워드율은 퍼센트 숫자(12.0)다.

  응답에 **없는 것**(서버가 안 내린다) — 원고료(고정 지급) · PG · 플랫폼 수수료 행 · 브랜드 수취액 · 브랜드 몫
  · 결제 수수료(지급 경로 브랜드 · 플랫폼 행 금액 null) · 조정 상한 · 정산 후 환불 차감(개편정리 12-09 2-2)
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
 * 서버가 내리는 상태 전부 — 시안 칩 4종 + 지급 실패(L3). 지급 실패는 건이 있을 때만 칩으로 보이고,
 * 「전체」(파라미터 없음) 판정에 들어가야 칩을 하나 꺼도 목록에서 빠지지 않는다(12-19 운영 점검).
 */
export const SETTLEMENT_ALL_STATUSES = [
  ...SETTLEMENT_STATUSES,
  "PAYOUT_FAILED",
] as const

/**
 * 서버 `SettlementStatus` 5종. 확정 뒤에는 **내 몫 지급 결과** 기준이다(서버 `SettlementPartyViews.viewerStatus` ·
 * 61 5-2 · Z-8 ③) — 브랜드 몫만 실패하면 PAID, 내 몫이 실패하면 PAYOUT_FAILED(라벨 「지급 실패」 · 서버 `partyLabel`).
 * 목록 · 상세 · 상태 칩 숫자가 같은 규칙이라 화면이 다시 판정하지 않는다.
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
 * 정산 1건의 증빙 유형(서버 `SettlementEvidenceType` · 12.10 백엔드용 2-2) — 정산 확정일에 승인된 사업자 여부 ·
 * 과세유형 스냅샷으로 서버가 정한다(확정 전은 잠정값 · 화면에서 계산하지 않는다).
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
  confirmedSalesAmount: number
  rewardAmount: number
  creatorVatAmount: number
  /** 실지급액 */
  creatorPayoutAmount: number
  status: SettlementStatus
  statusLabel: string
  statusTone: SettlementTone
  /** 내 행의 지급 예정일 · 지급일 — 확인 중 · 협의 · 보류 · 실패면 null */
  payoutDate: string | null
  /** SCHEDULED 「09.09 예정」 · PAID 「09.02」 · RETRY 내 몫 지급 실패 「재지급 예정」(payoutDate null · Z-8 ①) */
  payoutDateKind: "SCHEDULED" | "PAID" | "RETRY" | null
  /**
   * 내 지급 행 보류 이유 — 상태는 「지급 예정」 그대로 · `sanction`이면 보조 배지
   * 「계정 이용 정지 · 지급 정지」(13 S6 · 어순은 BE 5d6789ec). 보류가 아니면 null
   */
  payoutHold: PayoutHoldView | null
  /**
   * 현금영수증(1222 S-4 · 시안 10 rev.11 L4) — 서버 `SettlementPartyDto.CashReceiptSummary`. 현금영수증 정산이 아니거나
   * 내 몫 지급 전이면 null(옛 규칙으로 확정 때 만들어져 아직 요청 전인 문서도 서버가 뺀다)
   */
  cashReceipt: SettlementListCashReceipt | null
}

/** 목록 행의 현금영수증(서버 `SettlementCashReceiptSummary`) — 「지급(예정)일」 칸에 쓴다 · 정산 상태는 「지급 완료」 그대로 */
export interface SettlementListCashReceipt {
  /** 요청서의 「REQUIRED」 = PENDING_INPUT(아직 올리지 않음) · SUBMITTED(브랜드 확인 대기) · REJECTED · VERIFIED */
  status: EvidenceCardStatus
  /** 제출 기한(LocalDate) = 내 몫 입금일 + 5일(달력) — 올린 뒤에도 값은 남는다 */
  submitDueDate: string | null
  /** 미제출(기한 지남 ∧ 한 번도 올리지 않음) — PENDING_INPUT일 때만 true · 반려는 기한이 지나도 false */
  submitOverdue: boolean
  /** 브랜드 확인 기한 = 자동 확인 시각 — SUBMITTED일 때만 */
  autoConfirmAt: string | null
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
  /** 가장 가까운 지급 예정일(보류 · 실패 건 제외) */
  nearestDate: string | null
  /** 그중 지급 실패 · 재지급 예정 건수 */
  retryCount: number
}

export interface SettlementReviewingKpi {
  count: number
  /** 요청 가능 창이 열린 정산 중 가장 빠른 확인 마감 */
  nearestDueAt: string | null
}

/** 서버는 5키를 다 준다(지급 실패 포함 · 0도 키가 있다 · 내 몫 지급 결과 기준) */
export type SettlementStatusCounts = Record<SettlementStatus, number>

/** 인플루언서 전체 기준 — 검색어 · 상태 칩과 무관 */
export interface SettlementSummary {
  /** 누적 수령 — 내 행 PAID · 실지급액 */
  totalPaid: SettlementKpi
  /** 지급 예정 — 내 행 SCHEDULED · BLOCKED + 지급 실패(재지급 예정) */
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
  /** 과세유형 — 사업자만 · 비사업자 · 12.10 이전 사업자는 null */
  creatorTaxType: TaxType | null
  /** 증빙 유형 — 확정 전은 잠정값 · 확정일 기준으로 다시 정해진다 */
  evidenceType: EvidenceType
  /** 「원천징수」 · 「세금계산서」 · 「현금영수증」 */
  evidenceTypeLabel: string
  /** 증빙 = 세금계산서 */
  taxInvoiceRequired: boolean
  /** 증빙 = 현금영수증 */
  cashReceiptRequired: boolean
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

/**
 * 지급 예정일 기준(서버 `SettlementPartyDto.PayoutForecast.basis` · 61 5-3) — 자동 확정일 · 합의로 확정된 날 ·
 * 확정된 날(기한 만료 · 철회) · 발행 확인일 · 현금영수증 확인일(폐기 — 옛 규칙으로 보류된 건만)
 */
export type PayoutDueBasis =
  | "AUTO_CONFIRMED"
  | "AGREED"
  | "CONFIRMED"
  | "TAX_INVOICE_VERIFIED"
  | "CASH_RECEIPT_CONFIRMED"

/** 지급 예정일 + 기준 문장(서버 `PayoutForecast` · Z-11 · AA-10) — 「2026.10.12 · 자동 확정일 + 3영업일」 */
export interface PayoutForecast {
  /** 지급 예정일(LocalDate) — 확인 중이면 자동 확정일 + N영업일로 미리 계산 · 협의 · 증빙 확인 전은 null */
  date: string | null
  basis: PayoutDueBasis | (string & {})
  /** 「자동 확정일 + 3영업일」 — 서버 문장 */
  sentence: string
}

/** 내 몫 지급 실패(서버 `SettlementPartyDto.PayoutFailure` · 61 5-2 · Y-14 · Z-8) — 내 지급 행이 실패일 때만 */
export interface PayoutFailure {
  /** 입금이 돌아온 시각 — 「MM.DD 입금이 은행에서 돌아왔어요」 */
  failedAt: string
  /** 보내지 못한 금액 */
  amount: number
  /** ACCOUNT_HOLDER_MISMATCH · ACCOUNT_UNAVAILABLE · OTHER */
  reasonCode: string
  /** 「예금주와 계좌가 맞지 않음」 · 「계좌를 사용할 수 없음」 · 「은행에서 입금이 돌아옴」 */
  reasonLabel: string
}

/** 정산 확인 중에서만 */
export interface SettlementReview {
  canRequestAdjustment: boolean
  requestDeadlineAt: string
}

export interface AmountCount {
  amount: number
  count: number
}

export interface ProductRate {
  productName: string
  /** 퍼센트(12.0) — 12.31 뒤 1개당 금액으로 서명한 계약은 null일 수 있다 */
  rate: number | null
}

/** 1개당 리워드 × 확정 수량 한 줄(12.31 · AK-115) */
export interface SettlementUnitReward {
  productName: string
  /** 옵션마다 금액이 다를 때 · 기본 옵션이면 null */
  optionName?: string | null
  unitReward: number
  quantity: number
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
  /** 1개당 금액으로 서명한 계약의 정산만 — 옛 서버에는 없다 */
  unitRewards?: Array<SettlementUnitReward>
  /** 합의로 바뀌면 rewardAmount와 다르다 */
  originalRewardAmount: number
  rewardAmount: number
  /** 소수(0.03) */
  withholdingIncomeRate: number
  /** 소수(0.003) */
  withholdingLocalRate: number
  /** 원천징수 합계 = 소득세 + 지방소득세 */
  withholdingAmount: number
  /** 원천징수 소득세 = 내림(리워드 × 3%) — 12.10 분리 저장 */
  withholdingIncomeAmount: number
  /** 원천징수 지방소득세 = 내림(리워드 × 0.3%) */
  withholdingLocalAmount: number
  /** 소수(0.10) */
  creatorVatRate: number
  creatorVatAmount: number
  creatorPayoutAmount: number
}

export type SettlementPayee = "BRAND" | "CREATOR" | "PLATFORM"

/**
 * 수취자별 지급 상태. 실패는 누구 행이든 그대로 FAILED(「지급 실패 · 재지급 예정」)로 온다(서버 2026-11-10) —
 * 그래서 화면 상태는 내 행(CREATOR)으로 다시 판정한다(Z-8 ③).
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
  /** 내 행만 — 브랜드 몫 · 결제 수수료(브랜드 · 플랫폼 행)는 null */
  amount: number | null
  /** 내 행 = 「리워드 282,000 − 소득세 8,460 − 지방소득세 846」 · 플랫폼 = 「플랫폼 신고 · 납부」 */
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
  /** 제안 상한 — 브랜드만 · 스튜디오는 null(12-09 · 상한 검증은 서버) */
  maxRewardAmount: number | null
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
  /** 영수증 발급(위임 처리) — 「SHOWROOMZ」 */
  receiptIssuer: string
  /** 원천징수의무자 — 「BRAND」(소득세법 127조②) */
  withholdingAgent: string | null
  /** 「브랜드」 */
  withholdingAgentLabel: string | null
  /** 소득세 + 지방소득세 */
  amount: number
  /** 소득세 3% */
  incomeTaxAmount: number
  /** 지방소득세 0.3% */
  localTaxAmount: number
  /** 지급 완료 ∧ 원천징수영수증 생성 완료 */
  receiptAvailable: boolean
  /** 「징수 예정액」 · 「징수액」 */
  receiptLabel: string
}

/**
 * 증빙 카드 4상태(세금계산서 · 현금영수증 같은 값) — 발행 · 발급 필요(PENDING_INPUT) · 확인 중(SUBMITTED)
 * · 반려(REJECTED) · 승인 · 확인 완료(VERIFIED). 세금계산서는 운영팀, 현금영수증은 브랜드가 확인한다.
 * 서버 확정 값이다(`CreatorSettlementDto` 세금계산서 · 현금영수증 `cardStatus`) — 다른 값을 대비한 갈래를 두지 않는다.
 */
export type EvidenceCardStatus =
  "PENDING_INPUT" | "SUBMITTED" | "REJECTED" | "VERIFIED"

/**
 * 공급받는자 · 발급 대상 = 공구를 진행한 브랜드의 사업자등록 정보(서버 `BrandTaxInvoiceRecipient` · 현재 가입
 * 정보). 빈 값은 서버가 null로 내린다.
 */
export interface EvidenceRecipient {
  /** 상호 — 없으면 마켓명 */
  name: string | null
  representative: string | null
  registrationNumber: string | null
  /** 사업장 주소(기본 + 상세) */
  address: string | null
  /** 업태 */
  businessCondition: string | null
  /** 세금계산서 수신 이메일 */
  taxEmail: string | null
}

/** 증빙 파일 형식 — 서버가 파일 머리로 판정한다 */
export type EvidenceContentType = "application/pdf" | "image/jpeg" | "image/png"

/** 세금계산서(증빙 = 세금계산서) ∧ 확정 후만 · 문서 행이 없으면(0원 리워드) null */
export interface SettlementTaxInvoice {
  cardStatus: EvidenceCardStatus
  /** 공급받는자 = 공구 브랜드 */
  recipient: EvidenceRecipient
  /** 품목 — 「공동구매 리워드 (공동구매명)」 */
  itemName: string
  /** 공급가액 = 리워드 ÷ 1.1(원 미만 절사) */
  supplyAmount: number
  /** 세액 = 리워드 − 공급가액 */
  vatAmount: number
  /** 합계 = 리워드 */
  totalAmount: number
  submittedAt: string | null
  /** 제출한 파일 이름 — 없으면 [세금계산서 파일]을 그리지 않는다 */
  attachmentName: string | null
  attachmentContentType: EvidenceContentType | null
  /** 반려 사유(운영팀 입력 텍스트) */
  rejectReason: string | null
  rejectedAt: string | null
  /** 승인 시각 */
  verifiedAt: string | null
}

// ── 현금영수증(12.10 · 간이과세자 세금계산서 발급 불가 · 시안 D6 ~ D6c) ──

/** 확인 주체 — 브랜드가 확인 / 기한(제출 후 2영업일 끝)이 지나 자동 확인 */
export type CashReceiptConfirmedBy = "BRAND" | "AUTO"

/**
 * 현금영수증(증빙 = 현금영수증) ∧ 문서 행이 있을 때만 · 없으면 null. 문서는 **내 몫 지급 완료 때** 서버가 만든다
 * (1220 S-1 ~ S-3 · 12-23 배포) — 지급 전에는 없고, 그때 제출은 409 `SETTLEMENT_TAX_INVOICE_NOT_OPEN`이다. 옛 규칙
 * (확정 때 생성)으로 만들어진 문서만 지급 전에도 보인다. 발급 대상은 공구 브랜드(사업자등록번호 · 상호) · 용도
 * 지출증빙용 · 금액은 부가세 구분 없이 리워드 전액 한 값이다.
 */
export interface SettlementCashReceipt {
  cardStatus: EvidenceCardStatus
  /** 발급 대상 = 공구 브랜드 */
  recipient: EvidenceRecipient
  /** 「지출증빙용」 */
  purpose: string
  /** 금액 = 리워드 전액(부가세 구분 없음) */
  amount: number
  submittedAt: string | null
  attachmentName: string | null
  attachmentContentType: EvidenceContentType | null
  /** 자동 확인 예정 시각 = 제출일 + 2영업일 끝(주말 · 공휴일 제외) — 확인 중일 때만 */
  autoConfirmAt: string | null
  /** 브랜드가 적은 반려 사유 */
  rejectReason: string | null
  rejectedAt: string | null
  /** 확인 시각 */
  confirmedAt: string | null
  confirmedBy: CashReceiptConfirmedBy | null
  /** 「브랜드 확인」 · 「자동 확인」 */
  confirmedByLabel: string | null
  /**
   * 제출 기한(LocalDate) = 내 몫 입금일 + 5일(달력 · 입금 다음 날이 1일째 · 1222 S-4 ①) — 지나도 올릴 수 있다.
   * 옛 규칙 문서는 지급 전이면 null. D-day는 화면이 센다
   */
  submitDueDate: string | null
  /** 미제출(PENDING_INPUT ∧ 오늘(KST) > 기한 · S-4 ③) — D6d. 상태값은 PENDING_INPUT 그대로 · 반려는 기한이 지나도 false */
  submitOverdue: boolean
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
  /** 퍼센트 — 1개당 금액으로 서명한 계약은 null */
  rewardRate: number | null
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
  /** 증빙 = 세금계산서 ∧ 확정 후만 · 그 밖 null */
  taxInvoice: SettlementTaxInvoice | null
  /** 증빙 = 현금영수증 ∧ 확정 후만 · 그 밖 null */
  cashReceipt: SettlementCashReceipt | null
  items: SettlementItems
  /** 내 몫 지급 실패 — 내 행이 실패일 때만 · 그 밖 null */
  payoutFailure: PayoutFailure | null
  /** 지급 예정일 · 기준 문장 — 지급 완료 · 실패 · 지급 대상 아님이면 null */
  payoutForecast: PayoutForecast | null
}

// ── 증빙 제출(3-1 · 12.09 · 12.10) ───────────────────

/**
 * 세금계산서 · 현금영수증 파일 제출 — multipart `attachment` 파일 하나(PDF · JPG · PNG · 10MB). 승인번호 입력은
 * 폐기됐다(12.09 — 운영팀이 파일에서 읽는다).
 */
export interface EvidenceSubmitBody {
  attachment: File
}

export interface TaxInvoiceSubmitResponse {
  settlementId: number
  taxInvoice: SettlementTaxInvoice
}

export interface CashReceiptSubmitResponse {
  settlementId: number
  cashReceipt: SettlementCashReceipt
}

// ── 조정 요청(이슈 스레드 설계서 3-2 · 3-3) ──────────

/** 정산 포트의 계산값 — 전 항목 절사 */
export interface AdjustmentAmounts {
  rewardAmount: number
  rewardVatAmount: number
  withholdingAmount: number
  /** 인플루언서 실지급 */
  creatorNetAmount: number
  /** 브랜드 수취액 — 브랜드만 · 스튜디오는 null(12-09) */
  brandPayoutAmount: number | null
}

export interface AdjustmentPreviewResponse {
  settlementId: number
  settlementNumber: string
  /** 확인 기간 안 ∧ 협의 없음 — false면 버튼 비활성(에러 문구 없이) */
  canRequest: boolean
  cannotRequestReason: "REVIEW_CLOSED" | "ALREADY_ADJUSTING" | null
  reviewEndsAt: string
  originalRewardAmount: number
  /** 조정 상한 — 브랜드만 · 스튜디오는 null(12-09 · 상한 검증은 서버 `inRange`) */
  maxRewardAmount: number | null
  input: { rewardAmount: number } | null
  /** 입력 금액의 자동 계산 — 입력이 없거나 범위 밖이면 null */
  preview: AdjustmentAmounts | null
  original: AdjustmentAmounts
  /** 0 ≤ 입력 ≤ 상한(서버가 판정 · 상한 값은 내리지 않는다) — 입력이 없으면 null */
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
