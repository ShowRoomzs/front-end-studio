import { useState } from "react"
import { useBlocker } from "react-router-dom"

import { AuthActions, AuthHeading } from "@/common/components/Auth/AuthShell"
import { RequiredMark } from "@/common/components/Auth/FormField"
import {
  authButtonClass,
  authInputClass,
} from "@/common/components/Auth/authStyles"
import {
  TermsAgreement,
  type Term,
} from "@/common/components/Auth/TermsAgreement"
import type { TermsType } from "@/common/services/termsService"
import {
  JoinFailureModal,
  LeaveJoinModal,
} from "@/features/auth/components/JoinModals"
import { TermsViewModal } from "@/features/auth/components/TermsViewModal"
import {
  NICKNAME_MAX_LENGTH,
  useNicknameCheck,
} from "@/features/auth/hooks/useNicknameCheck"
import type { TokenResponse } from "@/features/auth/services/authService"
import {
  errorCodeOf,
  joinService,
  toJoinFailure,
} from "@/features/auth/services/joinService"
import type { JoinFailure } from "@/features/auth/types/join"
import { cn } from "@/lib/utils"

/**
 * 소비자 앱 회원가입(C0-1)과 같은 약관. 원문은 소비자 문서(target=USER)다.
 *
 * 시안의 다섯째 줄 「마케팅 목적의 개인정보 수집 및 이용 동의 (선택)」은 아직 두지 않는다 — 서버에 받을 칸
 * (`marketingPrivacyAgree`)은 있지만 [보기]에 띄울 소비자용 문서(MARKETING_CONSENT · USER)의 시행 중 버전이 없다
 * (2027-01-01 확인). 본문이 등록되면 여기에 한 줄과 JoinRequest 값을 더한다.
 */
const JOIN_TERMS: (Term & { termsType?: TermsType })[] = [
  { key: "age", label: "만 14세 이상입니다" },
  {
    key: "service",
    label: "서비스 이용약관 동의",
    termsType: "TERMS_OF_SERVICE",
  },
  {
    key: "privacy",
    label: "개인정보 수집 및 이용 동의",
    termsType: "PRIVACY_POLICY",
  },
  {
    key: "marketing",
    label: "광고성 정보 수신 동의",
    required: false,
    termsType: "ADVERTISING_CONSENT",
  },
]

const JOIN_ERROR_MESSAGE = "가입을 마치지 못했어요. 잠시 후 다시 시도해 주세요."

/** 01b S2 회원가입 — 앱 닉네임과 SHOWROOMZ 약관. 여기서 회원이 만들어진다 */
export function JoinAccountStep(props: {
  registerToken: string
  sheet?: boolean
  onJoined: (tokens: TokenResponse & { accessToken: string }) => void
  /** 본인 인증부터 다시(인증 결과의 시간이 지남) */
  onIdentityRequired: () => void
  /** [나가기] */
  onLeave: () => void
  onLogin: () => void
}) {
  const { registerToken, sheet, onJoined, onIdentityRequired } = props
  const { onLeave, onLogin } = props

  const [nickname, setNickname] = useState("")
  const { isAvailable, isError, message, markDuplicate } =
    useNicknameCheck(nickname)
  const [agreed, setAgreed] = useState<Record<string, boolean>>({})
  const [viewing, setViewing] = useState<{
    label: string
    termsType: TermsType
  } | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [failure, setFailure] = useState<JoinFailure | null>(null)
  const [leaving, setLeaving] = useState(false)

  // 브라우저 뒤로 가기도 [나가기]와 같은 창을 거친다. 창에서 정해 나가는 이동(PUSH · REPLACE)은 막지 않는다
  const blocker = useBlocker(
    ({ historyAction }) => historyAction === "POP" && failure === null
  )

  const terms: Term[] = JOIN_TERMS.map(({ termsType, ...term }) => ({
    ...term,
    onView: termsType
      ? () => setViewing({ label: term.label, termsType })
      : undefined,
  }))
  const requiredAgreed = JOIN_TERMS.every(
    term => term.required === false || agreed[term.key]
  )

  const submit = async () => {
    setError(null)
    setSubmitting(true)
    try {
      const tokens = await joinService.join(registerToken, {
        nickname: nickname.trim(),
        ageAgree: !!agreed.age,
        serviceAgree: !!agreed.service,
        privacyAgree: !!agreed.privacy,
        marketingAgree: !!agreed.marketing,
      })
      if (!tokens.accessToken) throw new Error("no access token")
      onJoined({ ...tokens, accessToken: tokens.accessToken })
      return
    } catch (err) {
      setSubmitting(false)
      const code = errorCodeOf(err)
      if (code === "DUPLICATE_NICKNAME") {
        markDuplicate()
        return
      }
      if (code?.startsWith("IDENTITY_VERIFICATION_")) {
        onIdentityRequired()
        return
      }
      const next = toJoinFailure(err)
      if (next === "failed" || next === "gateway") {
        setError(JOIN_ERROR_MESSAGE)
        return
      }
      setFailure(next)
    }
  }

  return (
    <form
      noValidate
      onSubmit={e => {
        e.preventDefault()
        void submit()
      }}
    >
      <AuthHeading title="회원가입" />

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-[6px] bg-sz-warning-bg px-[13px] py-[11px] text-[11px] leading-[1.6] text-sz-warning-text"
        >
          {error}
        </div>
      )}

      <div className="relative mb-[18px] group-data-mobile/auth:mb-0">
        <label
          htmlFor="nickname"
          className="mb-[7px] block text-[13px] font-medium text-sz-n-700 group-data-mobile/auth:mt-3 group-data-mobile/auth:mb-1.5 group-data-mobile/auth:font-semibold group-data-mobile/auth:text-sz-n-900"
        >
          앱 닉네임
          <RequiredMark />
        </label>
        <div className="relative group-data-mobile/auth:static">
          <input
            id="nickname"
            type="text"
            autoComplete="off"
            maxLength={NICKNAME_MAX_LENGTH}
            placeholder="한글 · 영문 · 숫자 2~10자"
            disabled={submitting}
            aria-invalid={isError}
            aria-describedby="nickname-help"
            className={authInputClass(
              isError,
              "pr-14 group-data-mobile/auth:pr-3.5"
            )}
            value={nickname}
            onChange={e => setNickname(e.target.value)}
          />
          <span className="pointer-events-none absolute top-0 right-3.5 text-[12px] leading-[44px] text-sz-n-500 group-data-mobile/auth:right-0 group-data-mobile/auth:leading-4">
            {nickname.length}/{NICKNAME_MAX_LENGTH}
          </span>
        </div>
        <p
          id="nickname-help"
          aria-live="polite"
          className={cn(
            "mt-1.5 text-[12px] leading-[1.6] break-keep",
            isError
              ? "text-sz-danger-text"
              : isAvailable
                ? "text-sz-success-text"
                : "text-sz-n-500"
          )}
        >
          {message ||
            "SHOWROOMZ 앱에서만 써요. 쇼룸명은 승인된 뒤에 따로 정해요."}
        </p>
      </div>

      <TermsAgreement terms={terms} checked={agreed} onChange={setAgreed} />

      <AuthActions>
        <button
          type="button"
          onClick={() => setLeaving(true)}
          className={authButtonClass("line", "w-28 shrink-0")}
        >
          나가기
        </button>
        <button
          type="submit"
          disabled={!isAvailable || !requiredAgreed || submitting}
          className={authButtonClass("primary", "flex-1")}
        >
          {submitting && (
            <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/35 border-t-white" />
          )}
          다음
        </button>
      </AuthActions>

      {(leaving || blocker.state === "blocked") && (
        <LeaveJoinModal
          sheet={sheet}
          onClose={() => {
            setLeaving(false)
            blocker.reset?.()
          }}
          onLeave={() => {
            blocker.reset?.()
            onLeave()
          }}
        />
      )}
      {failure && (
        <JoinFailureModal
          failure={failure}
          sheet={sheet}
          onClose={() => setFailure(null)}
          onRetry={onIdentityRequired}
          onLogin={onLogin}
        />
      )}
      {viewing && (
        <TermsViewModal
          label={viewing.label}
          termsType={viewing.termsType}
          target="USER"
          onClose={() => setViewing(null)}
        />
      )}
    </form>
  )
}
