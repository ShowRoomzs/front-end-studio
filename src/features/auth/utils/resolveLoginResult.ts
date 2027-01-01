import { isAxiosError } from "axios"
import { rejectionNoticeLabel } from "@/features/auth/constants/rejectionReasons"
import type { TokenResponse } from "@/features/auth/services/authService"

/**
 * 소셜 로그인 결과 → 화면 상태.
 *
 * 백엔드는 하나의 TokenResponse로 다섯 가지 결과를 표현하고, 그중 하나(심사 대기)만
 * 예외로 던진다. 판정 규칙을 화면에 흩뿌리지 않고 여기 한 곳에 모아둔다.
 *
 * | 백엔드 결과 | 응답 | 여기서의 kind |
 * |---|---|---|
 * | 승인 크리에이터 | accessToken + role=CREATOR | approved |
 * | 승인 + 정보 미입력 | registerToken(5분), isNewMember | onboarding |
 * | PENDING | 403 ACCOUNT_NOT_APPROVED (예외) | pendingReview |
 * | REJECTED | code=ACCOUNT_REJECTED + USER 토큰(AF-25 배포 전 서버는 14일 동안 토큰 없음) | rejected |
 * | 신청 이력 없음 | code=ACCOUNT_ROLE_MISMATCH + USER 토큰 | noApplication |
 * | 회원이 아님(탈퇴 포함) | code=USER_NOT_REGISTERED + 가입용 registerToken(10분) | notMember |
 * | 같은 이메일로 이미 가입 | EMAIL_ALREADY_REGISTERED (예외) | emailTaken |
 *
 * 아래 두 줄은 백엔드 AF-61이 나가야 온다. 그 전 서버는 지금처럼 오류 글로 답한다.
 */
export type LoginResult =
  | { kind: "approved"; accessToken: string; refreshToken: string }
  | { kind: "onboarding"; registerToken: string }
  /** `inviteOutcome` — 초대 링크에서 로그인했을 때만: 제안이 그 신청에 묶였는지 · 링크가 닫혔는지(옛 서버에는 없다) */
  | { kind: "pendingReview"; inviteOutcome?: "APPLICATION_PENDING" | "CLOSED" }
  | { kind: "notMember"; registerToken: string }
  | { kind: "emailTaken" }
  | {
      kind: "rejected"
      /** 통지 라벨 — 서버 값 · 없으면 코드 대체 표 · 모르면 「기타」 */
      reasonLabel: string
      /** 옛 서버(AF-25 배포 전)만 — 토큰이 없을 때의 재신청 가능 시각 */
      reapplyAvailableAt?: string
      /** 신청서용 토큰 — 있으면 [새로 신청하기]로 바로 이어진다 */
      accessToken?: string
      refreshToken?: string
    }
  /**
   * 신청 화면으로 보내기 전에 이 토큰을 반드시 저장해야 한다 —
   * POST /v1/creator/application이 로그인 상태를 요구하기 때문이다.
   */
  | { kind: "noApplication"; accessToken: string; refreshToken?: string }
  | { kind: "error"; message: string }

export const SERVER_ERROR_MESSAGE =
  "일시적인 오류가 생겼어요. 잠시 후 다시 시도해 주세요."

export function resolveLoginResult(res: TokenResponse): LoginResult {
  // registerToken은 온보딩에도 오므로 isNewMember보다 먼저 코드로 가른다
  if (res.code === "USER_NOT_REGISTERED") {
    return res.registerToken
      ? { kind: "notMember", registerToken: res.registerToken }
      : { kind: "error", message: res.message ?? SERVER_ERROR_MESSAGE }
  }

  if (res.code === "ACCOUNT_REJECTED") {
    return {
      kind: "rejected",
      reasonLabel: rejectionNoticeLabel(
        res.rejectReasonLabel,
        res.rejectReasonType
      ),
      reapplyAvailableAt: res.reapplyAvailableAt,
      accessToken: res.accessToken,
      refreshToken: res.refreshToken,
    }
  }

  // 신청 이력이 없는 경우. 승인됐지만 계정 권한이 어긋난 예외 상황도
  // 같은 코드로 오는데, 그때는 신청 API가 ALREADY_REGISTERED로 거부하며 사유를 알려준다.
  if (res.code === "ACCOUNT_ROLE_MISMATCH") {
    if (!res.accessToken) {
      return { kind: "error", message: res.message ?? SERVER_ERROR_MESSAGE }
    }
    return {
      kind: "noApplication",
      accessToken: res.accessToken,
      refreshToken: res.refreshToken,
    }
  }

  if (res.isNewMember) {
    if (!res.registerToken) {
      return { kind: "error", message: SERVER_ERROR_MESSAGE }
    }
    return { kind: "onboarding", registerToken: res.registerToken }
  }

  if (res.accessToken && res.refreshToken) {
    return {
      kind: "approved",
      accessToken: res.accessToken,
      refreshToken: res.refreshToken,
    }
  }

  return { kind: "error", message: SERVER_ERROR_MESSAGE }
}

/** socialLogin이 던진 예외 → 화면 상태. 심사 대기 · 이메일 중복만 모달이고 나머지는 에러 배너. */
export function resolveLoginError(err: unknown): LoginResult {
  if (!isAxiosError(err) || !err.response) {
    return { kind: "error", message: SERVER_ERROR_MESSAGE }
  }
  const code = err.response.data?.code as string | undefined
  if (code === "ACCOUNT_NOT_APPROVED") {
    return {
      kind: "pendingReview",
      inviteOutcome: err.response.data?.inviteOutcome,
    }
  }
  if (code === "EMAIL_ALREADY_REGISTERED") {
    return { kind: "emailTaken" }
  }
  const message = err.response.data?.message as string | undefined
  return { kind: "error", message: message ?? SERVER_ERROR_MESSAGE }
}
