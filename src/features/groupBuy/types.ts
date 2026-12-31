import type {
  SettlementStatus,
  SettlementTone,
} from "@/features/settlement/types"

/*
  공구 관리(쇼룸 스튜디오) — 서버 `/v1/creator/group-buys` 응답을 그대로 옮긴 타입.
  근거: back-end `api/creator/groupbuy/dto/*` · `domain/groupbuy/type/*`.

  파트너 응답과 DTO를 공유하지 않는다(서버 설계) — 최소 물량·비고·소명·상대 메모가 빠져 있다.
  버튼 노출은 서버 permissions가 판정하고 FE는 조건을 복제하지 않는다.
*/

export type GroupBuyTone = "NEUTRAL" | "INFO" | "WARNING" | "SUCCESS" | "DANGER"

export type GroupBuyStatus =
  | "PREPARING"
  | "READY"
  | "IN_PROGRESS"
  | "SUSPENSION_SCHEDULED"
  | "ENDED"
  | "SETTLED"
  | "SUSPENDED"
  /** 계약 해지로 오픈 전 종결(1021 기-05) — 스튜디오 09 시안에 해지 화면은 없다(08 S10 소관) */
  | "TERMINATED"

export type GroupBuyPostStatus =
  | "NOT_WRITTEN"
  | "WRITING"
  | "PENDING_APPROVAL"
  | "REJECTED"
  | "SCHEDULED"
  | "EXPOSED"
  /** 노출 중지 — 운영자 조치(1021 기-08 · 「노출 중지」 · 위험색) */
  | "EXPOSURE_SUSPENDED"
  | "CLOSED"

/** 시안 A1 5탭 — 종료·정산(ENDED)에 정산완료·중단이 함께 든다(서버도 같은 5탭) */
export type CreatorGroupBuyTab =
  "ALL" | "PREPARING" | "READY" | "IN_PROGRESS" | "ENDED"

export type CreatorGroupBuySortType = "START_AT_ASC" | "ACTION_REQUIRED_FIRST"

export type GroupBuyActorType = "SELLER" | "CREATOR" | "ADMIN" | "SYSTEM"

export type GroupBuyCloseType =
  "COMPLETED" | "EARLY_CLOSED" | "SUSPENDED" | "CONTRACT_TERMINATED"

export type ExtensionRejectReason =
  | "NEXT_SCHEDULE_BOOKED"
  | "CONTENT_PLAN_MISMATCH"
  | "TERMS_RENEGOTIATION"
  | "ETC"

export type CreatorSuspensionReason =
  | "PRODUCT_DEFECT"
  | "DELIVERY_FAILURE"
  | "CONSUMER_COMPLAINTS"
  | "BRAND_UNREACHABLE"
  | "PERSONAL_REASON"
  | "ETC"

export type GroupBuyEventType =
  | "CREATED"
  | "STOCK_CONFIRMED"
  | "POST_SUBMITTED"
  | "OPEN_APPROVED"
  | "OPEN_REJECTED"
  | "READY"
  | "OPENED"
  | "POST_HIDDEN"
  | "POST_UNHIDDEN"
  | "EXTENSION_REQUESTED"
  | "EXTENSION_ACCEPTED"
  | "EXTENSION_REJECTED"
  | "EXTENSION_EXPIRED"
  | "EARLY_CLOSE_REQUESTED"
  | "EARLY_CLOSE_REJECTED"
  | "EARLY_CLOSED"
  | "SUSPENSION_REQUESTED"
  | "SUSPENSION_REJECTED"
  | "SUSPENDED"
  | "SUSPENSION_NOTICED"
  | "APPEAL_SUBMITTED"
  | "SUSPENSION_WITHDRAWN"
  | "SUSPENDED_BY_ADMIN"
  | "SUSPENDED_EMERGENCY"
  | "TERMINATED_BY_CONTRACT"
  | "ENDED"
  | "ISSUE_OPENED"
  | "FULFILLMENT_CONFIRMED"
  | "FULFILLMENT_DISPUTED"
  | "FULFILLMENT_AUTO_CONFIRMED"
  | "FULFILLMENT_AGREED"
  | "FULFILLMENT_RESOLVED"
  | "SALES_FINALIZED"
  | "SETTLED"

// ── 목록 ──────────────────────────────────────────────

export interface CreatorGroupBuyListParams {
  tab: CreatorGroupBuyTab
  keyword: string
  sort: CreatorGroupBuySortType
  page: number
  size: number
}

export interface CreatorGroupBuyListItem {
  groupBuyId: number
  groupBuyNumber: string
  title: string
  brandName: string
  itemCount: number
  startAt: string
  endAt: string
  postStatus: GroupBuyPostStatus
  postStatusLabel: string
  postStatusTone: GroupBuyTone
  status: GroupBuyStatus
  statusLabel: string
  statusTone: GroupBuyTone
  actionRequired: boolean
  /** 정지 보류 보조 배지(시안 13 S4 · R2) — 오픈 전 공구만. 옛 배포 응답에는 없다 */
  sanctionHold?: SanctionHoldView | null
}

export interface CreatorGroupBuySummaryResponse {
  tabCounts: Record<CreatorGroupBuyTab, number>
  actionRequiredCount: number
}

// ── 상세 ──────────────────────────────────────────────

export type GateKey = "STOCK_CONFIRMED" | "POST_SUBMITTED" | "OPEN_APPROVED"
export type GateState = "DONE" | "MY_TURN" | "WAITING" | "IN_REVIEW"

/**
 * 정지 보류 보조 배지 — 서버 `api/common/sanction/SanctionHoldView`(1017 설계서 8-4 · 8-5).
 * 공구는 오픈 전(준비중 · 준비완료)에만 붙는다. 상태는 바꾸지 않고 배지만 붙인다.
 */
export interface SanctionHoldView {
  /** MINE(내 계정 이용 정지) · COUNTERPARTY(상대 계정 사정) · ADMIN(어드민 전용) */
  kind: "MINE" | "COUNTERPARTY" | "ADMIN"
  /** 배지 문구 — 「승인 보류 · 계정 이용 정지」 · 「오픈 보류 · 상대 브랜드 사정」 */
  label: string
  /** WARNING(내 정지) · NEUTRAL(상대 사정) */
  tone: GroupBuyTone
  /** 어드민만 — BRAND · CREATOR · BOTH */
  party: string | null
}

export interface GroupBuyHistoryEntry {
  eventType: GroupBuyEventType
  actorType: GroupBuyActorType
  actorDisplayName: string | null
  detail: string | null
  occurredAt: string
}

export interface CreatorGroupBuyDetailResponse {
  groupBuy: {
    groupBuyId: number
    groupBuyNumber: string
    title: string
    status: GroupBuyStatus
    statusLabel: string
    statusTone: GroupBuyTone
    createdAt: string
    readyAt: string | null
    openedAt: string | null
    endedAt: string | null
    closeType: GroupBuyCloseType | null
    closeTypeLabel: string | null
    settledAt: string | null
  }
  timeline: {
    startAt: string
    endAt: string
    originalEndAt: string
    totalDays: number
    elapsedDays: number
    daysUntilStart: number | null
    daysUntilEnd: number | null
    startOverdue: boolean
  }
  brand: { marketId: number; name: string; pairThreadId: number | null }
  contract: {
    contractId: number
    contractNumber: string
    concludedAt: string
    contentDueDate: string | null
  }
  items: Array<{
    productId: number | null
    productName: string
    groupBuyPrice: number | null
    myRewardRate: number | null
    /** 상품(기본 옵션) 개당 리워드 = ⌊공구가 × 리워드율 ÷ 100⌋ — 옵션가가 있는 옵션은 `options[].unitReward`가 정산과 같은 값이다 */
    unitReward: number | null
    /** 옵션별 판매가(공구가 + 옵션가) — 최소 물량은 브랜드 소관이라 오지 않는다 */
    options: Array<{
      variantId: number | null
      variantName: string | null
      salePrice: number | null
      /**
       * 옵션 개당 리워드 = ⌊옵션 판매가 × 리워드율 ÷ 100⌋ — 정산 · 계약서 PDF와 같은 계산(BE 11-15).
       * 옛 서버에는 없다
       */
      unitReward?: number | null
    }>
  }>
  fixedFee: {
    amount: number | null
    trigger: string | null
    triggerLabel: string | null
    displayText: string | null
  }
  payout: {
    fixedFeeAmount: number | null
    salesReward: { amount: number; basis: string } | null
    platformGuaranteed: boolean
    disputeChannel: { threadId: number | null } | null
  } | null
  readiness: {
    gates: Array<{
      key: GateKey
      actorType: GroupBuyActorType
      state: GateState
      tone: GroupBuyTone
      doneAt: string | null
    }>
    registrationDeadline: string | null
    registrationOverdue: boolean
    reviewSlaBusinessDays: number
  } | null
  post: {
    status: GroupBuyPostStatus
    statusLabel: string
    statusTone: GroupBuyTone
    title: string | null
    content: string | null
    disclosureText: string | null
    sellerInfoAutoAttached: boolean
    submittedAt: string | null
    expectedReviewDate: string | null
    reviewedAt: string | null
    openedAt: string | null
    closedAt: string | null
    lastEditedAt: string | null
    rejection: {
      code: string
      detail: string | null
      rejectedAt: string | null
    } | null
    hidden: {
      code: string
      detail: string | null
      hiddenAt: string
      hiddenDays: number
      /** 소명 · 문의를 남길 내 운영팀 채널(B5a · BE 58 5-7) — 채널이 없거나 옛 서버면 null · 없음 */
      operatorChannelThreadId?: number | null
    } | null
  }
  sales: {
    basis: "LIVE" | "PROVISIONAL" | "SETTLED" | "AT_SUSPENSION"
    orderCount: number
    /** 종결 중 구매확정 — B8 「구매확정 308건」. 판매 모듈이 모르면 null */
    purchaseConfirmedCount: number | null
    /** 종결 중 환불(결제 후 취소) — B8 「환불 4건 반영」. 판매 모듈이 모르면 null */
    refundedCount: number | null
    /** `amount` · `myReward`는 back-end feat/add(1226 AK-19)부터 — 옵션가까지 든 서버 계산이라 있으면 그대로 쓴다 */
    itemQuantities: Array<{
      productId: number
      quantity: number
      amount?: number | null
      myReward?: number | null
    }>
    amount: number
    /** Σ ⌊주문 단가(공구가 + 옵션가) × 리워드율⌋ × 수량 — 정산과 같은 계산(BE 11-15) */
    myReward: number
    ordersSinceHidden: number | null
  } | null
  orderClosure: {
    totalCount: number
    closedCount: number
    unclosed: {
      total: number
      awaitingShipment: number | null
      inReturnOrExchange: number | null
    }
  } | null
  extension: {
    status: "PENDING" | "ACCEPTED" | "REJECTED" | "EXPIRED"
    days: number
    reason: string | null
    beforeEndAt: string
    afterEndAt: string
    beforeTotalDays: number
    afterTotalDays: number
    requestedAt: string
    respondDeadlineAt: string | null
    respondedAt: string | null
    responseActorType: GroupBuyActorType | null
    rejectReasonCode: string | null
    rejectReasonLabel: string | null
    rejectMemo: string | null
  } | null
  activeRequest: {
    type: "SUSPEND" | "EARLY_CLOSE"
    requesterType: GroupBuyActorType
    mine: boolean
    reasonCode: string
    reasonLabel: string | null
    memo: string | null
    requestedAt: string
  } | null
  adminSuspension: {
    kind: "NOTICE" | "EMERGENCY"
    reasonClause: string | null
    noticeBody: string
    noticedAt: string
    /** 집행 예정 — 운영자가 고른 시각(UTC 순간) */
    executeScheduledAt: string | null
    businessDaysUntilExecution: number | null
    /**
     * 소명 · 의견 기한 — 브랜드와 같은 기한(1021 기-21). 통지일 +N영업일 23:59:59(KST)를
     * UTC 순간으로 내린다. 새 백엔드 배포 전 응답에는 없다(undefined)
     */
    appealDeadlineAt?: string | null
    /** 의견을 남길 내 운영팀 채널 스레드 — 새 백엔드 배포 전 응답에는 없다 */
    operatorChannelThreadId?: number | null
  } | null
  closure: {
    closeType: GroupBuyCloseType
    endedAt: string
    source: "REQUEST" | "ADMIN_NOTICE" | "ADMIN_EMERGENCY" | null
    requester: {
      type: GroupBuyActorType
      mine: boolean
      name: string
      reasonCode: string
      reasonLabel: string | null
      requestedAt: string
    } | null
    decisionReason: string | null
    decidedAt: string | null
    adminBasis: {
      kind: "NOTICE" | "EMERGENCY"
      reasonClause: string | null
      emergencyReason: string | null
      body: string | null
    } | null
  } | null
  /** 정산이 생긴 뒤(종료 ENDED · 정산완료 SETTLED) — 정산 생성 전이면 null */
  settlement: {
    settledAt: string | null
    fixedFeeAmount: number | null
    confirmedReward: number | null
    totalBeforeDeduction: number | null
    /** 정산 상세(스튜디오 12) 링크 */
    settlementId: number | null
    /*
      아래는 BE 11-15(B-10) — 종료 공구 상세의 「정산으로 이관」(시안 09 B11). 옛 서버에는 없다.
      상태는 수취자 화면 기준이라 분배 실패는 지급 완료로 접혀 온다
    */
    status?: SettlementStatus | null
    /** 정산 관리 목록과 같은 문구 — 「정산 확인 중」 등 */
    statusLabel?: string | null
    statusTone?: SettlementTone | null
    /** 정산 확인 기한(UTC 순간) */
    reviewDueAt?: string | null
    /** 주문 종결 시각 — 정산 상세 `timeline.ordersClosedAt`과 같은 값 */
    ordersClosedAt?: string | null
  } | null
  permissions: {
    canWritePost: boolean
    canEditPost: boolean
    canRespondExtension: boolean
    canRequestSuspension: boolean
    canOpenPairThread: boolean
    /**
     * [게시물 수정]에서 제목도 고칠 수 있는가 — 진행 중이면 false(본문만 · 1021 기-08),
     * 노출 중지면 true
     */
    canEditPostTitle: boolean
    /**
     * [수락](연장) — `canRespondExtension` ∧ 계정 이용 정지 아님(BE 58 3-2). 정지 중에는 거절만 된다.
     * 옛 서버에는 없다
     */
    canAcceptExtension?: boolean
    /** 연장 수락이 정지로 막혔을 때의 안내 — 막히지 않았으면 null */
    acceptExtensionBlockedMessage?: string | null
  }
  history: Array<GroupBuyHistoryEntry>
  navigation: {
    prevGroupBuyId: number | null
    nextGroupBuyId: number | null
  } | null
  /** 정지 보류 보조 배지 — 내 정지(MINE · 경고) · 상대 사정(COUNTERPARTY · 중립). 없으면 null */
  sanctionHold?: SanctionHoldView | null
}

export interface DetailNavParams {
  tab?: string
  keyword?: string
  sort?: string
}

// ── 실행 요청 ─────────────────────────────────────────

export interface PostBody {
  title: string
  content: string
}

export interface ExtensionRejectBody {
  reasonCode?: ExtensionRejectReason
  memo?: string
}

export interface CreatorSuspensionBody {
  reasonCode: CreatorSuspensionReason
  memo: string
}
