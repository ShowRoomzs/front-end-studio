/*
  01m 제안 초대 · 모바일(v0.4) — 화면이 그리는 값의 모양.

  ⚠️ 서버 계약이 아직 없다. 로그인 없는 초대 API(`studio.showroomz.com/invite/{코드}`)는 백엔드
  수정요청 AB절 · 계획서 61 §7-5에서 「별도 설계서(@hc)」로 미뤄졌고 back-end main · feat/add에
  컨트롤러가 없다(2026-12-22 확인). 아래 모양은 시안 I1(= 파트너센터 03a 제안 P3a)의 칸을
  그대로 옮긴 프론트 가정이다 — 설계서가 나오면 DTO에 맞춰 이 파일부터 고친다.
*/

/** 받는 사람을 넣고 만든 전용 링크 / 비우고 만든 공용 링크(Z-2) */
export type InviteLinkType = "PERSONAL" | "PUBLIC"

/**
 * - OPEN = 답할 수 있음
 * - TAKEN = 전용 링크를 이미 다른 사람이 씀 — I1은 열리되 버튼 자리에 안내(I7 메모)
 * - CLOSED = 회신 기한 지남 · 브랜드가 거둬들임 · 이미 답함 → I7
 */
export type InviteLinkStatus = "OPEN" | "TAKEN" | "CLOSED"

/** 제안서의 「이름 — 값」 한 줄(진행 조건 · 일정 · 콘텐츠 가이드 · 배송 등) */
export interface InviteRow {
  label: string
  value: string
}

/** 2 상품 소개 */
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
  listPrice: number
  /** 기본 옵션 기준 공구가 */
  groupBuyPrice: number
  /** 옵션마다 공구가가 다르면 true — 공구가 뒤에 「*」 */
  variesByOption: boolean
  /** 리워드율(%) */
  rewardRate: number
}

export interface InviteDetail {
  code: string
  linkType: InviteLinkType
  status: InviteLinkStatus
  /** 전용 링크에 브랜드가 넣은 받는 사람 @아이디(@ 없이) — I3 계정 아이디 미리 채움(Z-2) */
  recipientAccountId: string | null
  /** 회신 기한 — 날짜만(KST) */
  replyDeadline: string
  title: string
  brand: { name: string; profileImageUrl: string | null }
  /** 1 브랜드 소개 — 브랜드 프로필 소개(`Market.marketDescription`)와 같은 값 */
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

/**
 * 로그인한 승인 크리에이터가 답하러 들어왔을 때 서버가 한 일.
 * - REQUEST_CREATED = 제안서를 붙인 연결 요청을 요청함에 넣음(I5)
 * - ADDED_TO_THREAD = 이미 연결된 브랜드라 대화방에 제안서 카드로 넣음(I5a)
 */
export type InviteClaimResult =
  { kind: "REQUEST_CREATED" } | { kind: "ADDED_TO_THREAD"; threadId: number }
