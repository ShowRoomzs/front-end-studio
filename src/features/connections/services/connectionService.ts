import { apiInstance } from "@/common/lib/apiInstance"
import { seenSnapshot } from "@/common/utils/proposalUpdate"
import type { BaseParams, PageResponse } from "@/common/types/page"

/**
 * 연결 요청 1건의 상태 — 백엔드 `ConnectionRequestStatus`(61 설계서 1-2).
 * EXPIRED = 붙은 제안서의 회신 기한이 지남(배치 전이라도 서버가 EXPIRED로 내린다). CANCELED는 목록에 오지 않는다.
 *
 * 스튜디오는 **수신 측**이라 연결을 먼저 걸 수 없다 — 브랜드가 보낸 요청을 수락/거절만 한다(§14-2).
 */
export type ConnectionRequestStatus =
  "PENDING" | "ACCEPTED" | "REJECTED" | "EXPIRED" | "CANCELED"

/** 요청함 탭 — 기다리는 중 · 처리함(백엔드 `ConnectionRequestBox`) */
export type ConnectionRequestBox = "PENDING" | "PROCESSED"

/** 받은 요청 목록 한 줄(`ReceivedConnectionRequestItem` · 시안 S12 왼쪽) — 줄 = 브랜드 */
export interface ConnectionRequestItem {
  requestId: number
  status: ConnectionRequestStatus
  brand: {
    marketId: number
    name: string
    logoUrl: string | null
    /**
     * 지금 수락할 수 있는 브랜드인가 — false 면 [수락] 비활성 + 「현재 수락할 수 없는 요청」(요청 브랜드 정지 · 시안 13 R).
     * 상대의 정지 사실은 내리지 않는다 · [거절]은 그대로
     */
    available: boolean
  }
  /** 붙은 제안서 제목 — 없으면 null(미리보기 「연결 요청이 왔어요」) */
  proposalTitle: string | null
  requestedAt: string
  /** 회신 기한 — 제안서가 붙었을 때만 */
  replyDeadlineAt: string | null
  closedAt: string | null
}

/** 연결 요청 첨부(`ConnectionRequestAttachmentItem`) — 받기는 `…/connection-requests/attachments/{id}/download` */
export interface ConnectionRequestAttachment {
  attachmentId: number
  status: "PENDING" | "UPLOADED" | "REJECTED"
  name: string
  sizeBytes: number
  contentType: string
}

/** 받은 요청 상세(`ReceivedConnectionRequestDetail` · S12 · S12a) */
export interface ConnectionRequestDetail {
  requestId: number
  status: ConnectionRequestStatus
  /** BRAND(검색 · 제안 보내기) · INVITE(미가입 초대 링크) */
  origin: "BRAND" | "INVITE"
  requestedAt: string
  replyDeadlineAt: string | null
  closedAt: string | null
  brand: {
    marketId: number
    name: string
    logoUrl: string | null
    /** 브랜드 소개(1,000자) */
    intro: string | null
    siteUrl: string | null
  }
  message: string | null
  attachments: Array<ConnectionRequestAttachment>
  /** 붙은 제안서 요약 — 없으면 null. 문서는 `GET /v1/creator/proposal-sends/{sendId}` */
  proposal: {
    sendId: number
    title: string
    productCount: number
    /** DATES(날짜 지정) · DAYS(일수만) */
    periodType: string
    periodStart: string | null
    periodEnd: string | null
    periodText: string | null
  } | null
  /** 수락해 연결된 대화방 id */
  threadId: number | null
  actions: {
    canAccept: boolean
    canReject: boolean
    /** [제안서도 함께 수락] 체크를 보일지 */
    canAcceptWithProposal: boolean
  }
}

export interface AttachmentDownload {
  attachmentId: number
  downloadUrl: string
  originalName: string
  sizeBytes: number
  expiresInSeconds: number
}

export const connectionService = {
  /** 요청함 목록(`GET /v1/creator/connection-requests`) — box = 기다리는 중 · 처리함 */
  getRequests: async (
    params: BaseParams & { box: ConnectionRequestBox; keyword?: string }
  ) => {
    const { data } = await apiInstance.get<PageResponse<ConnectionRequestItem>>(
      "/creator/connection-requests",
      { params }
    )
    return data
  },

  getRequestDetail: async (requestId: number) => {
    const { data } = await apiInstance.get<ConnectionRequestDetail>(
      `/creator/connection-requests/${requestId}`
    )
    return data
  },

  /**
   * 수락(S12a · S12b) — 기본은 연결만. `acceptProposal`이면 붙어 온 제안서도 함께 수락한다(붙은 것이 없으면 400).
   * 수락하면 대화방이 열린다 — 응답의 `threadId`로 옮긴다.
   */
  accept: async (
    requestId: number,
    acceptProposal = false,
    snapshotId: number | null = null
  ) => {
    const { data } = await apiInstance.post<{
      requestId: number
      threadId: number
    }>(`/creator/connection-requests/${requestId}/accept`, {
      acceptProposal,
      ...(acceptProposal ? seenSnapshot(snapshotId) : {}),
    })
    return data
  },

  /** 거절(S12d) — 붙은 제안서도 함께 거절된다. 사유는 받지 않는다 */
  reject: async (requestId: number) => {
    await apiInstance.post(`/creator/connection-requests/${requestId}/reject`)
  },

  /** 요청 첨부 받기 — 5분짜리 서명 URL이라 누를 때마다 새로 받는다 */
  getAttachmentDownload: async (attachmentId: number) => {
    const { data } = await apiInstance.get<AttachmentDownload>(
      `/creator/connection-requests/attachments/${attachmentId}/download`
    )
    return data
  },

  /**
   * 내 계정 아이디(@…) — 요청함 빈 화면 「내 쇼룸 아이디 @… [복사]」(1220 §5 · 연결코드 대신).
   * 브랜드는 쇼룸명 · @아이디로 찾는다(Y-4) — 아이디는 `GET /v1/creator/profile`의 `accountId`다.
   */
  getMyAccountId: async () => {
    const { data } = await apiInstance.get<{ accountId: string | null }>(
      "/creator/profile"
    )
    return data.accountId ?? null
  },
}
