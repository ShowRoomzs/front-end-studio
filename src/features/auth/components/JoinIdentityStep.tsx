import { useState } from "react"
import { useLocation } from "react-router-dom"

import { AuthActions, AuthHeading } from "@/common/components/Auth/AuthShell"
import { authButtonClass } from "@/common/components/Auth/authStyles"
import { InfoRows } from "@/features/auth/components/InfoRows"
import { JoinFailureModal } from "@/features/auth/components/JoinModals"
import {
  joinService,
  needsIdentityWindow,
  toJoinFailure,
  type IdentitySdkResult,
  type IdentityWindow,
} from "@/features/auth/services/joinService"
import type { JoinFailure } from "@/features/auth/types/join"
import {
  clearIdentityRedirect,
  IDENTITY_REDIRECT_PATH,
  saveIdentityRedirect,
} from "@/features/auth/utils/identityRedirect"

/** 포트원 창을 연다(열지 못하면 null) — 휴대폰처럼 화면이 옮겨 가는 경우는 undefined(돌아온 뒤 IdentityRedirectPage가 잇는다) */
async function openIdentityWindow(
  request: IdentityWindow
): Promise<IdentitySdkResult | null | undefined> {
  try {
    const { requestIdentityVerification } =
      await import("@portone/browser-sdk/v2")
    const response = await requestIdentityVerification({
      storeId: request.storeId,
      channelKey: request.channelKey,
      identityVerificationId: request.identityVerificationId,
      redirectUrl: `${window.location.origin}${IDENTITY_REDIRECT_PATH}`,
    })
    if (!response) return undefined
    return {
      identityVerificationTxId: response.identityVerificationTxId,
      code: response.code,
      pgCode: response.pgCode,
    }
  } catch {
    return null
  }
}

/** 01b S1 · S1a 본인 인증 — 회원이 아닌 사람만. 이미 회원이면 M1(가입 때 정보 확인)이 대신 나온다 */
export function JoinIdentityStep(props: {
  registerToken: string
  initialFailure?: JoinFailure
  sheet?: boolean
  onDone: () => void
  onLogin: () => void
  /** 만 19세 미만 [확인] — 넘기지 않으면 로그인 화면 */
  onUnderAge?: () => void
}) {
  const { registerToken, initialFailure, sheet, onDone, onLogin, onUnderAge } =
    props
  const { pathname } = useLocation()
  const [verifying, setVerifying] = useState(false)
  const [failure, setFailure] = useState<JoinFailure | null>(
    initialFailure ?? null
  )

  const verify = async () => {
    setFailure(null)
    setVerifying(true)
    let result: JoinFailure | null
    let windowFailed = false
    try {
      const request = await joinService.startIdentity(registerToken)
      let sdkResult: IdentitySdkResult | null = null
      if (needsIdentityWindow(request)) {
        saveIdentityRedirect({
          identityVerificationId: request.identityVerificationId,
          registerToken,
          returnTo: pathname,
        })
        const opened = await openIdentityWindow(request)
        // 화면이 인증 페이지로 옮겨 가는 중 — 여기서 완료를 부르면 인증 전에 실패로 판정된다
        if (opened === undefined) return
        clearIdentityRedirect()
        sdkResult = opened
        windowFailed = opened === null
      }
      result = await joinService.completeIdentity(
        registerToken,
        request.identityVerificationId,
        sdkResult
      )
    } catch (error) {
      result = toJoinFailure(error)
    }
    setVerifying(false)
    if (result) {
      setFailure(result === "failed" && windowFailed ? "window" : result)
      return
    }
    onDone()
  }

  return (
    <>
      <AuthHeading
        title="본인 인증"
        lead="가입과 정산을 위해 본인 확인이 필요해요."
      />
      <InfoRows
        rows={[
          { label: "이름", value: "정산받는 분 확인" },
          { label: "생년월일", value: "만 19세 이상 확인" },
          { label: "휴대폰 번호", value: "본인 확인 · 연락" },
        ]}
      />
      <AuthActions>
        <button
          type="button"
          disabled={verifying}
          onClick={() => void verify()}
          className={authButtonClass("primary", "flex-1")}
        >
          {verifying && (
            <span className="inline-block size-3.5 animate-spin rounded-full border-2 border-sz-n-300 border-t-sz-n-600" />
          )}
          {verifying ? "인증 진행 중" : "본인 인증하기"}
        </button>
      </AuthActions>
      {verifying && (
        <p className="mt-3 text-center text-[12px] text-sz-n-500">
          열린 인증 창에서 계속해 주세요
        </p>
      )}

      {failure && (
        <JoinFailureModal
          failure={failure}
          sheet={sheet}
          onClose={() => setFailure(null)}
          onRetry={() => void verify()}
          onLogin={onLogin}
          onUnderAge={onUnderAge}
        />
      )}
    </>
  )
}
