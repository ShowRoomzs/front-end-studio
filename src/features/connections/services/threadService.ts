import { apiInstance } from "@/common/lib/apiInstance"
import type { BaseParams, PageResponse } from "@/common/types/page"

/** 발신자 구분 — 백엔드 ParticipantType과 1:1 */
export type ParticipantType = "SELLER" | "CREATOR" | "ADMIN"

/** 첨부 종류 — 압축 파일은 서버가 DOCUMENT로 분류해 내려준다 */
export type AttachmentType = "IMAGE" | "VIDEO" | "DOCUMENT"

/**
 * 첨부 업로드 상태.
 *
 * 메시지 조회 응답에는 사실상 `UPLOADED`만 온다. `REJECTED`는 서버가
 * HeadObject 검증에서 위조를 잡아낸 경우다.
 */
export type AttachmentStatus = "PENDING" | "UPLOADED" | "REJECTED"

export interface AttachmentSummary {
  attachmentId: number
  status: AttachmentStatus
  attachmentType: AttachmentType
  /**
   * CDN URL — **화면에 보여줄 때만** 쓴다(이미지 썸네일·라이트박스, 영상 재생).
   * 저장(다운로드)에는 쓰지 않는다 — `getDownloadUrls`로 매번 새로 서명받아야
   * 원본 파일명으로 저장되고 미리보기로 열리지 않는다.
   */
  fileUrl: string | null
  originalName: string
  extension: string
  sizeBytes: number
  /** 영상 재생시간 — 표시용 참고값이라 없을 수 있다 */
  durationSeconds: number | null
  sortOrder: number | null
}

/**
 * 스레드 종류 — 같은 상대의 줄이 여럿일 수 있어 이 값으로 구분한다.
 * GROUP_BUY_ISSUE · GROUP_BUY_FULFILLMENT는 폐기 이력이라 새로 생기지 않는다.
 */
export type ThreadKind =
  | "CONNECTION"
  | "SETTLEMENT_ADJUSTMENT"
  | "GROUP_BUY_ISSUE"
  | "GROUP_BUY_FULFILLMENT"

/**
 * 정산 조정 협의 상태 — 백엔드 `AdjustmentStatus`.
 * WITHDRAWN = 요청자가 상대 응답 전에 거둬 원래 금액으로 확정(1021 기-14)
 */
export type AdjustmentStatus = "OPEN" | "AGREED" | "EXPIRED" | "WITHDRAWN"

/** 뷰어 기준 차례 — 반대 뒤에는 OPEN_FLOOR(양측 모두 제안 가능). 서버가 정한다 */
export type AdjustmentTurn = "MY_TURN" | "THEIR_TURN" | "OPEN_FLOOR" | "CLOSED"

export type AdjustmentTone =
  "INFO" | "SUCCESS" | "WARNING" | "DANGER" | "NEUTRAL"

/** 정산 조정의 당사자 — 백엔드 `SettlementParty` */
export type SettlementParty = "SELLER" | "CREATOR"

/** 목록 줄의 정산 조정 표시(`ThreadAdjustmentBadge`) — kind = SETTLEMENT_ADJUSTMENT일 때만 */
export interface ThreadAdjustmentBadge {
  adjustmentId: number
  status: AdjustmentStatus
  statusLabel: string
  turn: AdjustmentTurn
  /** 「내 응답 필요」 · 「상대 응답 대기」 · 「협의 중」 · 「종결」 */
  turnLabel: string
  turnTone: AdjustmentTone
  deadlineAt: string
  /** D-N — 종결 뒤 null */
  remainingBusinessDays: number | null
  /** 최신 제안의 순번 — 제안이 없으면 null */
  latestProposalSeq?: number | null
  /** 최신 제안 종류 — REQUEST(seq 1) · COUNTER(seq 2 이상). 제안이 없으면 null */
  latestProposalKind?: "REQUEST" | "COUNTER" | null
  /** 목록 줄 앞말 — 「정산 조정 요청」 · 「다른 금액 제안」(카드 제목과 같다) */
  latestProposalKindLabel?: string | null
  /** 목록 미리보기의 종결 결과 — 「합의 완료」 · 「기한 만료」 · 「요청 철회」. 협의 중이면 null(12-09 2-3) */
  resultLabel?: string | null
}

export interface ThreadListItem {
  threadId: number
  /** 운영자 채널이면 "SHOWROOMZ 운영팀", 아니면 상대 브랜드명 */
  counterpartName: string
  counterpartImageUrl: string | null
  /** 운영자 고정 채널 — 서버가 이미 최상단으로 정렬해 내려준다(§14-6) */
  operatorChannel: boolean
  /**
   * [계약 확인] 버튼 게이트(§14-2).
   *
   * 파트너센터는 `connectionStatus`로 버튼을 **비활성**시키지만, 스튜디오는
   * 계약을 확인하는 쪽이라 없으면 볼 것이 없어 **버튼 자체를 숨긴다**.
   * 서버는 그 브랜드와 계약이 있을 때 true를 준다(운영자 채널 · 공구 스레드는 false).
   */
  hasContract: boolean
  lastMessagePreview: string | null
  lastMessageAt: string | null
  unreadCount: number
  kind: ThreadKind
  /** 공구 3자 스레드(이슈)의 공구 — CONNECTION이면 null */
  groupBuyId: number | null
  groupBuyTitle: string | null
  adjustment: ThreadAdjustmentBadge | null
}

/**
 * 대화 헤더(`ThreadHeaderResponse` · 개편정리 12-09 2-3) — 브랜드명 ▾ 드롭다운의 브랜드 정보와 [계약 보기] · [공구 보기] 노출 판단.
 * 운영팀 채널은 `brand = null` · 목록은 빈 배열. 브랜드 활동 이력은 `…/activity-history`가 따로 내린다(1220 Y-5).
 */
export interface ThreadHeaderResponse {
  threadId: number
  kind: ThreadKind
  operatorChannel: boolean
  brand: {
    marketId: number
    /** 쇼룸 표시명 */
    brandName: string
    /** 상호(사업자등록증) — 없으면 서버가 브랜드명을 넣는다 */
    companyName: string
    /** 연결 요청이 수락된 시각(UTC) — 없을 수 있다 */
    connectedAt: string | null
    /** 브랜드 사이트 — 없으면 null */
    brandSiteUrl?: string | null
  } | null
  /** 이 브랜드와의 서명 대기 · 성립 계약 id(거절 · 만료 · 취소 · 해지 제외) · 최근 순 — 비면 [계약 보기]를 숨긴다 */
  activeContractIds: Array<number>
  /** 이 브랜드와의 진행 중 공구(오픈 준비 ~ 주문 처리 중 · 정산 생성 전) id · 최근 순 — 비면 [공구 보기]를 숨긴다 */
  activeGroupBuyIds: Array<number>
}

/**
 * 연결된 상대의 활동 이력(`ActivityHistoryResponse` · 1220 Y-5 · 스튜디오 약관 v1.2 제15조⑤) — 상대 계정 전체의 건수 · 최근 시각 ·
 * 최근 결과만. 금액 · 매출 · 거래 상대는 없다. 0건이면 「없음」으로 그린다.
 */
export interface ActivityHistoryEntry {
  count: number
  latestAt: string | null
  /** 가장 최근 건의 결과 — 정산 조정만(협의 중 · 합의 완료 · 기한 만료 · 요청 철회) */
  latestResultLabel: string | null
}

export interface ActivityHistoryResponse {
  /** 브랜드 입점 시각(「2026.05」) */
  joinedAt: string | null
  settlementAdjustment: ActivityHistoryEntry
  operatorMediation: ActivityHistoryEntry
  groupBuySuspension: ActivityHistoryEntry
}

export interface ThreadSummaryResponse {
  unreadCount: number
  /** "요청함" 탭 배지 — 0건이면 배지를 숨긴다(§14-3) */
  pendingRequestCount: number
}

/** 시스템 카드 종류 — 백엔드 `MessageCardType`. 이 화면이 따로 그리는 것은 정산 조정 9종이고 나머지는 한 줄 띠다 */
export type MessageCardType =
  | "CONTRACT_RESEND_REQUEST"
  | "CONTRACT_ADMIN_CANCELED"
  | "SETTLEMENT_ADJUSTMENT_OPENED"
  | "SETTLEMENT_ADJUSTMENT_REQUEST"
  | "SETTLEMENT_ADJUSTMENT_COUNTER"
  | "SETTLEMENT_ADJUSTMENT_ACCEPTED"
  | "SETTLEMENT_ADJUSTMENT_REJECTED"
  | "SETTLEMENT_ADJUSTMENT_DEADLINE_NOTICE"
  | "SETTLEMENT_ADJUSTMENT_AGREED"
  | "SETTLEMENT_ADJUSTMENT_EXPIRED"
  | "SETTLEMENT_ADJUSTMENT_WITHDRAWN"
  | "CONTRACT_CLOSE_CONSENT_REQUEST"
  | "CONTRACT_TERMINATED"
  | "GROUP_BUY_SUSPENSION_NOTICE"
  | "ACCOUNT_SUSPENDED"
  | "ACCOUNT_SUSPENSION_RELEASED"
  /** 연결 요청 수락 — 연결된 대화방의 첫 카드(S14) · `card.connectionRequest` */
  | "CONNECTION_REQUEST_ACCEPTED"
  /** 제안서 카드(S14 아래 · S15a) — `card.proposal`에 사본 요약 + 상태 줄 */
  | "PROPOSAL_SENT"
  /** 회색 한 줄 — 수락 · 거절 · 보내기 취소(S18 · S18a) */
  | "PROPOSAL_ACCEPTED"
  | "PROPOSAL_REJECTED"
  | "PROPOSAL_CANCELED"
  /** 회색 한 줄 — 답하기 전에 브랜드가 제안서를 수정함(S14a) */
  | "PROPOSAL_MODIFIED"
  /** 스레드 자동 안내(04b) — `card.event`에 내용이 온다 */
  | "THREAD_EVENT"
  /** 운영팀 채널 공지(04b W3b) — 글은 `card.detail.broadcast`, 첨부는 메시지의 `attachments` */
  | "OPERATOR_BROADCAST"

/** 정산 조정 카드의 사실(생성 시점 스냅샷) — 카드 종류마다 채워지는 칸이 다르다(빈 칸은 응답에서 빠진다) */
export interface MessageCardAdjustment {
  settlementId?: number
  settlementNumber?: string
  groupBuyId?: number
  adjustmentId?: number
  proposalId?: number
  seq?: number
  proposerType?: SettlementParty
  proposerName?: string
  originalRewardAmount?: number
  rewardAmount?: number
  reason?: string
  deadlineAt?: string
  responderType?: SettlementParty
  responderName?: string
  respondedAt?: string
  finalRewardAmount?: number
  agreedByType?: SettlementParty
  agreedByName?: string
  closedAt?: string
  /** [철회] 요청을 철회한 쪽 · 이름(BE 58 5-10) — 옛 서버는 `agreedBy*`에 담았다(1릴리스 병행) */
  withdrawnByType?: SettlementParty
  withdrawnByName?: string
}

/**
 * 계정 이용 정지 · 해제 카드의 사실(`MessageCardResponse.SanctionDetail` · 시안 13 S8) — 1017 이후 카드에만 있다.
 * 차단 · 계속 이용 목록은 `memberType`별 고정 문구라 FE가 든다. 빈 칸은 응답에서 빠진다.
 */
export interface MessageCardSanction {
  /** BRAND · CREATOR */
  memberType?: string
  /** 정지 사유 코드(정지 카드) · 해제 사유 코드(해제 카드) — `CreatorSuspensionReason` */
  reasonCode?: string
  reasonLabel?: string
  /** 상세 사유 · 해제 메모 — 운영자가 적은 경우만 */
  reasonDetail?: string
  /** [정지 카드] 지급 정지 사유인가 — 정산 줄 문구가 갈린다 */
  payoutHeld?: boolean
  /** [정지 카드] 정지 종료일(포함) · LocalDate — 기간 없는 정지 · 1021 이전 카드는 없다 */
  endsOn?: string
  /** [정지 카드] 자동 해제 시각 = 종료일 다음 날 00:00(KST) · UTC 순간 */
  autoReleaseAt?: string
  /** [정지 카드] 정지 기간(일) — 「(14일)」 */
  periodDays?: number
  /** [정지 카드] 이의 신청 기한 — 통지 + N영업일 23:59:59(KST) · UTC 순간 */
  appealDeadlineAt?: string
}

export interface MessageCardDetail {
  requesterType?: SettlementParty
  requesterName?: string
  requestedAt?: string
  /** [직권 취소] 사유 · [정지] 옛 카드의 사유 한 문장 */
  reasonLabel?: string
  /** [직권 취소 · 정지 · 해제] 처리 시각 — now() 이벤트(UTC 순간) */
  processedAt?: string
  notifiedBothParties?: boolean
  adjustment?: MessageCardAdjustment
  /** [계정 이용 정지 · 해제] 1017 이후 카드에만 */
  sanction?: MessageCardSanction
  /** [계약 해지 · 취소 동의 확인 · CONTRACT_CLOSE_CONSENT_REQUEST] kind = TERMINATE(해지) · CANCEL(체결 전 취소) · body = 브랜드 메모 */
  notice?: {
    kind?: "TERMINATE" | "CANCEL" | (string & {})
    body?: string | null
    groupBuyId?: number | null
    /** [해지 동의] 계약 체결일(UTC 순간) — 「08.14 체결」 */
    contractEstablishedAt?: string | null
    /** [해지 동의] 공구의 지금 상태 — 공구가 아직 없으면 없음 */
    groupBuyStatus?: string | null
    /** [해지 동의] 공구 상태 이름 「준비완료」 */
    groupBuyStatusLabel?: string | null
    /** [해지 동의] 공구 시작 시각 — 「(08.24 오픈 예정)」 */
    groupBuyStartAt?: string | null
  }
  /** [공지 · OPERATOR_BROADCAST] 내용 — 줄바꿈 그대로 */
  broadcast?: { content: string } | null
}

export interface MessageCardAction {
  /** RESEND_NOTICE(재발송 요청) · ADJUSTMENT_RESPOND(정산 조정 제안) */
  type: string
  /** PENDING 응답 대기 · DONE 응답됨 · CLOSED 응답 없이 닫힘(기한 만료 · 요청 철회) */
  state: "PENDING" | "DONE" | "CLOSED"
  doneAt: string | null
  /** 「동의」 · 「반대」 · 「다른 금액 제안으로 응답됨」 · 「기한 만료」 · 「요청 철회」 */
  resultLabel: string | null
  /** 뷰어가 지금 이 카드에 답할 수 있다 — 버튼 종류는 `…/threads/{id}/adjustment`의 permissions */
  respondable: boolean
}

/**
 * 스레드 자동 안내 코드 — 백엔드 `ThreadEventCode`(04b W4 표 E2 ~ E16 · E1은 첫 카드, E15는 쓰지 않음). 저장 값은 이름이고
 * 표 번호는 `eventNumber`로 온다(운영팀 채널 안내는 null). 서버가 코드를 늘려도 깨지지 않게 문자열도 받는다.
 * 운영팀 채널 안내(TAX_TYPE_* · BUSINESS_TYPE_* · ACCOUNT_CHANGE_* 등)는 `linkType = null`이고 [보기]는 12 기본정보다.
 */
export type ThreadEventCode =
  | "CONTRACT_ARRIVED"
  | "CONTRACT_SIGNED"
  | "CONTRACT_CANCELED"
  | "CONTRACT_DECLINED"
  | "CONTRACT_EXPIRED"
  | "CONTRACT_TERMINATED"
  | "GROUP_BUY_SCHEDULED"
  | "GROUP_BUY_STARTED"
  | "GROUP_BUY_ENDED"
  | "GROUP_BUY_SUSPENDED"
  | "POST_REJECTED"
  | "SETTLEMENT_CREATED"
  | "ADJUSTMENT_REQUESTED"
  | "SETTLEMENT_CONFIRMED"
  | "TAX_INVOICE_REQUESTED"
  | "TAX_INVOICE_SUBMITTED"
  | "TAX_INVOICE_VERIFIED"
  | "TAX_INVOICE_REJECTED"
  | "PAYOUT_COMPLETED"
  | "DRAFT_APPROVED"
  | "DRAFT_REVISION_REQUESTED"
  | "DRAFT_DEEMED_APPROVED"
  /**
   * 지급 뒤 현금영수증 요청(E14 · 요청서 S-2) — 「{공구명} 현금영수증을 MM.DD까지 올려 주세요」(서버 `ThreadEventCode` ·
   * back-end main 5fe54620 · 날짜는 서버가 넣는다). 할 일은 인플루언서 쪽
   */
  | "CASH_RECEIPT_REQUESTED"
  | "CASH_RECEIPT_SUBMITTED"
  | "CASH_RECEIPT_CONFIRMED"
  | "CASH_RECEIPT_REJECTED"
  | "TAX_TYPE_CHANGE_RECEIVED"
  | "TAX_TYPE_CHANGE_APPROVED"
  | "TAX_TYPE_CHANGE_REJECTED"
  | "BUSINESS_TYPE_CHANGE_RECEIVED"
  | "BUSINESS_TYPE_CHANGE_APPROVED"
  | "BUSINESS_TYPE_CHANGE_REJECTED"
  | "ACCOUNT_CHANGE_RECEIVED"
  | "ACCOUNT_CHANGE_APPROVED"
  | "ACCOUNT_CHANGE_REJECTED"
  | "WITHDRAWAL_REJECTED"
  | "CONTRACT_TERMINATION_REJECTED"

/** [보기]가 여는 곳 — 서버 `MessageRefType` 중 자동 안내가 쓰는 셋. 운영팀 채널 안내는 null */
export type ThreadEventLinkType = "CONTRACT" | "GROUP_BUY" | "SETTLEMENT"

/**
 * 자동 안내(시안 04b W4 · `MessageCardResponse.EventDetail`) — `card.cardType = THREAD_EVENT`일 때만.
 * 계약 · 공구 · 정산 일은 그 브랜드와의 1:1 스레드에, 플랫폼 ↔ 나 사이의 일은 운영팀 채널에 들어간다.
 * 브랜드 · 인플루언서가 같은 문장을 본다 · 금액 · 계좌 · 세금 수치는 없다.
 */
export interface ThreadEvent {
  eventCode: ThreadEventCode | (string & {})
  /** 기획 표 번호(E2 ~ E16) — 운영팀 채널 안내는 null */
  eventNumber: string | null
  /** 보는 쪽(나)에게 할 일이 남은 안내 — 이것만 안 읽음 수에 든다. 상대의 할 일이면 false(서버가 보는 쪽 기준으로 준다) */
  actionable: boolean
  /** 안내 문장(보는 쪽 기준) — 대상 이름(「신제품 세럼 공구」)이 문장 앞에 들어 있다 */
  text: string
  /** 문장 앞 대상 이름(문장 속 글자와 같다) — 문장에 이름이 없는 안내도 있다 · 옛 서버에는 없다 */
  targetName?: string | null
  /** 정산 조정 이슈 스레드 — 조정 요청 안내(E11)에만 · 옛 서버에는 없다 */
  issueThreadId?: number | null
  linkType: ThreadEventLinkType | (string & {}) | null
  linkId: number | null
  /** 링크 대상 표기 번호(계약번호 · 공구번호 · 정산번호) — 운영팀 채널 안내는 null */
  linkNumber: string | null
}

/** [연결 요청 수락 첫 카드 · CONNECTION_REQUEST_ACCEPTED] 요청 메시지 · 첨부 · 보낸 때 · 수락 때 */
export interface MessageCardConnectionRequest {
  requestId: number
  message: string | null
  /** 받기는 `GET /v1/creator/connection-requests/attachments/{attachmentId}/download` */
  attachments: Array<{
    attachmentId: number
    name: string
    sizeBytes: number
    contentType: string
  }>
  requestedAt: string
  acceptedAt: string
  brandName: string
  showroomName: string
}

/** [제안서 카드 · PROPOSAL_* · 첫 카드의 붙은 제안서] 사본 요약 + 상태 줄 — 회색 한 줄(수락 · 거절 · 취소)은 state가 없다 */
export interface MessageCardProposal {
  sendId: number
  proposalId: number | null
  name: string | null
  productCount: number | null
  /** 「1월 12일 ~ 1월 18일 (7일)」 · 옛 카드는 「01.12 ~ 01.18」 */
  periodText: string | null
  /** 회색 한 줄의 주어 — 수락 · 거절은 쇼룸명, 취소는 브랜드명 */
  responderName: string | null
  state: {
    status: "PENDING" | "ACCEPTED" | "REJECTED" | "EXPIRED" | "CANCELED"
    replyDeadlineAt: string | null
    respondedAt: string | null
    canRespond: boolean
  } | null
}

/** 시스템 카드(`MessageCardResponse`) — 운영자 개인 정보는 담기지 않는다 */
export interface MessageCard {
  cardType: MessageCardType
  title: string
  tone: "WARNING" | "NEUTRAL"
  contractId: number | null
  contractNumber: string | null
  groupBuyTitle: string | null
  detail: MessageCardDetail | null
  action: MessageCardAction | null
  /** [자동 안내 · cardType = THREAD_EVENT] — 그 밖의 카드는 null */
  event?: ThreadEvent | null
  /** [연결 요청 수락 · CONNECTION_REQUEST_ACCEPTED] — 그 밖의 카드는 null */
  connectionRequest?: MessageCardConnectionRequest | null
  /** [제안서 카드 · PROPOSAL_*] · [첫 카드] 붙은 제안서 — 없으면 null */
  proposal?: MessageCardProposal | null
}

export interface MessageItem {
  messageId: number
  senderType: ParticipantType
  mine: boolean
  /** 첨부만 보낸 메시지는 null이다(§13-11) */
  content: string | null
  attachments: Array<AttachmentSummary>
  createdAt: string
  /** TEXT 말풍선 · SYSTEM 시스템 카드(자동 안내 포함) */
  messageType: "TEXT" | "SYSTEM"
  /** messageType = SYSTEM일 때만 */
  card: MessageCard | null
  /** [운영팀 채널] 무엇에 대한 글인가 — 요청이 아니면 null */
  request?: MessageRequestInfo | null
  /** [운영팀 채널] 어느 요청 · 카드에 답한 글인가 — 글 위에 「{label}에 답변」 */
  replyTo?: {
    messageId: number
    label: string
    targetName: string | null
  } | null
}

/** 운영팀 채널에 보낸 요청의 이름 · 대상(`MessageRequestInfo`) */
export interface MessageRequestInfo {
  type: string
  label: string
  targetType: string | null
  targetId: number | null
  targetName: string | null
  targetNumber: string | null
  completed: boolean
  completedAt: string | null
}

export interface MessageListResponse {
  /** 최신순 */
  content: Array<MessageItem>
  nextCursor: number | null
  hasNext: boolean
}

export interface SendMessageRequest {
  /** 멱등키 — 재전송 시 **같은 값**을 다시 보내야 중복 저장되지 않는다(§13-10) */
  clientMessageId: string
  content?: string
  /** 배열 순서가 곧 표시 순서 */
  attachmentIds?: Array<number>
}

export interface PresignRequest {
  fileName: string
  contentType: string
  sizeBytes: number
}

export interface PresignResponse {
  attachmentId: number
  uploadUrl: string
  /** PUT 요청의 Content-Type이 이 값과 다르면 S3가 서명 불일치로 거부한다 */
  requiredContentType: string
  expiresInSeconds: number
}

export interface AttachmentDownloadResponse {
  attachmentId: number
  /**
   * 다운로드 전용 presigned GET URL. `Content-Disposition: attachment`가 **서명에 포함**돼
   * 있어서 브라우저가 미리보기로 열지 않고 원본 파일명으로 저장한다.
   * 만료가 5분으로 짧으므로 받아온 즉시 써야 한다 — 캐시하거나 미리 받아두지 않는다.
   */
  downloadUrl: string
  originalName: string
  sizeBytes: number
  expiresInSeconds: number
}

export const threadService = {
  getThreads: async (params: BaseParams & { keyword?: string }) => {
    const { data } = await apiInstance.get<PageResponse<ThreadListItem>>(
      "/creator/connections/threads",
      { params }
    )
    return data
  },

  getSummary: async () => {
    const { data } = await apiInstance.get<ThreadSummaryResponse>(
      "/creator/connections/summary"
    )
    return data
  },

  getHeader: async (threadId: number) => {
    const { data } = await apiInstance.get<ThreadHeaderResponse>(
      `/creator/threads/${threadId}/header`
    )
    return data
  },

  /** 브랜드 드롭다운의 활동 이력(1220 Y-5) */
  getActivityHistory: async (threadId: number) => {
    const { data } = await apiInstance.get<ActivityHistoryResponse>(
      `/creator/connections/threads/${threadId}/activity-history`
    )
    return data
  },

  getMessages: async (
    threadId: number,
    params: { cursor?: number; size?: number }
  ) => {
    const { data } = await apiInstance.get<MessageListResponse>(
      `/creator/threads/${threadId}/messages`,
      { params }
    )
    return data
  },

  sendMessage: async (threadId: number, request: SendMessageRequest) => {
    const { data } = await apiInstance.post<MessageItem>(
      `/creator/threads/${threadId}/messages`,
      request
    )
    return data
  },

  markRead: async (threadId: number) => {
    await apiInstance.post(`/creator/threads/${threadId}/read`)
  },

  createPresignedUpload: async (threadId: number, request: PresignRequest) => {
    const { data } = await apiInstance.post<PresignResponse>(
      `/creator/threads/${threadId}/attachments/presign`,
      request
    )
    return data
  },

  completeUpload: async (
    attachmentId: number,
    request: { durationSeconds?: number }
  ) => {
    const { data } = await apiInstance.patch<AttachmentSummary>(
      `/creator/attachments/${attachmentId}/complete`,
      request
    )
    return data
  },

  /**
   * 저장 직전에 호출한다 — 발급된 URL이 5분 뒤 만료되므로 미리 받아두면 안 된다.
   * 파일 하나든 「전체 다운로드」든 한 번에 발급한다. 응답은 요청한 ID 순서를 따른다.
   */
  getDownloadUrls: async (attachmentIds: Array<number>) => {
    const { data } = await apiInstance.post<Array<AttachmentDownloadResponse>>(
      "/creator/attachments/download",
      { attachmentIds }
    )
    return data
  },
}
