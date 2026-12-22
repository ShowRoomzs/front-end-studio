import { mockDelay, mockScenario } from "@/common/utils/devMock"
import type { ConnectionRequestItem } from "@/features/connections/services/connectionService"
import dayjs from "dayjs"

/*
  받은 제안서 · 연결 요청 상세(시안 04 S12 ~ S19a · 요청서 AB) — 서버에 아직 없다.

  백엔드 61 수정계획 §7-5: 제안서 · 연결 요청 메시지/첨부 · 상태 7종 · 자동 마감 · 초대는 별도 설계서로 새로 만든다.
  지금 `Connection`에는 메시지 · 첨부 · 제안서가 없고(`ConnectionRequestItem` = 브랜드 · 상태 · 요청 시각 · 수락 가능 여부),
  제안서 조회 · 수락 · 거절 API도 없다. 그래서 화면은 끝까지 만들어 두고 개발 서버만 이 목업으로 채운다.
  배포본은 모든 조회가 null을 돌려 — 요청 상세는 서버가 주는 칸(브랜드 · 받은 날)만, 대화방에는 제안서 카드 · [제안서]가
  나타나지 않는다. 없는 엔드포인트를 배포본에서 부르지 않는다.
*/

export const PROPOSALS_AVAILABLE = import.meta.env.DEV

/** 받은 제안서 상태 — 답하기 전 · 수락 · 거절 · 기한 지남 · 거둬들임(AB 상태 중 받는 쪽에 보이는 것) */
export type ProposalStatus =
  "PENDING" | "ACCEPTED" | "REJECTED" | "EXPIRED" | "WITHDRAWN"

/** 받은 길 — 연결 요청에 붙어 옴 · 연결된 뒤 대화로 받음 */
export type ProposalSource = "REQUEST" | "THREAD"

/** 제안서 · 요청 첨부(1개 20MB · PDF · JPG · PNG · 최대 3개) */
export interface ProposalFile {
  fileId: string
  name: string
  extension: string
  sizeBytes: number
}

export interface ProposalPriceRow {
  name: string
  /** 「구성 단품 · 2개 세트 · 3개 세트 외 2개」 */
  options: string | null
  listPrice: number
  groupBuyPrice: number
  /** 옵션마다 가격이 다르다(공구가 옆 *) */
  optionPriced: boolean
  discountRate: number
  rewardRate: number
  rewardPerUnit: number
}

export interface ProposalKv {
  label: string
  value: string
  sub?: string | null
}

/**
 * 제안서 문서(S19 · PDF 견본 v0.7과 같은 차례) — 받은 때 사본. 비운 섹션은 null · 빈 배열이고 줄째 빠진다.
 * PDF의 「회신 방법」(QR · 링크)은 스튜디오 안이라 이 화면에 없다.
 */
export interface ProposalDocument {
  recipientName: string
  proposedOn: string
  manager: string | null
  greeting: string | null
  brandIntro: Array<ProposalKv>
  products: Array<{
    name: string
    tagline: string | null
    points: Array<string>
  }>
  prices: Array<ProposalPriceRow>
  priceNote: string | null
  priceExtras: Array<ProposalKv>
  conditions: Array<ProposalKv>
  schedule: Array<{ label: string; date: string; note: string | null }>
  contentGuide: Array<ProposalKv>
  shipping: Array<ProposalKv>
  remarks: string | null
}

export interface ReceivedProposal {
  proposalId: number
  title: string
  brandName: string
  source: ProposalSource
  receivedAt: string
  /** 회신 기한(그날 23:59) — 지나면 자동 마감 */
  replyDueAt: string
  status: ProposalStatus
  /** 수락 · 거절 · 거둬들인 날 */
  respondedAt: string | null
  productCount: number
  /** 공구 기간(LocalDate) */
  periodStart: string
  periodEnd: string
  /** 패널 요약 · 확인 창 3줄 */
  summary: {
    product: string
    price: string
    reward: string
    sample: string | null
    shipping: string | null
  }
  /** 대화로 받은 제안서에 브랜드가 붙인 말(연결 요청의 메시지는 요청 쪽에 있다) */
  message: string | null
  files: Array<ProposalFile>
  document: ProposalDocument
}

/** 요청함 상세(S12) — 브랜드 소개 → 메시지 → 제안서 → 첨부 */
export interface RequestDetail {
  connectionId: number
  /** 브랜드 프로필 소개(1,000자) — 없으면 줄째 빠진다 */
  brandIntro: string | null
  siteUrl: string | null
  /** 브랜드가 쓴 메시지(200자) */
  message: string | null
  /** 제안서가 붙은 요청만 기한이 있다 */
  replyDueAt: string | null
  proposal: ReceivedProposal | null
  files: Array<ProposalFile>
  /** 처리한 요청의 처리일 */
  respondedAt: string | null
}

/** 대화방의 받은 제안서 — 첫 카드(수락한 연결 요청) + 받은 제안서 목록(최신이 맨 위) */
export interface ThreadProposals {
  firstCard: {
    requestedAt: string
    connectedAt: string
    message: string | null
    proposal: ReceivedProposal | null
    files: Array<ProposalFile>
  } | null
  proposals: Array<ReceivedProposal>
}

/* ───────────────────────── 개발 서버 목업 ───────────────────────── */

const day = (offset: number, time = "10:00") =>
  dayjs().add(offset, "day").format(`YYYY-MM-DDT${time}:00+09:00`)
const dateOnly = (offset: number) =>
  dayjs().add(offset, "day").format("YYYY-MM-DD")
const endOfDay = (offset: number) => day(offset, "23:59")

const WINTER_DOCUMENT: ProposalDocument = {
  recipientName: "뷰티 소연",
  proposedOn: day(-13),
  manager: "김○○ · md@oobrand.co.kr",
  greeting:
    "지난주 보습 루틴 영상 잘 봤어요. 건조한 날 전후를 보여 주시는 방식이 수분 크림과 잘 맞을 것 같아 제안드려요.",
  brandIntro: [
    {
      label: "소개",
      value:
        "건성·민감 피부를 위한 보습 스킨케어 브랜드예요. 피부 장벽 성분을 중심으로 순한 제품을 만들고, 전 제품 피부 자극 테스트를 마쳤어요.",
    },
    { label: "대표 실적", value: "누적 판매 12만 개 · 재구매율 38%" },
    { label: "공식 채널", value: "oobrand.co.kr" },
  ],
  products: [
    {
      name: "수분 크림 60ml",
      tagline: "세라마이드 5종 보습 크림",
      points: ["하루 종일 당김 없는 사용감", "피부 자극 테스트 완료"],
    },
    {
      name: "글로우 세럼 50ml",
      tagline: "세안 직후 한 방울로 끝나는 광채 세럼",
      points: ["끈적임 없이 빠르게 흡수"],
    },
    {
      name: "클렌징 폼 150ml",
      tagline: "약산성 · 세안 뒤 당김 없음",
      points: [],
    },
  ],
  prices: [
    {
      name: "수분 크림 60ml",
      options: "구성 단품 · 2개 세트 · 3개 세트 외 2개",
      listPrice: 28000,
      groupBuyPrice: 22400,
      optionPriced: true,
      discountRate: 20,
      rewardRate: 15,
      rewardPerUnit: 3360,
    },
    {
      name: "글로우 세럼 50ml",
      options: "구성 단품",
      listPrice: 32000,
      groupBuyPrice: 25600,
      optionPriced: false,
      discountRate: 20,
      rewardRate: 15,
      rewardPerUnit: 3840,
    },
    {
      name: "클렌징 폼 150ml",
      options: null,
      listPrice: 16000,
      groupBuyPrice: 13600,
      optionPriced: false,
      discountRate: 15,
      rewardRate: 12,
      rewardPerUnit: 1632,
    },
  ],
  priceNote: "옵션마다 가격이 달라요. 표의 공구가는 기본 옵션 기준이에요.",
  priceExtras: [
    { label: "가격 조건", value: "공구 기간에는 이 가격이 가장 낮아요" },
    { label: "소비자 혜택", value: "2만원 이상 구매 시 미니 토너 증정" },
  ],
  conditions: [
    {
      label: "리워드율",
      value: "공구가의 12~15%",
      sub: "상품별 리워드율은 위 표 · 협의할 수 있어요",
    },
    {
      label: "고정 지급비",
      value: "300,000원",
      sub: "판매 리워드와 별도로 드려요",
    },
    {
      label: "공구 기간",
      value: "01.12 ~ 01.18 (7일)",
      sub: "조율할 수 있어요",
    },
    {
      label: "샘플",
      value: "먼저 보내 드려요",
      sub: "수분 크림 60ml 본품 1개",
    },
    {
      label: "판매 방식",
      value: "쇼룸 링크로 판매",
      sub: "결제 · 주문 수집 · 교환 · 반품 응대는 브랜드가 해요",
    },
  ],
  schedule: [
    { label: "제안 검토 · 회신", date: "회신 기한까지", note: null },
    {
      label: "샘플 발송",
      date: "회신 뒤 3일 안",
      note: "수분 크림 60ml 본품 1개",
    },
    {
      label: "콘텐츠 초안 공유",
      date: "01.08까지",
      note: "올리기 전에 보내 주세요",
    },
    { label: "계약", date: "01.09까지", note: "전자 서명" },
    {
      label: "콘텐츠 게시",
      date: "01.12 오픈 당일",
      note: "예고 스토리 01.10",
    },
    { label: "공구 오픈 ~ 마감", date: "01.12 ~ 01.18", note: "7일" },
    {
      label: "리워드 지급",
      date: "공구 마감 뒤",
      note: "정산이 확정되면 지급",
    },
  ],
  contentGuide: [
    { label: "콘텐츠 · 수량", value: "릴스 1 · 스토리 2" },
    { label: "게시 유지", value: "공구 마감 뒤 30일" },
    { label: "강조할 점", value: "세안 직후 바르는 루틴, 건조한 날 전후 비교" },
    {
      label: "꼭 넣어 주세요",
      value: "@oobrand 계정 태그 · #○○브랜드 #겨울보습",
    },
    {
      label: "구매 링크",
      value: "스토리 링크 스티커 · 프로필 링크에 쇼룸 링크",
    },
    { label: "초안 수정", value: "초안 확인 뒤 수정 요청 1회" },
    { label: "피해야 할 표현", value: "「아토피 개선」 「여드름 치료」" },
    { label: "가격 공개", value: "게시물에 공구가를 적어도 돼요" },
    { label: "2차 활용", value: "6개월 · 브랜드 채널, 광고, 상세페이지" },
    { label: "광고 표기", value: "게시물 첫 줄에 「유료광고 포함」" },
  ],
  shipping: [
    { label: "배송비", value: "무료 (제주 · 도서산간 3,000원 추가)" },
    {
      label: "발송 기한",
      value: "공구 마감 후 3영업일 이내 (주말 · 공휴일 빼고)",
    },
    { label: "준비 수량", value: "500개 (상품 합계)" },
  ],
  remarks:
    "수량이 더 필요하면 말씀해 주세요. 추가 입고 일정을 맞춰 드릴게요.\n제안서 내용은 외부에 공유하지 말아 주세요.",
}

const FILE_INTRO: ProposalFile = {
  fileId: "mock-file-1",
  name: "브랜드소개서_겨울.pdf",
  extension: "pdf",
  sizeBytes: 2.4 * 1024 * 1024,
}
const FILE_CUT: ProposalFile = {
  fileId: "mock-file-2",
  name: "겨울보습라인_상세컷.jpg",
  extension: "jpg",
  sizeBytes: 1.1 * 1024 * 1024,
}

function requestProposal(brandName: string, id: number): ReceivedProposal {
  return {
    proposalId: id,
    title: "겨울 보습 라인 공구 제안",
    brandName,
    source: "REQUEST",
    receivedAt: day(-13),
    replyDueAt: endOfDay(1),
    status: "PENDING",
    respondedAt: null,
    productCount: 3,
    periodStart: dateOnly(21),
    periodEnd: dateOnly(27),
    summary: {
      product: "수분 크림 60ml 외 2종",
      price: "13,600원부터 · 정가 대비 최대 20% 할인",
      reward: "판매 금액의 12~15% + 고정 지급비 30만 원",
      sample: "수분 크림 60ml 본품 1개",
      shipping: "무료배송 · 공구 마감 후 3영업일 이내 발송",
    },
    message: null,
    files: [FILE_INTRO, FILE_CUT],
    document: WINTER_DOCUMENT,
  }
}

function threadProposal(brandName: string, id: number): ReceivedProposal {
  return {
    proposalId: id,
    title: "글로우 세럼 단독 공구 제안",
    brandName,
    source: "THREAD",
    receivedAt: day(-8, "15:20"),
    replyDueAt: endOfDay(6),
    status: "PENDING",
    respondedAt: null,
    productCount: 1,
    periodStart: dateOnly(42),
    periodEnd: dateOnly(48),
    summary: {
      product: "글로우 세럼 50ml",
      price: "25,600원 · 정가 대비 20% 할인",
      reward: "판매 금액의 15%",
      sample: "글로우 세럼 50ml 본품 1개",
      shipping: "무료배송 · 공구 마감 후 3영업일 이내 발송",
    },
    message: "세럼도 같이 해 보시면 좋을 것 같아 따로 제안서 보내 드려요.",
    files: [],
    document: {
      ...WINTER_DOCUMENT,
      proposedOn: day(-8),
      products: WINTER_DOCUMENT.products.slice(1, 2),
      prices: WINTER_DOCUMENT.prices.slice(1, 2),
      priceNote: null,
    },
  }
}

/** 개발 서버 목업 저장소 — 수락 · 거절이 화면에 남도록 메모리에 든다(새로고침하면 처음으로) */
const threadStore = new Map<number, ThreadProposals>()
const requestStore = new Map<number, RequestDetail>()

function mockThread(threadId: number, brandName: string): ThreadProposals {
  const cached = threadStore.get(threadId)
  if (cached) return cached
  const first = requestProposal(brandName, threadId * 10 + 1)
  const second = threadProposal(brandName, threadId * 10 + 2)
  const value: ThreadProposals = {
    firstCard: {
      requestedAt: day(-13, "11:00"),
      connectedAt: day(-12, "09:30"),
      message:
        "소연님, 지난주 올리신 겨울 보습 루틴 영상 잘 봤어요. 저희 수분 크림 라인과 결이 잘 맞을 것 같아 공구를 제안드려요. 제안서 보시고 편하게 답 주세요.",
      proposal: first,
      files: [FILE_INTRO, FILE_CUT],
    },
    proposals: [second, first],
  }
  threadStore.set(threadId, value)
  return value
}

function mockRequest(item: ConnectionRequestItem): RequestDetail {
  const cached = requestStore.get(item.connectionId)
  if (cached) return cached
  const withProposal = Math.abs(item.connectionId) % 2 === 0
  const proposal = withProposal
    ? {
        ...requestProposal(item.marketName, item.connectionId * 10),
        title: "데일리 선크림 공구 제안",
        productCount: 2,
        summary: {
          product: "데일리 선크림 50ml 외 1종",
          price: "19,800원부터 · 정가 대비 최대 25% 할인",
          reward: "판매 금액의 15%",
          sample: "데일리 선크림 50ml 본품 1개",
          shipping: "무료배송 · 공구 마감 후 3영업일 이내 발송",
        },
        receivedAt: item.requestedAt,
        replyDueAt: endOfDay(7),
      }
    : null
  const value: RequestDetail = {
    connectionId: item.connectionId,
    brandIntro: withProposal
      ? "매일 바르기 편한 선케어를 만드는 브랜드예요. 백탁 없이 가볍게 발리는 선크림과 톤업 선크림을 중심으로, 민감한 피부도 쓸 수 있게 전 제품 피부 자극 테스트를 마쳤어요. 2022년부터 자사몰과 오프라인 편집숍에서 판매하고 있고, 누적 판매 8만 개를 넘었어요. 올해부터 인플루언서 공구로 판매 채널을 넓히고 있어요. 출근 전 루틴, 야외 활동처럼 생활 속 장면에서 쓰는 모습을 보여 주실 분과 오래 함께하고 싶어요."
      : "식물 유래 성분만 쓰는 비건 바디케어 브랜드예요. 바디워시와 바디로션을 만들어요.",
    siteUrl: "https://www.showroomz.co.kr",
    message: withProposal
      ? "소연님, 선케어 브랜드예요. 출근 전 루틴 영상 보고 연락드려요. 가볍게 발리는 선크림이라 영상 분위기와 잘 맞을 것 같아요. 제안서 보시고 편하게 답 주세요."
      : "안녕하세요, 비건 바디케어 브랜드예요. 바디 루틴 콘텐츠를 같이 만들어 보고 싶어 연락드려요. 조건은 대화로 자세히 말씀드릴게요.",
    replyDueAt: proposal?.replyDueAt ?? null,
    proposal,
    files: withProposal
      ? [{ ...FILE_INTRO, fileId: "mock-file-3", name: "브랜드소개.pdf" }]
      : [],
    respondedAt: item.status === "REQUESTED" ? null : item.requestedAt,
  }
  requestStore.set(item.connectionId, value)
  return value
}

/** `?mock=requests` — 받은 요청이 없는 개발 계정에서도 S12 ~ S12d를 볼 수 있게(음수 id = 목업 전용) */
const mockRequestItems: Array<ConnectionRequestItem> = [
  {
    connectionId: -2,
    marketId: -2,
    marketName: "데일리코스",
    marketImageUrl: null,
    status: "REQUESTED",
    requestedAt: day(-1),
    acceptable: true,
  },
  {
    connectionId: -1,
    marketId: -1,
    marketName: "퓨어랩",
    marketImageUrl: null,
    status: "REQUESTED",
    requestedAt: day(-8),
    acceptable: true,
  },
  {
    connectionId: -4,
    marketId: -4,
    marketName: "글로우랩",
    marketImageUrl: null,
    status: "CONNECTED",
    requestedAt: day(-13),
    acceptable: true,
  },
  {
    connectionId: -3,
    marketId: -3,
    marketName: "리프디어",
    marketImageUrl: null,
    status: "REJECTED",
    requestedAt: day(-20),
    acceptable: true,
  },
]

export const isMockRequest = (connectionId: number) => connectionId < 0

/** 개발 서버 `?mock=requests`일 때만 목업 요청 목록 — 그 밖에는 null(서버 목록 그대로) */
export function mockRequestList(): Array<ConnectionRequestItem> | null {
  return PROPOSALS_AVAILABLE && mockScenario() === "requests"
    ? mockRequestItems
    : null
}

/* ───────────────────────── 조회 · 응답 ───────────────────────── */

export const proposalService = {
  /** 요청함 상세 — 배포본은 null(서버가 주는 브랜드 · 받은 날만 그린다) */
  getRequestDetail: async (
    item: ConnectionRequestItem
  ): Promise<RequestDetail | null> => {
    if (!PROPOSALS_AVAILABLE) return null
    return mockDelay(mockRequest(item))
  },

  /** 대화방의 받은 제안서 — 배포본은 null(카드 · [제안서] 없음) */
  getThreadProposals: async (
    threadId: number,
    brandName: string
  ): Promise<ThreadProposals | null> => {
    if (!PROPOSALS_AVAILABLE || threadId % 3 === 0) return null
    return mockDelay(mockThread(threadId, brandName))
  },

  /** 받은 제안서 수락 · 거절(S16 · S17) — 되돌릴 수 없다. 개발 서버 목업만 */
  respond: async (proposalId: number, action: "accept" | "reject") => {
    if (!PROPOSALS_AVAILABLE) {
      throw new Error("제안서 응답은 아직 준비 중이에요")
    }
    const status = action === "accept" ? "ACCEPTED" : "REJECTED"
    const respondedAt = dayjs().format()
    const patch = (proposal: ReceivedProposal | null) => {
      if (proposal?.proposalId === proposalId) {
        proposal.status = status
        proposal.respondedAt = respondedAt
      }
    }
    threadStore.forEach(thread => {
      thread.proposals.forEach(patch)
      patch(thread.firstCard?.proposal ?? null)
    })
    requestStore.forEach(request => patch(request.proposal))
    return mockDelay(undefined)
  },

  /** 목업 요청 처리 — `?mock=requests`의 음수 id만 */
  respondMockRequest: async (
    connectionId: number,
    action: "accept" | "reject"
  ) => {
    const item = mockRequestItems.find(
      request => request.connectionId === connectionId
    )
    if (item) {
      item.status = action === "accept" ? "CONNECTED" : "REJECTED"
    }
    const detail = requestStore.get(connectionId)
    if (detail) {
      detail.respondedAt = dayjs().format()
    }
    return mockDelay(undefined)
  },
}
