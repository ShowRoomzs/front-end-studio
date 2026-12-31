import { useCallback, useState } from "react"

import { StudioIntroLink } from "@/common/components/Auth/StudioIntroLink"
import {
  EmailTakenModal,
  NotMemberModal,
} from "@/features/auth/components/JoinModals"
import SocialButton from "@/features/auth/components/SocialButton/SocialButton"
import { SOCIAL_TYPES } from "@/features/auth/constants/socialProviders"
import { useAuth } from "@/features/auth/hooks/useAuth"
import type { SocialLoginResponse } from "@/features/auth/hooks/useSocialLogin"
import type { SocialType } from "@/features/auth/services/authService"
import {
  resolveLoginError,
  resolveLoginResult,
  SERVER_ERROR_MESSAGE,
  type LoginResult,
} from "@/features/auth/utils/resolveLoginResult"
import {
  InviteBanner,
  InviteShell,
  InviteTopBar,
} from "@/features/invite/components/InviteShell"
import { inviteFineClass } from "@/features/invite/styles"
import type { InviteDetail } from "@/features/invite/types/invite"

/**
 * I2 로그인 — 01 로그인과 같은 소셜 4종(카카오 → 네이버 → Apple → Google) + 위에 초대 띠.
 * [신청하고 답하기] · 「로그인하고 답하기」 둘 다 여기로 온다.
 *
 * 로그인 결과를 판정하는 규칙(resolveLoginResult)은 01 로그인과 같고, 결과에 따른 이동만
 * 초대 화면(InvitePage)이 정한다 — 승인 → I5 · I5a / 신청 이력 없음 → I3 / 심사 중 → I4 / 반려 → 01 C 모달.
 * 회원이 아니면(I2a) 여기서 창으로 묻고 [회원가입]을 누르면 I2b로 넘긴다.
 */
export function InviteLoginStep({
  invite,
  busy,
  onResult,
  onJoin,
}: {
  invite: InviteDetail
  /** 로그인 뒤 초대 처리(요청 만들기) 중 — 버튼을 막는다 */
  busy: boolean
  onResult: (result: LoginResult) => void
  /** I2a [회원가입] — 받은 가입용 토큰으로 I2b 본인 인증 */
  onJoin: (registerToken: string) => void
}) {
  const { socialLoginMutation } = useAuth()
  const { mutateAsync: socialLoginAsync, isPending } = socialLoginMutation
  const [error, setError] = useState<string | null>(null)
  const [notMember, setNotMember] = useState<{
    provider: SocialType
    registerToken: string
  } | null>(null)
  const [emailTaken, setEmailTaken] = useState(false)

  const handlePress = useCallback(
    async ({ providerType, token, name }: SocialLoginResponse) => {
      setError(null)
      let result: LoginResult
      try {
        const res = await socialLoginAsync({ providerType, token, name })
        result = resolveLoginResult(res)
      } catch (err) {
        result = resolveLoginError(err)
      }
      if (result.kind === "error") {
        setError(result.message || SERVER_ERROR_MESSAGE)
        return
      }
      if (result.kind === "notMember") {
        setNotMember({
          provider: providerType,
          registerToken: result.registerToken,
        })
        return
      }
      if (result.kind === "emailTaken") {
        setEmailTaken(true)
        return
      }
      onResult(result)
    },
    [onResult, socialLoginAsync]
  )

  const handleSocialError = useCallback((message: string) => {
    setError(message)
  }, [])

  return (
    <InviteShell>
      <InviteTopBar />
      <InviteBanner
        brandName={invite.brand.name}
        brandImageUrl={invite.brand.profileImageUrl}
      />
      <h1 className="mt-3.5 mb-2 text-[20px] leading-[1.38] font-bold tracking-[-0.4px]">
        소비자 계정으로 시작해요
      </h1>
      <p className="mb-[18px] text-[14px] leading-[1.6] text-sz-n-600">
        SHOWROOMZ 앱 계정으로 로그인할 수 있어요.
        <br />
        계정이 없으면 바로 가입할 수 있어요.
      </p>

      {error && (
        <div
          role="alert"
          className="mb-3.5 rounded-[10px] bg-sz-warning-bg px-3.5 py-3 text-[12px] leading-[1.6] text-sz-warning-text"
        >
          {error}
        </div>
      )}

      <div className="mt-1.5 mb-3.5 flex flex-col gap-2.5">
        {SOCIAL_TYPES.map(socialType => (
          <SocialButton
            key={socialType}
            socialType={socialType}
            size="lg"
            verb="시작하기"
            onPress={handlePress}
            onError={handleSocialError}
            disabled={isPending || busy}
          />
        ))}
      </div>

      {/* 시안 I2(v0.6)는 「처음인 분은 회원가입부터 이어서 해요」 — 서버가 가입용 토큰을 주기(AF-61) 전에는
          회원이 아니면 오류로 끝나므로, 그때까지 지금 되는 대로 적는다 */}
      <p className={inviteFineClass}>
        로그인하면 <b className="font-semibold text-sz-n-700">이미 승인된 분</b>
        은 바로 받은 제안으로,{" "}
        <b className="font-semibold text-sz-n-700">처음인 분</b>은 신청서로
        가요.
      </p>

      <StudioIntroLink className="mt-3.5" />

      {notMember && (
        <NotMemberModal
          sheet
          provider={notMember.provider}
          onClose={() => setNotMember(null)}
          onJoin={() => onJoin(notMember.registerToken)}
        />
      )}
      {emailTaken && (
        <EmailTakenModal sheet onClose={() => setEmailTaken(false)} />
      )}
    </InviteShell>
  )
}
