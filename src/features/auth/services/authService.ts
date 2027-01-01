import { apiInstance } from "@/common/lib/apiInstance"
import { authInstance } from "@/common/lib/authInstance"
import type { TaxType } from "@/common/constants/taxType"

// 앱(front-end)의 SocialType과 같은 이름·같은 값.
export type SocialType = "KAKAO" | "NAVER" | "APPLE" | "GOOGLE"

export type SocialLoginRequest = {
  providerType: SocialType
  token: string
  /** Apple 최초 로그인 시에만 내려오는 이름 */
  name?: string
  /** 초대 링크(01m I2)에서 로그인할 때의 초대 코드 */
  inviteCode?: string
  /**
   * 푸시 알림용 FCM 등록 토큰 (선택).
   *
   * 발급에 실패해도 보내지 않을 뿐 로그인은 그대로 진행된다 — 알림은 부가 기능이고
   * 이것 때문에 로그인이 막히면 안 된다.
   */
  fcmToken?: string
  /** 백엔드 `DevicePlatform` — 스튜디오는 항상 "WEB" */
  platform?: string
}

/**
 * 백엔드 `TokenResponse`.
 *
 * 하나의 DTO가 다섯 가지 결과를 겸한다(@JsonInclude(NON_NULL)이라 필드가 통째로 빠져서 온다).
 * 어떤 조합이 어떤 화면인지는 resolveLoginResult()에 정리돼 있다.
 */
export type TokenResponse = {
  tokenType?: string | null
  accessToken?: string
  refreshToken?: string
  accessTokenExpiresIn?: number
  refreshTokenExpiresIn?: number
  isNewMember?: boolean
  /** 승인됐지만 추가 정보 미입력(5분) 또는 회원이 아님(가입용 · 10분)일 때만 내려온다 */
  registerToken?: string
  role?: string
  /** ACCOUNT_ROLE_MISMATCH | ACCOUNT_REJECTED | USER_NOT_REGISTERED(회원이 아님 · AF-61) */
  code?: string
  message?: string
  /** 반려 정형 사유 코드(`CreatorRejectionReasonType`) */
  rejectReasonType?: string
  // rejectReasonDetail(운영자 상세 사유)은 서버에서 폐지됐다(기-36 · 항상 null). 내부용이라 타입에도 두지 않는다.
  /** 반려 사유 — 신청자 통지 라벨. 화면 표시는 이 값(「채널 운영 기준 미충족」 등) */
  rejectReasonLabel?: string
  /** 반려일시 */
  rejectedAt?: string
  /** 반려일 + 14일 — 재신청 대기를 없애는 AF-25가 배포되면 서버에서 사라진다 */
  reapplyAvailableAt?: string
}

export type SnsType = "INSTAGRAM" | "TIKTOK" | "X" | "YOUTUBE"

/** 백엔드 `CreatorApplicationRequest`와 1:1 대응 */
export type CreatorApplicationRequest = {
  snsType: SnsType
  channelUrl: string
  accountId: string
  followerCount: number
  /** 제안 초대 링크로 들어왔으면 그 코드 — 신청에 제안을 묶는다(닫힌 코드면 서버가 초대만 무시) */
  inviteCode?: string
  businessEmail: string
  agreeTermsOfService: boolean
  agreeOperationalPolicy: boolean
  agreePrivacyPolicy: boolean
  agreeMarketingPolicy: boolean
}

export type MyCreatorApplication = {
  applicationId: number
  snsType: SnsType
  channelUrl: string
  accountId: string
  followerCount: number
  businessEmail: string
  appliedAt: string
  processedAt: string | null
  status: "PENDING" | "APPROVED" | "REJECTED"
  rejectReason: string | null
  reapplyAvailableAt: string
  canReapply: boolean
}

/** 온보딩 진입 시 registerToken으로 조회 — 쇼룸 주소·예금주를 자동으로 채운다 */
export type CreatorRegistrationInfo = {
  /** SNS 계정 아이디. 쇼룸 주소(showroomz.com/@{accountId})의 근거 값 */
  accountId: string
  /** 본인확인 실명 */
  realName: string
  /** 가운데를 가린 실명(「김*연」) — 예금주로 표시(읽기전용) */
  maskedRealName: string
}

export type ShowroomNameCheckResponse = {
  isAvailable: boolean
  /** AVAILABLE | DUPLICATE | INVALID_FORMAT */
  code: string
  message: string
}

export type CreatorBusinessType = "INDIVIDUAL" | "BUSINESS"

/** 백엔드 CreatorCompleteRegistrationRequest와 1:1 대응 */
export type CompleteRegistrationRequest = {
  showroomName: string
  businessType: CreatorBusinessType
  /** BUSINESS일 때만 (000-00-00000) */
  businessRegistrationNumber?: string
  /** BUSINESS일 때만 */
  businessLicenseImageUrl?: string
  /** 과세유형 — BUSINESS 필수(없으면 400 `CREATOR_TAX_TYPE_REQUIRED`) · INDIVIDUAL은 보내지 않는다 */
  taxType?: TaxType
  /**
   * 주민등록번호 13자리(숫자만) — INDIVIDUAL 필수 · BUSINESS는 보내지 않는다.
   * 원천징수 신고용. 서버가 암호화해 저장하고 원문은 어떤 응답에도 내리지 않는다.
   */
  residentRegistrationNumber?: string
  /** 은행명이 아니라 금융결제원 표준 3자리 코드 */
  bankCode: string
  /** 하이픈 없이 숫자 10~16자리 */
  accountNumber: string
  bankBookImageUrl: string
}

export type ImageUploadResponse = {
  imageUrl: string
}

/** registerToken은 정식 토큰이 아니라 헤더에 직접 실어야 한다(인터셉터가 붙여주지 않음) */
const withRegisterToken = (registerToken: string) => ({
  headers: { Authorization: `Bearer ${registerToken}` },
  suppressErrorToast: true,
})

export const authService = {
  /** 상태 4종 분기의 출발점. 에러는 화면에서 모달로 표현하므로 토스트를 끈다. */
  socialLogin: async (data: SocialLoginRequest) => {
    const { data: response } = await authInstance.post<TokenResponse>(
      "/creator/auth/social/login",
      data,
      { suppressErrorToast: true }
    )
    return response
  },

  /**
   * 크리에이터 신청 제출.
   * 로그인 상태를 요구한다(백엔드 @AuthenticationPrincipal) — 신청 이력이 없는 사용자도
   * 로그인 시 USER 토큰을 받으므로 그 토큰으로 호출한다.
   */
  apply: async (data: CreatorApplicationRequest) => {
    await apiInstance.post("/creator/application", data, {
      suppressErrorToast: true,
    })
  },

  /** 내 반려 신청 조회 (반려 건이 없으면 404) */
  getMyApplication: async () => {
    const { data } = await apiInstance.get<MyCreatorApplication>(
      "/creator/application",
      { suppressErrorToast: true }
    )
    return data
  },

  /* ── 온보딩(승인 후 필수 정보 입력) ── */

  /** registerToken 만료(5분) 시 REGISTER_EXPIRED로 실패한다 */
  getRegistrationInfo: async (registerToken: string) => {
    const { data } = await authInstance.get<CreatorRegistrationInfo>(
      "/creator/auth/registration-info",
      withRegisterToken(registerToken)
    )
    return data
  },

  /** 쇼룸명 중복·형식 확인. 인증 불필요. */
  checkShowroomName: async (showroomName: string) => {
    const { data } = await authInstance.get<ShowroomNameCheckResponse>(
      "/creator/auth/check-showroom-name",
      { params: { showroomName }, suppressErrorToast: true }
    )
    return data
  },

  /** 제출 성공 = 온보딩 완료. 서버가 isNewMember를 내리고 정식 토큰을 발급한다. */
  completeRegistration: async (
    registerToken: string,
    data: CompleteRegistrationRequest
  ) => {
    const { data: response } = await authInstance.post<TokenResponse>(
      "/creator/auth/complete-registration",
      data,
      withRegisterToken(registerToken)
    )
    return response
  },

  /**
   * 사업자등록증·통장사본 업로드 → URL 반환. 인증 불필요(type 화이트리스트로 통제).
   * Content-Type을 지정하지 않는다 — FormData면 브라우저가 boundary까지 자동으로 붙인다
   * (수동 지정 시 boundary가 빠져 서버 파싱이 실패한다).
   */
  uploadCreatorDocument: async (file: File) => {
    const formData = new FormData()
    formData.append("file", file)
    const { data } = await authInstance.post<ImageUploadResponse>(
      "/common/images",
      formData,
      { params: { type: "CREATOR_DOCUMENT" }, suppressErrorToast: true }
    )
    return data
  },
}
