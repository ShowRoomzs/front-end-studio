import { useEffect, useRef } from "react"
import { useNavigate } from "react-router-dom"
import toast from "react-hot-toast"

import { AuthShell } from "@/common/components/Auth/AuthShell"
import { joinService } from "@/features/auth/services/joinService"
import type { JoinRouteState } from "@/features/auth/types/join"
import { takeIdentityRedirect } from "@/features/auth/utils/identityRedirect"

/**
 * 휴대폰 본인 인증에서 돌아온 자리 — 적어 둔 가입용 토큰으로 서버 완료 API를 부르고, 인증을 시작한 화면
 * (신청 또는 초대)의 다음 단계로 보낸다. 주소의 `code`는 참고일 뿐 판정은 서버가 한다.
 */
export default function IdentityRedirectPage() {
  const navigate = useNavigate()
  /** 완료 API는 한 번만 — 개발 모드의 이중 실행을 막는다 */
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true

    const params = new URLSearchParams(window.location.search)
    const id = params.get("identityVerificationId")
    const context = takeIdentityRedirect(id)
    if (!context) {
      toast.error("본인 인증을 이어 가지 못했어요. 다시 로그인해 주세요.")
      navigate("/login", { replace: true })
      return
    }

    const { registerToken, identityVerificationId, returnTo } = context
    void joinService
      .completeIdentity(registerToken, identityVerificationId, {
        identityVerificationTxId:
          params.get("identityVerificationTxId") ?? undefined,
        code: params.get("code") ?? undefined,
        pgCode: params.get("pgCode") ?? undefined,
      })
      .then(failure => {
        const state: JoinRouteState = failure
          ? { registerToken, failure }
          : { registerToken, identityDone: true }
        navigate(returnTo, { replace: true, state })
      })
  }, [navigate])

  return (
    <AuthShell variant="form" subtitle="쇼룸 스튜디오 신청">
      <p role="status" className="py-10 text-center text-[14px] text-sz-n-600">
        본인 인증 결과를 확인하고 있어요
      </p>
    </AuthShell>
  )
}
