import { parseServerDateTime } from "@/common/utils/formatDate"
import { apiInstance } from "@/common/lib/apiInstance"
import { creatorContractService } from "@/features/contracts/services/creatorContractService"
import type {
  ContractStatus,
  CreatorContractDetailResponse,
} from "@/features/contracts/types"
import dayjs from "dayjs"

/**
 * 콘텐츠 초안 보내기(시안 04 S20 ~ S23a · 요청서 Z-4) — 서버 초안 제출(`POST /v1/creator/contracts/{id}/draft-submissions`)은 있다.
 *
 * 보내는 순서: 대화방 첨부 업로드 → 대화방 메시지(「콘텐츠 초안 · {제목}」 + 파일) → 초안 제출(제목 · 메모 · 그 메시지 id).
 * 대화방은 계약 상세의 `draftSubmissions[].threadMessageId`로 그 메시지를 초안 카드로 그린다. 목록 미리보기는 메시지 글자라
 * 시안의 「콘텐츠 초안 · {초안 제목}」이 그대로 나온다. 보낸 초안은 고치거나 지울 수 없다(수정 · 삭제 API도 없다).
 */

/** 서버 `ContractDetailResponse.DraftSubmission`(스튜디오 계약 상세에 같은 모양으로 온다) */
export interface DraftSubmission {
  submissionId: number
  title: string
  /** 제출 = 브랜드 수령 시각 */
  submittedAt: string
  /** 회신 기한 — 수령 + 3영업일의 끝. 지나면 승인 간주 */
  reviewDueAt: string
  status:
    | "PENDING"
    | "APPROVED"
    | "REVISION_REQUESTED"
    | "DEEMED_APPROVED"
    | (string & {})
  statusLabel: string
  threadMessageId: number | null
  note: string | null
  decidedAt: string | null
  /** 수정 요청 내용 */
  decisionNote: string | null
  approvalId: number | null
}

/** 이 브랜드와의 사전 검수 있는 체결 계약 하나 */
export interface DraftContract {
  contractId: number
  contractNumber: string
  title: string
  brandName: string
  /** 공구 종료 시각(UTC 순간) — 없으면 null. 연장되면 계약의 기간은 그대로다 */
  endAt: string | null
  /** 지금 초안을 보낼 수 있는가 — 체결 ~ 공구 종료(12.31) · 의무가 살아 있음 */
  canSend: boolean
  submissions: Array<DraftSubmission>
}

/** 체결(양측 서명 = 성립) 뒤 상태 — 공구 생성 대기 · 체결완료. 서버도 성립 전 제출은 409다 */
const ESTABLISHED: Array<ContractStatus> = ["CONCLUSION_PENDING", "CONCLUDED"]

type DetailWithDrafts = CreatorContractDetailResponse & {
  draftSubmissions?: Array<DraftSubmission>
}

function toDraftContract(detail: DetailWithDrafts): DraftContract {
  const endAt = detail.period.endAt
  return {
    contractId: detail.contractId,
    contractNumber: detail.contractNumber,
    title: detail.title,
    brandName: detail.brand.name,
    endAt,
    canSend:
      detail.content.obligationAlive &&
      (endAt === null || dayjs().isBefore(parseServerDateTime(endAt))),
    submissions: detail.draftSubmissions ?? [],
  }
}

export const draftService = {
  /**
   * 이 브랜드와의 사전 검수 있는 체결 계약 + 보낸 초안. 계약 목록(브랜드명 검색)에서 체결 뒤 상태만 골라 상세를 읽는다 —
   * 사전 검수 여부 · 공구 종료 · 보낸 초안은 상세에만 있다. 보통 한두 건이다.
   */
  getBrandDraftContracts: async (
    brandName: string,
    threadId: number
  ): Promise<Array<DraftContract>> => {
    const list = await creatorContractService.getList({
      tab: "ALL",
      keyword: brandName,
      sort: "RECEIVED_DESC",
      page: 1,
      size: 50,
    })
    const candidates = list.content.filter(
      item => item.brandName === brandName && ESTABLISHED.includes(item.status)
    )
    const details = await Promise.all(
      candidates.map(
        item =>
          creatorContractService.getDetail(item.contractId, {
            tab: "ALL",
            keyword: "",
            sort: "RECEIVED_DESC",
          }) as Promise<DetailWithDrafts>
      )
    )
    return details
      .filter(
        detail =>
          detail.content.preReview === true &&
          // 같은 이름의 다른 브랜드를 거른다 — 계약 상세는 이 대화방 id를 준다
          (detail.brand.threadId === null || detail.brand.threadId === threadId)
      )
      .map(toDraftContract)
  },

  /** 초안 제출 — 제목 100자 · 메모 300자(서버 검증과 같다). 응답은 계약 상세 */
  submit: async (
    contractId: number,
    body: { title: string; threadMessageId: number; note?: string }
  ) => {
    const { data } = await apiInstance.post<DetailWithDrafts>(
      `/creator/contracts/${contractId}/draft-submissions`,
      body
    )
    return data
  },
}
