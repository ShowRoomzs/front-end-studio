import type { ProposalPeriod, SaleMethod } from "@/common/utils/proposalContent"

/*
  01m 제안 링크 · 모바일 — 서버 응답 모양과 화면이 그리는 값의 모양.

  서버(back-end main bf981132):
  - GET  /v1/common/proposal-invites/{code}          로그인 없이 조회(`ProposalInviteViewResponse`)
  - GET  /v1/common/proposal-invites/{code}/products/{productId}  상품 상세(`ProposalInviteProductResponse`)
  - POST /v1/common/proposal-invites/{code}/decline  [거절](204 · 닫혔으면 409 PROPOSAL_INVITE_CLOSED)
  - POST /v1/common/proposal-invites/{code}/contact  연락처로 수락(`ProposalInviteContactRequest` · 204)
  - POST /v1/user/proposal-invites/{code}/claim      로그인 뒤 수락(`ProposalInviteClaimResponse`) — 입점한 사람이면 여기서 수락이 끝난다
  - POST /v1/creator/application 의 `inviteCode`      신청서에 제안을 묶는다 — 승인되면 바로 수락된다
*/

// ---------------------------------------------------------------- 서버 응답

/** OPEN = 답할 수 있음 · CLOSED = 링크를 닫았거나 회신 기한이 지남 · NOT_FOUND = 없는 코드 · 지운 제안서 */
export type InviteViewState = "OPEN" | "CLOSED" | "NOT_FOUND"

/** 이 제안에 내가 한 답 — 로그인했으면 계정, 아니면 브라우저 쿠키로 본다 */
export type InviteViewerState =
  "NONE" | "DECLINED" | "CONTACT_LEFT" | "APPLICATION_PENDING" | "ACCEPTED"

/**
 * 보낸 때 사본(`ProposalSnapshotContent`) — 빈 칸은 응답에서 빠진다(`@JsonInclude(NON_NULL)`).
 * 1230 이전 사본도 서버가 읽을 때 이 모양으로 옮겨 준다.
 */
export interface ProposalSnapshotDto {
  /** 담당자 — 전화는 브랜드가 보여 주기를 켰을 때만 */
  contact?: { name?: string; email?: string; phone?: string }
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
    /** 1개당 리워드 — 옵션 중 가장 낮은 · 높은 금액 */
    unitRewardMin?: number
    unitRewardMax?: number
    /** 상품 소개 — 줄바꿈이 있을 수 있다 */
    introduction?: string
    options?: Array<{
      name?: string
      groupBuyPrice?: number
      unitReward?: number
    }>
  }>
  priceNegotiable?: boolean
  consumerBenefit?: string
  conditions?: {
    /** 1개당 리워드 — 모든 상품 · 옵션 중 가장 낮은 · 높은 금액 */
    unitRewardMin?: number
    unitRewardMax?: number
    fixedFeeAmount?: number
    period?: ProposalPeriod
    /** ADVANCE · AFTER_CONFIRM · NONE — 비용은 원(0 = 무료) */
    sample?: { type?: string; composition?: string; fee?: number }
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

/** `ProposalInviteViewResponse` — CLOSED면 브랜드 · 이름 · 회신 기한 · 내 답만, NOT_FOUND면 `state`만 온다 */
export interface ProposalInviteViewDto {
  state: InviteViewState
  viewerState: InviteViewerState
  /** 거절한 때 · 수락한 때 */
  answeredAt: string | null
  /** ACCEPTED — 브랜드와의 스레드 */
  threadId: number | null
  /** CONTACT_LEFT — 이 브라우저에서 남긴 번호를 가린 값 「010-****-5678」. 지웠으면 null */
  contactPhoneMasked: string | null
  brand: { marketId: number; name: string; logoUrl: string | null } | null
  /** 「수분 크림 60ml 외 2종 공구 제안」 */
  proposalName: string | null
  /** 회신 기한(UTC · Z) — 「링크를 닫을 때까지」면 null */
  replyDeadlineAt: string | null
  saleMethod: SaleMethod | null
  /** [OPEN] 연락처를 받는 중인가 — false면 연락처 화면을 열지 않는다 */
  contactAcceptEnabled: boolean | null
  /** [OPEN] 지금 내용의 사본 번호 — 수락할 때 그대로 보낸다 */
  snapshotId: number | null
  proposal: ProposalSnapshotDto | null
  /** 상품마다 상세를 열 수 있는가 — 진열을 내렸거나 지운 상품은 false */
  products: Array<{ productId: number; detailAvailable: boolean }> | null
}

/**
 * 상품 상세(`ProposalInviteProductResponse`) 중 화면이 쓰는 칸 — 가격 · 리워드 · 소개 · 옵션은 제안서 사본과 같은 값이라
 * 조회 응답에서 읽고, 여기서는 상품의 지금 값인 사진 · 설명 · 고시만 읽는다.
 */
export interface ProposalInviteProductDto {
  /** 대표 사진이 맨 앞 */
  imageUrls: string[]
  /** 상품 설명(HTML) */
  description: string | null
  /** 상품 정보 제공 고시 — 적은 칸만 */
  notice: Array<{ key: string; label: string; value: string }>
}

/** 연락처로 수락(I6) — 보고 있던 사본 번호(`snapshotId`)는 보낼 때 붙인다 */
export interface ProposalInviteContactRequest {
  name: string
  /** 010으로 시작하는 11자리 — 하이픈은 있어도 된다 */
  phone: string
  /** 앞 @ 없이 */
  instagramId: string
  /** [필수] 개인정보 수집 · 이용 동의 */
  privacyAgreed: boolean
  /** [필수] 개인정보 제3자 제공 동의 */
  thirdPartyAgreed: boolean
}

/**
 * 로그인 뒤 수락 결과
 * - ACCEPTED = 입점한 사람 — 연결과 수락이 끝남 → I5
 * - APPLICATION_PENDING = 가입 심사 중 — 승인되면 수락 → I4
 * - NEED_APPLICATION = 신청이 필요함 → I3 신청서
 * - CLOSED = 닫힌 링크 → I7
 */
export interface ProposalInviteClaimDto {
  outcome: "ACCEPTED" | "APPLICATION_PENDING" | "NEED_APPLICATION" | "CLOSED"
  sendId: number | null
  threadId: number | null
  messageId: number | null
}

// ---------------------------------------------------------------- 화면 값

/** 제안서의 「이름 — 값」 한 줄(진행 조건 · 배송 등) */
export interface InviteRow {
  label: string
  value: string
  /** 값 뒤에 이어 붙는 보통 글자 — 「 · 협의 가능」 */
  rest?: string
  /** 먼저 볼 조건 — 값을 인디고로(결정 7-68) */
  isKey?: boolean
  /** 값을 누르면 새 창에서 열 주소(공식 채널) */
  href?: string | null
}

/** 2 상품 · 공구가 — 상품 상세(I1c)도 같은 값을 쓴다 */
export interface InviteProduct {
  /** 상세를 열 상품 번호 — 열 수 없으면 null */
  detailId: number | null
  name: string
  imageUrl: string | null
  /** 상품 소개 — 안 적었으면 null */
  intro: string | null
  listPrice: number | null
  /** 기본 옵션 기준 공구가 */
  groupBuyPrice: number | null
  /** 「1개당 3,360원 ~ 11,010원」 */
  reward: string | null
  /** 옵션이 둘 이상일 때만 */
  options: Array<{
    name: string
    groupBuyPrice: number | null
    unitReward: number | null
  }>
}

/** 내가 한 답 — 링크를 다시 열면 결과 화면부터 보여 준다 */
export interface InviteAnswer {
  kind: Exclude<InviteViewerState, "NONE">
  /** 거절한 날 · 수락한 날 「12.16」 */
  date: string | null
  threadId: number | null
  /** 연락처를 남긴 사람 — 가린 번호 */
  contactPhone: string | null
}

/** 띠 · 카드에 쓰는 제안의 이름표 — 마감된 링크도 이만큼은 안다 */
export interface InviteHead {
  title: string
  brand: { name: string; profileImageUrl: string | null }
  /** 회신 기한 — KST 날짜(YYYY-MM-DD) · 「링크를 닫을 때까지」면 null */
  replyDeadline: string | null
  /** 마감된 링크면 null */
  saleMethod: SaleMethod | null
  answer: InviteAnswer | null
}

export interface InviteDetail extends InviteHead {
  /** 보고 있는 내용의 사본 번호 */
  snapshotId: number | null
  /** 연락처를 받는 중인가(공구 전용 링크 제안) */
  canLeaveContact: boolean
  /** 「김○○ · md@brand.co.kr」 */
  manager: string | null
  /** 1 브랜드 소개 */
  brandIntro: string
  brandIntroRows: InviteRow[]
  products: InviteProduct[]
  /** 2 아래 줄 — 가격 조건 · 소비자 혜택 */
  priceRows: InviteRow[]
  /** 3 진행 조건 */
  conditionRows: InviteRow[]
  /** 4 배송 */
  shippingRows: InviteRow[]
  /** 5 비고 — 없으면 섹션을 그리지 않는다 */
  note: string | null
}

export type InviteView =
  | { state: "open"; invite: InviteDetail }
  | { state: "closed"; invite: InviteHead }
  | { state: "notFound" }
