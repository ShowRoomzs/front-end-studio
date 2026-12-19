import { apiInstance } from "@/common/lib/apiInstance"
import type { PageResponse } from "@/common/types/page"
import { mockScenario } from "@/common/utils/devMock"
import { paramsToSearchParams } from "@/common/utils/paramsToSearchParams"
import {
  SETTLEMENT_ALL_STATUSES,
  SETTLEMENT_STATUSES,
  type AdjustmentPreviewResponse,
  type AdjustmentRequestBody,
  type AdjustmentRequestResponse,
  type CashReceiptSubmitBody,
  type CreatorProfileTaxInfo,
  type SettlementDetail,
  type SettlementItem,
  type SettlementListItem,
  type SettlementListParams,
  type SettlementStatus,
  type SettlementSummary,
  type TaxInvoiceSubmitBody,
  type TaxInvoiceSubmitResponse,
} from "@/features/settlement/types"
import axios from "axios"

/*
  쇼룸 스튜디오 정산 관리 — back-end `CreatorSettlementController`(`/v1/creator/settlements`)
  · `CreatorSettlementAdjustmentController`(`/v1/creator`).

  조회 전용 화면이다. 쓰기는 [정산 조정 요청](POST adjustment)과 사업자 세금계산서 파일 [제출](POST tax-invoice)
  둘뿐이고, 협의 응답(proposals · accept · reject)은 이슈 스레드 화면의 몫이라 여기서 부르지 않는다.

  간이과세자(세금계산서 발급 불가) 현금영수증(시안 10 rev.6 D6 ~ D6c)은 서버에 증빙 유형 · 상태 · 제출 · 파일
  API가 아직 없다(12.10 백엔드용 2-2 요청). **개발 서버에서만** 상세 주소에 `?mock=d6 | d6a | d6b | d6c | d6c-auto`를
  붙이면 목업(`settlement.mock.ts` · 동적 import라 배포 번들에 없다)으로 그리고, 제출 · 파일도 목업으로 동작한다.
  배포본은 실 API만 부르고 제출 · 파일은 「준비 중」으로 잠근다(`CASH_RECEIPT_API_READY`).
*/

const BASE_URL = "/creator/settlements"

/** 개발 서버 `?mock=` — 현금영수증 갈래(D6 ~ D6c) */
const CASH_RECEIPT_MOCK = /^d6(a|b|c|c-auto)?$/

/** 배포본에서 현금영수증 API를 부르면 — 서버에 아직 없다 */
const cashReceiptNotReady = () =>
  new SettlementApiError({
    code: "CASH_RECEIPT_NOT_READY",
    serverMessage: "현금영수증 제출은 준비 중이에요.",
    fallback: "현금영수증 제출은 준비 중이에요.",
  })

const SORTS: ReadonlyArray<string> = ["CREATED_DESC", "PAYOUT_DESC"]

/** 상태 칩이 전부 켜진 기본 화면 = 파라미터 없음(서버 「비면 전체」). 주소에 남은 옛 값(상태 · 정렬)은 버린다 — 서버가 400을 낸다 */
function toListSearchParams(params: SettlementListParams) {
  const selected = ([] as Array<string>)
    .concat(params.status)
    .filter((value): value is SettlementStatus =>
      (SETTLEMENT_ALL_STATUSES as ReadonlyArray<string>).includes(value)
    )
  // 시안 4종이 다 켜져 있으면 「전체」 — 분배 실패 칩은 건이 있을 때만 보여 주소에 없을 수 있다
  const isAll = SETTLEMENT_STATUSES.every(status => selected.includes(status))
  return paramsToSearchParams({
    status: isAll ? [] : selected,
    keyword: params.keyword.trim(),
    sort: SORTS.includes(params.sort) ? params.sort : null,
    page: params.page,
    size: params.size,
  })
}

/**
 * 서버 에러 코드를 든 에러 — 다운로드는 응답이 Blob이라 `response.data.code`를 바로 읽을 수 없어
 * 본문을 JSON으로 풀어 이 형태로 바꾼다. 호출부는 `code`로 문구를 고른다.
 */
export class SettlementApiError extends Error {
  readonly code: string | undefined
  readonly status: number | undefined
  /** 서버 `ErrorResponse.message` — 본문이 없으면(네트워크 · 5xx 게이트웨이) undefined */
  readonly serverMessage: string | undefined

  constructor(params: {
    code?: string
    status?: number
    serverMessage?: string
    fallback: string
  }) {
    super(params.serverMessage ?? params.fallback)
    this.name = "SettlementApiError"
    this.code = params.code
    this.status = params.status
    this.serverMessage = params.serverMessage
  }
}

async function toSettlementApiError(error: unknown) {
  if (!axios.isAxiosError(error)) return error
  const status = error.response?.status
  let body: unknown = error.response?.data
  if (body instanceof Blob) {
    try {
      body = JSON.parse(await body.text())
    } catch {
      body = null
    }
  }
  const { code, message } = (body ?? {}) as {
    code?: string
    message?: string
  }
  return new SettlementApiError({
    code,
    status,
    serverMessage: message,
    fallback: error.message,
  })
}

/**
 * 서버 파일명(Content-Disposition)을 먼저 읽고, 헤더가 비어 오면(옛 서버는 CORS가 이 헤더를 숨겼다)
 * 대체 이름을 서버 규칙과 같게 만든다(`SettlementStatementExcel` · `WithholdingReceiptGenerator`
 * · `CreatorSettlementDocumentService`).
 */
function filenameFrom(disposition: string | undefined, fallback: string) {
  const match = disposition?.match(/filename\*=UTF-8''([^;]+)/i)
  return match ? decodeURIComponent(match[1]) : fallback
}

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

/** 파일 다운로드 — 실패는 화면이 코드별 문구를 띄우므로 전역 토스트를 끈다 */
async function download(url: string, fallbackName: string) {
  try {
    const response = await apiInstance.get<Blob>(url, {
      responseType: "blob",
      suppressErrorToast: true,
    })
    saveBlob(
      response.data,
      filenameFrom(
        response.headers["content-disposition"] as string | undefined,
        fallbackName
      )
    )
  } catch (error) {
    throw await toSettlementApiError(error)
  }
}

export const settlementService = {
  getList: async (params: SettlementListParams) => {
    const { data } = await apiInstance.get<PageResponse<SettlementListItem>>(
      BASE_URL,
      { params: toListSearchParams(params) }
    )
    return data
  },

  /** KPI · 상태 칩 건수 · GNB 배지 — 검색 조건과 무관한 전체 기준 */
  getSummary: async () => {
    const { data } = await apiInstance.get<SettlementSummary>(
      `${BASE_URL}/summary`
    )
    return data
  },

  getDetail: async (settlementId: number) => {
    const scenario = mockScenario()
    if (import.meta.env.DEV && scenario && CASH_RECEIPT_MOCK.test(scenario)) {
      const mock =
        await import("@/features/settlement/services/settlement.mock")
      if (mock.isCashReceiptMockScenario(scenario)) {
        return mock.mockCashReceiptDetail(settlementId, scenario)
      }
    }
    const { data } = await apiInstance.get<SettlementDetail>(
      `${BASE_URL}/${settlementId}`,
      // 남의 정산 · 없음은 404 — 화면이 「찾을 수 없음」을 그린다
      { suppressErrorToast: true }
    )
    return data
  },

  /** 명세 전체(페이지) — 상태와 무관하게 열린다(확인 기간 중 검산용 · 다운로드는 확정 후) */
  getItems: async (settlementId: number, page: number, size: number) => {
    const { data } = await apiInstance.get<PageResponse<SettlementItem>>(
      `${BASE_URL}/${settlementId}/items`,
      { params: { page, size } }
    )
    return data
  },

  /** 확정 전이면 409 SETTLEMENT_STATEMENT_NOT_READY · 서버 파일명 `정산명세_{정산번호}.xlsx` */
  downloadItems: (settlementId: number, settlementNumber: string) =>
    download(
      `${BASE_URL}/${settlementId}/items/download`,
      `정산명세_${settlementNumber}.xlsx`
    ),

  /** 생성 전이면 409 SETTLEMENT_RECEIPT_NOT_READY · 서버 파일명 `원천징수영수증_{정산번호}.pdf` */
  downloadWithholdingReceipt: (
    settlementId: number,
    settlementNumber: string
  ) =>
    download(
      `${BASE_URL}/${settlementId}/withholding-receipt`,
      `원천징수영수증_${settlementNumber}.pdf`
    ),

  /** 제출한 세금계산서 파일(D5c) — 서버 파일명은 업로드한 원래 이름(`taxInvoice.attachmentName`) */
  downloadTaxInvoiceAttachment: (settlementId: number, fileName: string) =>
    download(`${BASE_URL}/${settlementId}/tax-invoice/attachment`, fileName),

  /**
   * 사업자 세금계산서 파일 제출(시안 D5 · rev.5) — multipart `attachment` 파트 + `approvalNumber`.
   * 시안은 승인번호를 지웠지만 서버가 아직 필수로 받아 함께 보낸다(서버가 바뀌면 뺀다).
   * 에러 문구는 화면이 그린다.
   */
  submitTaxInvoice: async (
    settlementId: number,
    body: TaxInvoiceSubmitBody
  ) => {
    const formData = new FormData()
    formData.append("attachment", body.attachment)
    formData.append("approvalNumber", body.approvalNumber)
    try {
      const { data } = await apiInstance.post<TaxInvoiceSubmitResponse>(
        `${BASE_URL}/${settlementId}/tax-invoice`,
        formData,
        { suppressErrorToast: true }
      )
      return data
    } catch (error) {
      throw await toSettlementApiError(error)
    }
  },

  /**
   * 현금영수증 파일 제출(시안 D6 · D6b) — 승인번호 없이 파일 하나(PDF · JPG · PNG · 10MB) · 확인은 브랜드.
   * 서버 API가 없어 개발 서버만 목업으로 받는다(배포본은 화면이 [제출]을 잠근다).
   */
  submitCashReceipt: async (
    settlementId: number,
    body: CashReceiptSubmitBody
  ) => {
    if (!import.meta.env.DEV) throw cashReceiptNotReady()
    const mock = await import("@/features/settlement/services/settlement.mock")
    return mock.mockSubmitCashReceipt(settlementId, body)
  },

  /** 제출한 현금영수증 파일(D6c) — 서버 API가 없어 개발 서버만 목업 */
  downloadCashReceiptAttachment: async (fileName: string) => {
    if (!import.meta.env.DEV) throw cashReceiptNotReady()
    const mock = await import("@/features/settlement/services/settlement.mock")
    return mock.mockDownloadCashReceipt(fileName)
  },

  /**
   * 요청 모달의 자동 계산 — 절사 규칙을 FE가 들면 정산 화면과 1원이 어긋나서 서버가 계산한다.
   * 입력마다 부르므로 실패를 토스트로 쌓지 않는다(모달이 「—」로 둔다).
   */
  getAdjustmentPreview: async (
    settlementId: number,
    rewardAmount: number | null
  ) => {
    const { data } = await apiInstance.get<AdjustmentPreviewResponse>(
      `${BASE_URL}/${settlementId}/adjustment/preview`,
      {
        params: rewardAmount === null ? undefined : { rewardAmount },
        suppressErrorToast: true,
      }
    )
    return data
  },

  /** 보내면 정산 전액 보류 + 3자 이슈 스레드 자동 개설 */
  requestAdjustment: async (
    settlementId: number,
    body: AdjustmentRequestBody
  ) => {
    try {
      const { data } = await apiInstance.post<AdjustmentRequestResponse>(
        `${BASE_URL}/${settlementId}/adjustment`,
        body,
        { suppressErrorToast: true }
      )
      return data
    } catch (error) {
      throw await toSettlementApiError(error)
    }
  },

  /**
   * 세무 구분 — 목록 · 요약 응답에 없어 내 프로필에서 읽는다(목록 열 「원천징수 / 부가세」 · 누적 수령
   * 「세후 / 부가세 포함」). 실패해도 화면은 그린다.
   */
  getProfileTaxInfo: async () => {
    const { data } = await apiInstance.get<CreatorProfileTaxInfo>(
      "/creator/profile",
      { suppressErrorToast: true }
    )
    return { businessType: data.businessType ?? null }
  },
}
