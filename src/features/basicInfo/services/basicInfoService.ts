import { apiInstance } from "@/common/lib/apiInstance"
import { logout } from "@/common/utils/logout"
import type {
  AccountChangeImpact,
  AccountResponse,
  BusinessTypeChangeCreated,
  BusinessTypeChangeRequest,
  ChangeSettlementAccountRequest,
  SettlementInfoResponse,
  TaxTypeChangeRequest,
  WithdrawalRequestResponse,
} from "@/features/basicInfo/types"

const BASE = "/creator/basic-info"

/**
 * 기본정보 관리(§50 · 50 설계서) — `CreatorBasicInfoController` 12개 + 서류 업로드 · 로그아웃.
 * 계좌 변경은 1021 기-22에 따라 즉시 반영이 아니라 운영자 확인 요청이다(`pendingAccountChange`).
 * 12.10 과세유형 변경 요청 · 계좌 잠금 · 계좌 변경 반려도 실서버(back-end b9b386b3 · V241)로 돈다 — 목업은 없다.
 * 실패 문구는 공용 인터셉터가 서버 메시지로 띄운다(업무 이메일 · 서류 업로드는 필드 아래에 붙여 토스트를 끈다).
 */
export const basicInfoService = {
  // ---------------------------------------------------------------- 계정 탭

  getAccount: async () => {
    const { data } = await apiInstance.get<AccountResponse>(`${BASE}/account`)
    return data
  },

  /** 즉시 저장 · 응답은 계정 탭 조회와 같다. 400 문구는 필드 아래에 붙이므로 토스트를 띄우지 않는다 */
  updateBusinessEmail: async (businessEmail: string) => {
    const { data } = await apiInstance.patch<AccountResponse>(
      `${BASE}/account/business-email`,
      { businessEmail },
      { suppressErrorToast: true }
    )
    return data
  },

  requestWithdrawal: async (reason: string) => {
    const { data } = await apiInstance.post<WithdrawalRequestResponse>(
      `${BASE}/withdrawal-requests`,
      { reason }
    )
    return data
  },

  cancelWithdrawal: async (requestId: number) => {
    await apiInstance.post(`${BASE}/withdrawal-requests/${requestId}/cancel`)
  },

  acknowledgeWithdrawalRejection: async (requestId: number) => {
    await apiInstance.post(
      `${BASE}/withdrawal-requests/${requestId}/acknowledge`
    )
  },

  // ---------------------------------------------------------------- 정산 정보 탭

  getSettlement: async () => {
    const { data } = await apiInstance.get<SettlementInfoResponse>(
      `${BASE}/settlement`
    )
    return data
  },

  /** 확인 모달(T6)을 열 때 부른다 */
  getAccountChangeImpact: async () => {
    const { data } = await apiInstance.get<AccountChangeImpact>(
      `${BASE}/settlement-account/change-impact`
    )
    return data
  },

  /**
   * 계좌 변경 요청(기-22) — 응답은 정산 정보 탭 조회와 같다(`pendingAccountChange` 채움 · `account`는 기존 계좌).
   * 지급 예정 금액이 있으면 409 `CHANGE_REQUEST_ACCOUNT_LOCKED`(12.10 · 버튼은 `accountChangeLock`으로 미리 막는다).
   */
  changeSettlementAccount: async (body: ChangeSettlementAccountRequest) => {
    const { data } = await apiInstance.put<SettlementInfoResponse>(
      `${BASE}/settlement-account`,
      body,
      { suppressErrorToast: true }
    )
    return data
  },

  /** 확인 중 [요청 취소] — 기존 계좌 그대로 */
  cancelSettlementAccountChange: async () => {
    const { data } = await apiInstance.delete<SettlementInfoResponse>(
      `${BASE}/settlement-account/change-request`
    )
    return data
  },

  /** T7 · T8 — BUSINESS면 `taxType` 필수(12.10) */
  requestBusinessTypeChange: async (body: BusinessTypeChangeRequest) => {
    const { data } = await apiInstance.post<BusinessTypeChangeCreated>(
      `${BASE}/business-type-change-requests`,
      body
    )
    return data
  },

  /** T11 과세유형 변경 요청 — 사업자만 · 사업자 여부 변경 요청과 한 번에 하나(409 `CHANGE_REQUEST_PROFILE_PENDING`) */
  requestTaxTypeChange: async (body: TaxTypeChangeRequest) => {
    const { data } = await apiInstance.post<BusinessTypeChangeCreated>(
      `${BASE}/tax-type-change-requests`,
      body
    )
    return data
  },

  /** 사업자 여부 · 과세유형 변경 요청 [요청 취소] — 같은 API */
  cancelBusinessTypeChange: async (requestId: number) => {
    await apiInstance.post(
      `${BASE}/business-type-change-requests/${requestId}/cancel`
    )
  },

  /** 승인 · 반려 배너 닫기 — 사업자 여부 · 과세유형 · 계좌 변경 반려(`accountChangeRejection.requestId`) 모두 이 API · 멱등 */
  acknowledgeBusinessTypeChange: async (requestId: number) => {
    await apiInstance.post(
      `${BASE}/business-type-change-requests/${requestId}/acknowledge`
    )
  },

  // ---------------------------------------------------------------- 공용

  /**
   * 서류 업로드(통장 사본 · 사업자등록증 · 폐업사실증명원 · 과세유형 근거 파일) — `POST /v1/creator/images?type=CREATOR_DOCUMENT`.
   * 실패 문구는 파일 상자 아래에 붙이므로 토스트를 띄우지 않는다.
   */
  uploadDocument: async (file: File) => {
    const formData = new FormData()
    formData.append("file", file, file.name)
    const { data } = await apiInstance.post<{ imageUrl: string }>(
      "/creator/images",
      formData,
      { params: { type: "CREATOR_DOCUMENT" }, suppressErrorToast: true }
    )
    return data
  },

  /** 계정 탭 [로그아웃] — 탑바와 같은 공용 로그아웃(`common/utils/logout`) */
  logout,
}
