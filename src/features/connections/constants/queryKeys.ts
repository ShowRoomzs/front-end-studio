export const CONNECTION_QUERY_KEYS = {
  REQUESTS: "connectionRequests",
  /** 요청함 상세(브랜드 소개 · 메시지 · 제안서 · 첨부) — 서버 없음 · 개발 서버 목업 */
  REQUEST_DETAIL: "connectionRequestDetail",
  /** 요청함 빈 화면의 내 쇼룸 아이디(@…) */
  MY_ACCOUNT_ID: "myAccountId",
} as const

export const THREAD_QUERY_KEYS = {
  THREAD_LIST: "threadList",
  THREAD_SUMMARY: "threadSummary",
  THREAD_MESSAGES: "threadMessages",
  /** 대화 헤더 — 브랜드 정보 · 진행 중 계약 · 공구 id */
  THREAD_HEADER: "threadHeader",
  /** 이슈 스레드의 고정 카드 · 제안 목록 · 권한 */
  THREAD_ADJUSTMENT: "threadAdjustment",
  /** 대화방의 받은 제안서 — 서버 없음 · 개발 서버 목업 */
  THREAD_PROPOSALS: "threadProposals",
  /** 이 브랜드와의 사전 검수 있는 체결 계약 + 보낸 초안(S20 ~ S23a) */
  DRAFT_CONTRACTS: "brandDraftContracts",
} as const
