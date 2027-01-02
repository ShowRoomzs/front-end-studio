import { apiInstance } from "@/common/lib/apiInstance"
import {
  proposalPeriodText,
  type SaleMethod,
} from "@/common/utils/proposalContent"
import { seenSnapshot } from "@/common/utils/proposalUpdate"
import type { ConnectionRequestAttachment } from "@/features/connections/services/connectionService"
import {
  buildProposalDocument,
  buildProposalSummary,
  type ProposalSnapshotContent,
} from "@/features/connections/utils/proposalDocument"

/*
  받은 제안서(시안 04 S14 ~ S19a · 61 AB 설계서 7-4) — `GET /v1/creator/proposal-sends/{sendId}` 한 건이 보낸 때 사본 전체 + 상태다.
  대화방 제안 패널은 `GET /v1/creator/threads/{threadId}/proposals`(이 브랜드에게 받은 건 · 최신 순)로 고르고, 패널 요약 · 문서는
  건마다 상세를 읽어 그린다. 카드(S14 첫 카드 · 제안서 카드 · 회색 한 줄)는 메시지 목록의 시스템 카드다(`MessageCard.proposal`).
*/

/** 서버 보낸 건 상태 — 백엔드 `ProposalSendStatus`. LINK_OPENED · APPLIED는 미가입 건이라 스튜디오에서는 기다리는 중으로 본다 */
export type ProposalSendStatus =
  | "PENDING"
  | "LINK_OPENED"
  | "APPLIED"
  | "ACCEPTED"
  | "REJECTED"
  | "EXPIRED"
  | "CANCELED"

/** 보낸 길 — 백엔드 `ProposalSendChannel`. 스튜디오에 오는 것은 연결 요청 · 대화방 */
export type ProposalSendChannel =
  | "CONNECTION_REQUEST"
  | "THREAD"
  | "PDF"
  | "LINK"
  | "GUIDE_TEXT"
  | "PUBLIC_LINK"

/** 보낸 제안 상세(`ProposalSendDetailResponse` — 스튜디오 판은 `brand`가 차고 `recipient`가 null. `content.contact`의 전화는 브랜드가 보여 주기를 켠 때만 · 탈퇴한 브랜드면 contact가 null) */
export interface ProposalSendDetail {
  sendId: number
  proposalId: number
  status: ProposalSendStatus
  channel: ProposalSendChannel
  sentAt: string
  replyDeadlineAt: string | null
  /** 상태 날짜(수락 · 거절 · 취소 · 마감) */
  statusAt: string | null
  brand: {
    type: string
    id: number | null
    name: string
    imageUrl: string | null
    withdrawn: boolean
  } | null
  threadId: number | null
  connectionRequestId: number | null
  /** 연결 요청 첨부(연결 요청으로 보낸 건만) */
  attachments: Array<ConnectionRequestAttachment>
  content: ProposalSnapshotContent
  /** 보낼 때 적은 인사말 — 없으면 null · 옛 서버에는 없다 */
  message?: string | null
  /** 지금 내용의 사본 번호 · 브랜드가 마지막으로 수정한 시각(수정한 적 없으면 null) */
  snapshotId: number | null
  contentModifiedAt: string | null
  actions: {
    /** [거절] [수락] — 기다리는 중 · 기한 안 · 연결됨(요청함 건은 요청함에서) */
    canRespond: boolean
    /** 요청함에서 답해야 하는 건 — 연결 요청이 아직 기다리는 중 */
    answerInRequestInbox: boolean
    canCancel: boolean
    canCreateContract: boolean
  }
}

/** 대화방 제안 패널 한 줄(`ProposalSendSummaryItem`) */
export interface ProposalSendSummaryItem {
  sendId: number
  proposalId: number
  /** 「글로우 세럼 50ml 공구 제안」 */
  name: string
  saleMethod: SaleMethod
  sentAt: string
  channel: ProposalSendChannel
  status: ProposalSendStatus
  replyDeadlineAt: string | null
  statusAt: string | null
  productCount: number
  unitRewardMin: number | null
  unitRewardMax: number | null
  snapshotId: number | null
  contentModifiedAt: string | null
}

/** 받은 제안서 상태(화면) — 답하기 전 · 수락 · 거절 · 기한 지남 · 거둬들임(서버 CANCELED) */
export type ProposalStatus =
  "PENDING" | "ACCEPTED" | "REJECTED" | "EXPIRED" | "WITHDRAWN"

/** 받은 길 — 연결 요청에 붙어 옴 · 연결된 뒤 대화로 받음 */
export type ProposalSource = "REQUEST" | "THREAD"

/** 제안서 · 요청 첨부(1개 20MB · PDF · JPG · PNG · 최대 3개) — 누르면 요청 첨부 받기 */
export interface ProposalFile {
  attachmentId: number
  name: string
  extension: string
  sizeBytes: number
}

export interface ProposalPriceRow {
  name: string
  imageUrl: string | null
  /** 상품 소개 — 안 적었으면 null */
  introduction: string | null
  /** 「구성 단품」 — 옵션이 하나일 때만 */
  options: string | null
  listPrice: number | null
  groupBuyPrice: number | null
  discountRate: number | null
  rewardPerUnit: number | null
  /** 옵션마다 한 줄 — 옵션이 둘 이상일 때만(첫 줄이 기본 옵션) */
  optionRows: Array<{
    name: string
    groupBuyPrice: number | null
    rewardPerUnit: number | null
  }> | null
}

export interface ProposalKv {
  label: string
  value: string
  sub?: string | null
  /** 굵게 · 먼저 볼 조건은 파랗게(시안 `.kv td b` · `b.ac`) */
  tone?: "bold" | "key"
  /** 값을 누르면 새 창에서 열 주소(공식 채널) */
  href?: string | null
}

/**
 * 제안서 문서(S19 · 서버 PDF 템플릿과 같은 차례) — 받은 때 사본. 비운 섹션은 null · 빈 배열이고 줄째 빠진다.
 * PDF의 「회신 방법」(QR · 링크)은 스튜디오 안이라 이 화면에 없다.
 */
export interface ProposalDocument {
  /** 받는 분 — 스튜디오 판 사본에는 없다(null이면 줄을 그리지 않는다) */
  recipientName: string | null
  proposedOn: string
  manager: string | null
  greeting: string | null
  brandIntro: Array<ProposalKv>
  prices: Array<ProposalPriceRow>
  priceExtras: Array<ProposalKv>
  conditions: Array<ProposalKv>
  shipping: Array<ProposalKv>
  remarks: string | null
}

export interface ReceivedProposal {
  sendId: number
  title: string
  brandName: string
  brandImageUrl: string | null
  source: ProposalSource
  receivedAt: string
  /** 보고 있는 내용의 사본 번호 — 수락할 때 함께 보낸다 */
  snapshotId: number | null
  /** 브랜드가 마지막으로 수정한 시각 — 수정한 적 없으면 null */
  modifiedAt: string | null
  /** 회신 기한(그날 23:59) — 지나면 자동 마감. 서버가 주지 않으면 null */
  replyDueAt: string | null
  status: ProposalStatus
  /** 수락 · 거절 · 거둬들인 날 */
  respondedAt: string | null
  /** [거절] [수락]을 그릴지 — 서버 `actions.canRespond` */
  canRespond: boolean
  /** 연결 요청이 아직 기다리는 중이라 요청함에서 답해야 한다 */
  answerInRequestInbox: boolean
  productCount: number
  /** 희망 공구 기간 — 「1월 12일 ~ 1월 18일 (7일)」 */
  period: string | null
  /** 공구 전용 링크로 판매하면 SHOWROOMZ에서 계약하지 않는다 */
  saleMethod: SaleMethod
  /** 패널 요약 · 확인 창 3줄 */
  summary: {
    product: string
    price: string
    reward: string
    sample: string | null
    shipping: string | null
  }
  files: Array<ProposalFile>
  document: ProposalDocument
}

const toStatus = (status: ProposalSendStatus): ProposalStatus => {
  switch (status) {
    case "ACCEPTED":
    case "REJECTED":
    case "EXPIRED":
      return status
    case "CANCELED":
      return "WITHDRAWN"
    default:
      return "PENDING"
  }
}

const extensionOf = (name: string) => {
  const dot = name.lastIndexOf(".")
  return dot < 0 ? "" : name.slice(dot + 1).toLowerCase()
}

export const toProposalFile = (
  attachment: Pick<
    ConnectionRequestAttachment,
    "attachmentId" | "name" | "sizeBytes"
  >
): ProposalFile => ({
  attachmentId: attachment.attachmentId,
  name: attachment.name,
  extension: extensionOf(attachment.name),
  sizeBytes: attachment.sizeBytes,
})

/** 상세 응답 → 화면 모델 */
export function toReceivedProposal(
  detail: ProposalSendDetail
): ReceivedProposal {
  const content = detail.content
  const status = toStatus(detail.status)
  return {
    sendId: detail.sendId,
    title: content.name ?? "",
    brandName: detail.brand?.name ?? content.brand?.name ?? "",
    brandImageUrl: detail.brand?.imageUrl ?? content.brand?.logoUrl ?? null,
    source: detail.channel === "CONNECTION_REQUEST" ? "REQUEST" : "THREAD",
    receivedAt: detail.sentAt,
    snapshotId: detail.snapshotId,
    modifiedAt: detail.contentModifiedAt,
    replyDueAt: detail.replyDeadlineAt,
    status,
    respondedAt: status === "PENDING" ? null : detail.statusAt,
    canRespond: detail.actions.canRespond,
    answerInRequestInbox: detail.actions.answerInRequestInbox,
    productCount: content.items?.length ?? 0,
    period: proposalPeriodText(content.conditions?.period),
    saleMethod: content.saleMethod ?? "SHOWROOM",
    summary: buildProposalSummary(content),
    files: (detail.attachments ?? []).map(toProposalFile),
    document: buildProposalDocument(content, detail),
  }
}

export const proposalService = {
  /** 받은 제안 한 건 — 보낸 때 사본 + 상태(남의 건은 404) */
  getDetail: async (sendId: number) => {
    const { data } = await apiInstance.get<ProposalSendDetail>(
      `/creator/proposal-sends/${sendId}`
    )
    return data
  },

  /** 대화방 제안 패널(S15) — 이 브랜드에게 받은 건(최신 순) */
  getThreadProposals: async (threadId: number) => {
    const { data } = await apiInstance.get<Array<ProposalSendSummaryItem>>(
      `/creator/threads/${threadId}/proposals`
    )
    return data
  },

  /** 받은 제안서 수락 · 거절(S16 · S17) — 되돌릴 수 없다. 요청함에 붙은 건은 요청함에서 답한다(서버 409) */
  respond: async (
    sendId: number,
    action: "accept" | "reject",
    snapshotId: number | null
  ) => {
    const { data } = await apiInstance.post<ProposalSendDetail>(
      `/creator/proposal-sends/${sendId}/${action}`,
      action === "accept" ? seenSnapshot(snapshotId) : undefined
    )
    return data
  },

  /**
   * 제안서 PDF 내려받기 — 스튜디오 판(회신 방법 없음). 파일 이름은 서버 헤더를 먼저 읽고, 비어 오면 서버 규칙
   * 「{브랜드}_{이름}_제안서.pdf」(`ProposalPdfService.filename`)로 만든다.
   */
  downloadPdf: async (
    proposal: Pick<ReceivedProposal, "sendId" | "brandName" | "title">
  ) => {
    const response = await apiInstance.get<Blob>(
      `/creator/proposal-sends/${proposal.sendId}/pdf`,
      { responseType: "blob", suppressErrorToast: true }
    )
    const disposition = response.headers["content-disposition"] as
      string | undefined
    const match = disposition?.match(/filename\*=UTF-8''([^;]+)/i)
    const filename = match
      ? decodeURIComponent(match[1])
      : `${proposal.brandName}_${proposal.title}_제안서.pdf`.replace(
          /[\\/:*?"<>|\r\n]/g,
          "_"
        )
    const url = URL.createObjectURL(response.data)
    const anchor = document.createElement("a")
    anchor.href = url
    anchor.download = filename
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
  },
}
