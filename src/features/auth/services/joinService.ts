import { isAxiosError } from "axios"

import { authInstance } from "@/common/lib/authInstance"
import type { TokenResponse } from "@/features/auth/services/authService"
import type { JoinFailure } from "@/features/auth/types/join"

/**
 * 회원가입(01b S1 · S2) — 소비자 앱의 가입 API를 그대로 쓴다(AF-61 ②).
 *
 * 본인 인증: 시작 API가 인증 id · 상점 · 채널을 발급 → 그 값으로 포트원 창 → 창이 끝나면 성공 · 실패를 가리지 않고
 * 완료 API. 판정(나이 · 명의 중복)은 서버가 포트원에 직접 물어 한다. 규칙은 소비자 앱 `identityVerificationService`와 같다.
 */

/** 시작 API가 준 값 그대로 포트원 창에 넘긴다 */
export type IdentityWindow = {
  storeId: string
  channelKey: string
  identityVerificationId: string
}

/** 창이 돌려준 값 — 서버는 기록만 한다. 창을 닫았으면 null */
export type IdentitySdkResult = {
  identityVerificationTxId?: string
  code?: string
  pgCode?: string
}

export type NicknameCheckCode =
  "AVAILABLE" | "DUPLICATE" | "PROFANITY" | "INVALID_FORMAT"

export type JoinRequest = {
  nickname: string
  /** [필수] 만 14세 이상입니다 */
  ageAgree: boolean
  serviceAgree: boolean
  privacyAgree: boolean
  /** [선택] 광고성 정보 수신 동의 */
  marketingAgree: boolean
}

/** 채널 계약 전 서버의 가짜 상점 — 실제 창을 열 수 없어 바로 완료를 부른다 */
const FAKE_STORE_ID = "store-fake"
const FAKE_CHANNEL_KEY = "channel-key-fake-identity"

/** 인증 창이 인증사 오류로 열리지 않았을 때 포트원 SDK가 주는 코드 */
const WINDOW_ERROR_CODE = "PG_PROVIDER_ERROR"

/** 인증사 통신 실패(502) 뒤 완료를 한 번 더 부르기까지 */
const GATEWAY_RETRY_DELAY_MS = 1500

const IDENTITY_PATH = "/user/identity-verifications"

/** 가입용 토큰은 로그인 토큰이 아니라 헤더에 직접 싣는다. 오류는 창으로 보여 준다 */
const withRegisterToken = (registerToken: string) => ({
  headers: { Authorization: `Bearer ${registerToken}` },
  suppressErrorToast: true,
})

export const errorCodeOf = (error: unknown) =>
  isAxiosError(error)
    ? (error.response?.data?.code as string | undefined)
    : undefined

/** 서버 오류 → 창. 401은 코드가 여럿이라 상태로 본다(가입용 토큰의 시간이 지남) */
export function toJoinFailure(error: unknown): JoinFailure {
  if (isAxiosError(error) && error.response?.status === 401) return "expired"
  switch (errorCodeOf(error)) {
    case "UNDER_MIN_AGE":
    case "CREATOR_APPLICATION_UNDER_AGE":
      return "underAge"
    case "IDENTITY_ALREADY_REGISTERED":
      return "registered"
    case "EMAIL_ALREADY_REGISTERED":
      return "email"
    case "IDENTITY_GATEWAY_ERROR":
      return "gateway"
    default:
      return "failed"
  }
}

export const needsIdentityWindow = (window: IdentityWindow) =>
  window.storeId !== FAKE_STORE_ID && window.channelKey !== FAKE_CHANNEL_KEY

export const joinService = {
  startIdentity: async (registerToken: string) => {
    const { data } = await authInstance.post<IdentityWindow>(
      IDENTITY_PATH,
      { purpose: "SIGNUP" },
      withRegisterToken(registerToken)
    )
    return data
  },

  /** 통과하면 null, 아니면 까닭 */
  completeIdentity: async (
    registerToken: string,
    identityVerificationId: string,
    sdkResult: IdentitySdkResult | null
  ): Promise<JoinFailure | null> => {
    // 기록용 값이다 — 서버 최대 64자를 넘겨 400이 나면 인증은 됐는데 실패로 보인다
    const cut = (value?: string) => value?.slice(0, 64)
    const post = () =>
      authInstance.post(
        `${IDENTITY_PATH}/${encodeURIComponent(identityVerificationId)}/complete`,
        {
          identityVerificationTxId: cut(sdkResult?.identityVerificationTxId),
          code: cut(sdkResult?.code),
          pgCode: cut(sdkResult?.pgCode),
        },
        withRegisterToken(registerToken)
      )

    try {
      await post()
      return null
    } catch (error) {
      const failure = toJoinFailure(error)
      if (failure === "gateway") {
        // 「결과 모름」이라 같은 id로 한 번만 더 묻는다
        await new Promise(resolve =>
          setTimeout(resolve, GATEWAY_RETRY_DELAY_MS)
        )
        try {
          await post()
          return null
        } catch (retryError) {
          return toJoinFailure(retryError)
        }
      }
      return failure === "failed" && sdkResult?.code === WINDOW_ERROR_CODE
        ? "window"
        : failure
    }
  },

  checkNickname: async (nickname: string) => {
    const { data } = await authInstance.get<{ code: NicknameCheckCode }>(
      "/user/check-nickname",
      { params: { nickname }, suppressErrorToast: true }
    )
    return data.code
  },

  /** 웹은 갱신 토큰이 본문에 없을 수 있다(서버가 쿠키로 내린다) */
  join: async (registerToken: string, request: JoinRequest) => {
    const { data } = await authInstance.post<TokenResponse>(
      "/user/auth/social/signup",
      { ...request, platform: "WEB" },
      withRegisterToken(registerToken)
    )
    return data
  },
}
