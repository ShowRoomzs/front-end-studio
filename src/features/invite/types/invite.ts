import type { SalesMethod } from "@/common/utils/proposalContent"

/*
  01m 제안 링크 · 모바일(v0.53) — 서버 응답 모양과 화면이 그리는 값의 모양.

  12.30 서버(이름 확정 전 — 「가정」은 여기와 `inviteService.ts`만 고치면 된다):
  - GET  /v1/common/proposal-invites/{code}                      로그인 없이 조회
  - GET  /v1/common/proposal-invites/{code}/products/{productId}  상품 상세(백엔드용 4장)
  - POST /v1/common/proposal-invites/{code}/decline              [거절](204 · 닫혔으면 409)
  - POST /v1/common/proposal-invites/{code}/contact              공구 전용 링크 수락 · 연락처(가정)
  - POST /v1/user/proposal-invites/{code}/claim                  로그인 뒤 수락(지금 이어받기 주소를 그대로 쓴다고 가정)
  - POST /v1/creator/application 의 `inviteCode`                  신청서에 제안을 묶는다 — 승인되면 바로 수락
*/

// ---------------------------------------------------------------- 서버 응답

/** OPEN = 답할 수 있음 · CLOSED = 마감(브랜드 · 제안서 이름 · 회신 기한은 온다 — I7) · NOT_FOUND = 잘못된 코드(I7a) */
export type InviteViewState = "OPEN" | "CLOSED" | "NOT_FOUND"

type ServerSampleType = "ADVANCE" | "AFTER_CONFIRM" | "NONE"

/**
 * 보낸 때 사본(`ProposalSnapshotContent`) — 빈 칸은 응답에서 빠진다(`@JsonInclude(NON_NULL)`).
 * `title`은 인플루언서에게 보이는 이름(「수분 크림 60ml 외 2종 공구 제안」 · AK-77).
 */
export interface ProposalSnapshotDto {
  title?: string
  /** 담당자 — 전화번호는 브랜드가 켠 때만 온다 */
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
    rewardRate?: number
    unitReward?: number
    intro?: string
    features?: Array<string>
    /** false면 상품 상세를 열 수 없다(지운 상품 · 미진열) — 가정 */
    detailAvailable?: boolean
    options?: Array<{
      variantId?: number
      name?: string
      representative?: boolean
      groupBuyPrice?: number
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
      text?: string
      start?: string
      end?: string
      days?: number
      negotiable?: boolean
    }
    sample?: {
      type?: ServerSampleType
      composition?: string
      fee?: number | null
    }
    salesMethod?: string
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

/** 조회 응답 — CLOSED면 `proposal`은 이름만 있으면 된다 */
export interface ProposalInviteViewDto {
  state: InviteViewState
  brand: { marketId: number; name: string; logoUrl: string | null } | null
  proposal: ProposalSnapshotDto | null
  /** 회신 기한(UTC · Z) — 브랜드가 마지막으로 복사한 날부터 센 날짜(AK-124) · 「링크를 닫을 때까지」면 null */
  replyDeadlineAt: string | null
  /** 지금 사본 번호(12.31 서버 · 이름 확정 전 — `proposalUpdate.ts`) */
  snapshotId?: number | null
}

/**
 * 상품 상세(I1c) — 사진 · 설명 · 고시는 상품의 지금 값. 칸 이름은 소비자 상품 상세(`ProductDetailResponse`)와 같다고 가정한다.
 * 가격 · 리워드 · 상품 소개 · 옵션은 조회 응답의 사본 값을 쓴다.
 */
export interface InviteProductDetailDto {
  representativeImageUrl: string | null
  coverImageUrls: Array<string> | null
  /** 상품 설명(HTML) */
  description: string | null
  productNoticeItems: Array<{
    key: string
    label: string
    value: string
  }> | null
}

/**
 * 로그인 뒤 수락 결과.
 * - ACCEPTED = 입점한 사람 · 연결과 수락을 한 번에 → I5(가정)
 * - NEED_APPLICATION = 신청 이력 없음 → I3 신청서
 * - APPLICATION_PENDING = 심사 중 신청에 묶음 → I4
 * - CLOSED = 닫힌 링크 → I7
 */
export interface ProposalInviteClaimDto {
  outcome: "ACCEPTED" | "NEED_APPLICATION" | "APPLICATION_PENDING" | "CLOSED"
  threadId: number | null
}

/** 공구 전용 링크 수락(I6) — 로그인 없이 남기는 연락처(가정) */
export interface InviteContactRequest {
  name: string
  /** 숫자만 11자리 */
  phone: string
  /** 맨 앞 @ 없이 */
  instagramHandle: string
  /** 개인정보 수집 및 이용 동의 */
  agreeCollect: true
  /** 브랜드에 개인정보 제공 동의 */
  agreeProvide: true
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

/** 2 상품 · 공구가 — 줄(I1)과 상품 상세(I1c)가 같이 쓴다 */
export interface InviteProduct {
  /** 상품 상세를 열 수 없으면 null — 줄을 누를 수 없고 화살표가 없다 */
  detailId: number | null
  name: string
  imageUrl: string | null
  /** 상품 소개 — 안 적었으면 null */
  intro: string | null
  listPrice: number | null
  /** 기본 옵션 기준 공구가 */
  groupBuyPrice: number | null
  /** 「1개당 3,360원 ~ 11,010원」 · 리워드율로 보낸 옛 제안서는 「15% · 1개당 3,360원」 */
  reward: string | null
  /** 옵션 표 — 옵션이 하나면 빈 배열 */
  options: Array<{
    name: string
    groupBuyPrice: number | null
    unitReward: number | null
  }>
}

/** 띠 · 카드에 쓰는 제안의 이름표 — 마감된 링크(I7)도 이만큼은 안다 */
export interface InviteHead {
  /** 회신 기한 — KST 날짜(YYYY-MM-DD) · 날짜가 없으면 null */
  replyDeadline: string | null
  title: string
  brand: { name: string; profileImageUrl: string | null }
}

export interface InviteDetail extends InviteHead {
  code: string
  /** 보고 있는 사본 번호 — 수락할 때 함께 보낸다. 서버가 주지 않으면 null */
  snapshotId: number | null
  salesMethod: SalesMethod
  /** 초대 띠 둘째 줄 「수분 크림 60ml 외 2종」 */
  productSummary: string
  /** 「김○○ · md@oobrand.co.kr」(전화번호를 켰으면 뒤에) · 없으면 null */
  manager: string | null
  /** 1 브랜드 소개 */
  brandIntro: string
  brandIntroRows: InviteRow[]
  /** 2 상품 · 공구가 */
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

/** 조회 결과 — 열림 · 마감(I7) · 잘못된 링크(I7a) */
export type InviteView =
  | { state: "open"; invite: InviteDetail }
  | { state: "closed"; invite: InviteHead }
  | { state: "notFound" }
