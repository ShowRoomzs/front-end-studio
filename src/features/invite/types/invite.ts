/*
  01m 제안 초대 · 모바일(v0.4) — 서버 응답 모양과 화면이 그리는 값의 모양.

  서버(back-end main 5fe54620 · 12-23 운영 배포):
  - GET  /v1/common/proposal-invites/{code}          로그인 없이 조회(`ProposalInviteViewResponse`)
  - POST /v1/common/proposal-invites/{code}/decline  [관심 없어요](204 · 닫혔으면 409 PROPOSAL_INVITE_CLOSED)
  - POST /v1/user/proposal-invites/{code}/claim      로그인 뒤 이어받기(`ProposalInviteClaimResponse` · USER · CREATOR 토큰)
  - POST /v1/creator/application 의 `inviteCode`      신청서에 초대를 묶는다(닫힌 코드면 신청만 받고 초대는 무시)
*/

// ---------------------------------------------------------------- 서버 응답

/** OPEN = 답할 수 있음 · CLAIMED_BY_OTHER = 전용 링크를 이미 다른 사람이 이어받음 · CLOSED = 열 수 없음(이유를 나누지 않는다) */
export type InviteViewState = "OPEN" | "CLAIMED_BY_OTHER" | "CLOSED"

/** 받는 사람(@아이디)을 넣고 만든 전용 링크 / 비우고 만든 공용 링크(Z-2) */
export type InviteLinkKind = "DEDICATED" | "PUBLIC"

type ServerSampleType = "ADVANCE" | "AFTER_CONFIRM" | "NONE"
type ServerPostTiming = "OPEN_DAY" | "DAY_BEFORE" | "FREE"
type ServerTeaserStory = "NONE" | "TWO_DAYS_BEFORE" | "DAY_BEFORE"
type ServerPriceDisclosure = "ALLOWED" | "LINK_ONLY"

/**
 * 보낸 때 사본(`ProposalSnapshotContent`) — 빈 칸은 응답에서 빠진다(`@JsonInclude(NON_NULL)`).
 * 날짜(`period.start` · `end`)는 LocalDate(KST 날짜).
 */
export interface ProposalSnapshotDto {
  title?: string
  replyDays?: number
  brand?: {
    name?: string
    logoUrl?: string
    siteUrl?: string
    intro?: string
    achievements?: string
  }
  items?: Array<{
    productId?: number
    name?: string
    thumbnailUrl?: string
    regularPrice?: number
    groupBuyPrice?: number
    rewardRate?: number
    unitReward?: number
    features?: Array<string>
    options?: Array<{
      variantId?: number
      name?: string
      representative?: boolean
      unitReward?: number
    }>
    optionPricesDiffer?: boolean
  }>
  priceNegotiable?: boolean
  consumerBenefit?: string
  conditions?: {
    rewardRateMin?: number
    rewardRateMax?: number
    fixedFeeAmount?: number
    period?: {
      type?: "DATES" | "DAYS"
      start?: string
      end?: string
      days?: number
      negotiable?: boolean
    }
    sample?: { type?: ServerSampleType; composition?: string }
  }
  schedule?: {
    sampleOffsetDays?: number
    draftDaysBefore?: number
    contractDaysBefore?: number
    sampleOffsetCustom?: boolean
    draftCustom?: boolean
    contractCustom?: boolean
  }
  content?: {
    feed?: number
    reels?: number
    story?: number
    postTiming?: ServerPostTiming
    teaserStory?: ServerTeaserStory
    postRetentionDays?: number
    highlights?: string
    mustInclude?: string
    preReview?: boolean
    revisionCount?: number
    avoidExpressions?: string
    priceDisclosure?: ServerPriceDisclosure
    secondaryUse?: boolean
    secondaryUseMonths?: number
  }
  shipping?: {
    deliveryFee?: number
    freeShippingThreshold?: number
    jejuSurcharge?: number
    remoteAreaSurcharge?: number
    shippingLeadDays?: number
    preparedQuantity?: number
  }
  note?: string
}

/** `ProposalInviteViewResponse` — CLOSED면 state 말고는 모두 null */
export interface ProposalInviteViewDto {
  state: InviteViewState
  kind: InviteLinkKind | null
  brand: { marketId: number; name: string; logoUrl: string | null } | null
  proposal: ProposalSnapshotDto | null
  /** 브랜드가 보내기 창에 쓴 메시지 — 시안 01m에 자리가 없어 그리지 않는다 */
  message: string | null
  /**
   * 회신 기한(UTC · Z). 공용 링크도 12.31 서버부터 브랜드가 마지막으로 복사한 날부터 센 날짜가 온다(AK-124) ·
   * 「링크를 닫을 때까지」면 null.
   */
  replyDeadlineAt: string | null
  replyDays: number | null
  /** 지금 사본 번호(12.31 서버 · 이름 확정 전 — `proposalUpdate.ts`) */
  snapshotId?: number | null
  /** [관심 없어요] — 전용 · OPEN만 */
  canDecline: boolean
  /** [신청하고 답하기] · 「로그인하고 답하기」 — OPEN만 */
  canApply: boolean
}

/**
 * 이어받기 결과(61 설계서 6-4) — 판정 순서는 신청 API와 같다.
 * - NEED_APPLICATION = 신청 이력 없음 → I3 신청서(전용 링크면 `prefillAccountId`로 계정 아이디 미리 채움)
 * - APPLICATION_PENDING = 심사 중 신청에 묶음 → I4
 * - REQUEST_CREATED = 이미 인플루언서 · 연결 요청을 만들었거나 기다리는 요청이 있음 → I5
 * - THREAD_CARD = 이미 연결된 브랜드라 대화방에 제안서 카드 → I5a
 * - CLOSED = 닫힌 링크 → I7
 */
export type InviteClaimOutcome =
  | "NEED_APPLICATION"
  | "APPLICATION_PENDING"
  | "REQUEST_CREATED"
  | "THREAD_CARD"
  | "CLOSED"

export interface ProposalInviteClaimDto {
  outcome: InviteClaimOutcome
  requestId: number | null
  threadId: number | null
  messageId: number | null
  prefillAccountId: string | null
}

// ---------------------------------------------------------------- 화면 값

/** 제안서의 「이름 — 값」 한 줄(진행 조건 · 일정 · 콘텐츠 가이드 · 배송 등) */
export interface InviteRow {
  label: string
  value: string
  /** 값 뒤에 이어 붙는 보통 글자 — 「 · 협의 가능」 */
  rest?: string
  /** 먼저 볼 조건 — 값을 인디고로(결정 7-68) */
  isKey?: boolean
}

/** 2 상품 소개 — 특장점을 쓴 상품만 */
export interface InviteProductIntro {
  name: string
  imageUrl: string | null
  /** 한 줄씩 보이는 소개 문구 */
  points: string[]
}

/** 3 상품 · 공구가 */
export interface InviteProductPrice {
  name: string
  imageUrl: string | null
  /** 예: 「단품 · 2개 세트 · 3개 세트 외 2개」 — 옵션이 없으면 null */
  composition: string | null
  listPrice: number | null
  /** 기본 옵션 기준 공구가 */
  groupBuyPrice: number | null
  /** 옵션마다 공구가가 다르면 true — 공구가 뒤에 「*」 */
  variesByOption: boolean
  /** 「1개당 3,360원 ~ 11,010원」 · 리워드율로 보낸 옛 제안서는 「15% · 1개당 3,360원」 */
  reward: string | null
}

export interface InviteDetail {
  code: string
  linkKind: InviteLinkKind
  /** OPEN · 이미 다른 사람이 이어받은 전용 링크(TAKEN — I1은 열리되 버튼 자리에 안내) */
  status: "OPEN" | "TAKEN"
  canDecline: boolean
  canApply: boolean
  /** 보고 있는 사본 번호 — 이어받을 때 함께 보낸다. 서버가 주지 않으면 null */
  snapshotId: number | null
  /** 회신 기한 — KST 날짜(YYYY-MM-DD) · 기한이 없으면 null */
  replyDeadline: string | null
  title: string
  brand: { name: string; profileImageUrl: string | null }
  /** 1 브랜드 소개 */
  brandIntro: string
  brandIntroRows: InviteRow[]
  productIntros: InviteProductIntro[]
  productPrices: InviteProductPrice[]
  /** 3 아래 줄 — 가격 조건(「공구 기간 최저가」 고정) · 소비자 혜택 */
  priceRows: InviteRow[]
  /** 4 진행 조건 */
  conditionRows: InviteRow[]
  /** 5 진행 일정(예정) */
  scheduleRows: InviteRow[]
  /** 6 콘텐츠 가이드 */
  contentGuideRows: InviteRow[]
  /** 7 배송 */
  shippingRows: InviteRow[]
  /** 8 비고 — 없으면 섹션을 그리지 않는다 */
  note: string | null
}
