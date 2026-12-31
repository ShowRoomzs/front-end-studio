import { useEffect, useRef, useState, type ReactNode } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { useLocation, useNavigate } from "react-router-dom"
import { isAxiosError } from "axios"
import {
  AuthActions,
  AuthHeading,
  AuthShell,
} from "@/common/components/Auth/AuthShell"
import { Stepper } from "@/common/components/Auth/Stepper"
import { FormField, RequiredMark } from "@/common/components/Auth/FormField"
import {
  authButtonClass,
  authInputClass,
  authReadonlyBoxClass,
} from "@/common/components/Auth/authStyles"
import { TermsAgreement } from "@/common/components/Auth/TermsAgreement"
import { AlertModal, ModalButton } from "@/features/auth/components/AlertModal"
import { ConfirmCheckRow } from "@/features/auth/components/ConfirmCheckRow"
import { InfoRows } from "@/features/auth/components/InfoRows"
import { JoinAccountStep } from "@/features/auth/components/JoinAccountStep"
import { JoinIdentityStep } from "@/features/auth/components/JoinIdentityStep"
import { NumberField } from "@/features/auth/components/NumberField"
import { TermsViewModal } from "@/features/auth/components/TermsViewModal"
import type { TermsType } from "@/common/services/termsService"
import {
  REQUIRED_TERM_KEYS,
  SIGNUP_TERMS,
  SIGNUP_TERM_NOTICES,
} from "@/features/auth/constants/terms"
import {
  authService,
  type TokenResponse,
} from "@/features/auth/services/authService"
import type { JoinRouteState } from "@/features/auth/types/join"
import { useCookie } from "@/common/hooks/useCookie"
import { COOKIE_NAME } from "@/common/constants/cookie"
import {
  ACCOUNT_ID_MAX_LENGTH,
  extractInstagramHandle,
  normalizeAccountId,
  validateAccountId,
  validateBusinessEmail,
  validateChannelUrl,
} from "@/features/auth/utils/studioValidation"

type Step = "confirm" | "identity" | "account" | "channel" | "terms" | "done"

/** 이미 회원 — 가입할 때 인증한 정보를 확인만 한다 */
const MEMBER_STEPS = [
  { key: "confirm", label: "본인 인증" },
  { key: "channel", label: "활동 채널" },
  { key: "terms", label: "약관 동의" },
]
/** 회원이 아님 — 회원가입부터 이어서 한다 */
const JOIN_STEPS = [
  { key: "identity", label: "본인 인증" },
  { key: "account", label: "회원가입" },
  { key: "channel", label: "활동 채널" },
  { key: "terms", label: "약관 동의" },
]

const SERVER_ERROR_MESSAGE =
  "일시적인 오류가 생겼어요. 잠시 후 다시 시도해 주세요."

const SUBMIT_ERROR_BY_CODE: Record<string, string> = {
  DUPLICATE_APPLICATION: "이미 심사 중인 신청이 있어요",
  ALREADY_REGISTERED: "이미 인플루언서로 가입한 계정이에요",
}

/**
 * 만 19세 미만 — 서버가 신청을 거절한다(BE 12-04 · 통합 요청 B1). 기준은 소비자 가입 때 본인인증(PASS)한 생년월일이고,
 * 생년월일이 없는 계정(본인인증 없이 가입)은 서버가 막지 않고 어드민 심사에 맡긴다. 오류 글 대신 창(S1d)을 띄운다.
 */
const UNDER_AGE_CODE = "CREATOR_APPLICATION_UNDER_AGE"

type ChannelForm = {
  channelUrl: string
  accountId: string
  followerCount: string
  businessEmail: string
}

/**
 * ui-studio-01b-signup — 쇼룸 스튜디오 회원가입 · 신청.
 * 회원이 아님: S1 본인 인증 → S2 회원가입 → S3 활동 채널 → S4 약관 → S5(4단계) · 회원: M1 → S3 → S4 → S5(3단계).
 * 어느 쪽인지는 로그인 화면이 넘긴 history state(JoinRouteState)로 가른다.
 *
 * 단계는 **별도 라우팅이 아니라 같은 화면**이다. 필수값이 모두 유효할 때만 각 단계의 주 버튼이 켜지고,
 * 미충족 시 에러 문구 없이 **버튼 비활성만으로** 표현한다(§8-1/§8-3 확정 원칙).
 *
 * 이미 회원인 사람에게는 본인 인증을 다시 묻지 않는다 — 서버가 소비자 가입 때 인증한 값을 쓴다.
 *
 * 제안 초대(01m I3)도 이 신청서를 그대로 쓴다 — `invite`를 넘기면 모든 단계 위에 초대 띠를 얹고,
 * 브랜드가 넣은 @아이디가 있으면 계정 아이디를 미리 채우며, 신청에 초대 코드를 실어 보내고(서버가 제안을 묶는다)
 * 제출 뒤 완료(H) 대신 I4로 넘긴다.
 */
export type SignupInviteOptions = {
  /** 모든 단계 위에 그리는 초대 띠 */
  banner: ReactNode
  /** 초대 코드 — 신청서 `inviteCode`로 보낸다 */
  code: string
  /** 브랜드가 받는 사람에 @아이디를 넣었을 때만 값이 있다(Z-2 · 이어받기 응답 `prefillAccountId`) */
  prefillAccountId?: string
  /** Step1 [이전] · 로그인 토큰이 없을 때 · 연령 미충족 [확인] — 초대 화면으로 돌아간다 */
  onExit: () => void
  /** 가입용 토큰의 시간이 지나는 등 다시 로그인해야 할 때 */
  onLogin: () => void
  /** 회원가입을 마침(토큰 저장 뒤) → 이어받기 */
  onJoined: () => void
  /** 신청 접수 → I4 신청 완료 */
  onSubmitted: () => void
}

export default function SignupPage({
  invite,
}: { invite?: SignupInviteOptions } = {}) {
  const navigate = useNavigate()
  const location = useLocation()
  const joinState = location.state as JoinRouteState | null
  const joining = joinState && "registerToken" in joinState ? joinState : null
  const [accessToken, setAccessToken] = useCookie<string>(
    COOKIE_NAME.ACCESS_TOKEN
  )
  const [, setRefreshToken, removeRefreshToken] = useCookie<string>(
    COOKIE_NAME.REFRESH_TOKEN
  )
  const prefillAccountId = invite?.prefillAccountId ?? ""

  /** 신청서를 떠날 때 — 초대에서 왔으면 초대 화면, 아니면 로그인 */
  const exit = () => (invite ? invite.onExit() : navigate("/login"))

  const goLogin = () => (invite ? invite.onLogin() : navigate("/login"))
  const setJoinState = (state: JoinRouteState) =>
    navigate(location.pathname, { replace: true, state })

  const [step, setStep] = useState<Step>(() => {
    if (joining) return joining.identityDone ? "account" : "identity"
    return joinState ? "channel" : "confirm"
  })
  const steps = joinState ? JOIN_STEPS : MEMBER_STEPS
  const stepIndex = steps.findIndex(s => s.key === step)
  const [serverError, setServerError] = useState<string | null>(null)

  // Step1
  const [identityConfirmed, setIdentityConfirmed] = useState(false)
  /** 서버가 만 19세 미만으로 신청을 거절했다 — 가입 때 인증한 생년월일이라 다시 인증하는 버튼은 없다 */
  const [ageBlocked, setAgeBlocked] = useState(false)

  // Step3
  const [agreements, setAgreements] = useState<Record<string, boolean>>({})
  const [viewingTerm, setViewingTerm] = useState<{
    label: string
    termsType: TermsType
  } | null>(null)

  // 완료(H) — 제출 시점에 고정해 둔다
  const [submittedAt, setSubmittedAt] = useState<Date | null>(null)

  const {
    control,
    getValues,
    setValue,
    formState: { errors, isValid, isSubmitting },
    handleSubmit,
  } = useForm<ChannelForm>({
    mode: "onChange",
    defaultValues: {
      channelUrl: "",
      accountId: prefillAccountId,
      followerCount: "",
      businessEmail: "",
    },
  })

  // 계정 아이디를 사용자가 직접 건드렸는지. 건드린 뒤에는 채널 주소가 바뀌어도 덮어쓰지 않는다.
  // 초대에서 미리 채운 값은 사용자가 고친 값처럼 다룬다 — 채널 주소를 넣어도 덮어쓰지 않는다.
  const accountIdEditedRef = useRef(!!prefillAccountId)
  const accountIdValue = useWatch({ control, name: "accountId" })

  // 신청 API는 로그인 상태를 요구한다(백엔드 @AuthenticationPrincipal).
  // 로그인 없이 URL로 직접 들어온 경우 제출이 불가능하므로 되돌려 보낸다.
  const onExitWithoutToken = invite?.onExit
  const isJoining = joining !== null
  useEffect(() => {
    // 회원가입 단계는 로그인 토큰 대신 가입용 토큰을 쓴다
    if (accessToken || isJoining) return
    if (onExitWithoutToken) {
      onExitWithoutToken()
    } else {
      navigate("/login", { replace: true })
    }
  }, [accessToken, isJoining, navigate, onExitWithoutToken])

  if (!accessToken && !isJoining) {
    return null
  }

  const handleChannelUrlChange = (
    value: string,
    onChange: (v: string) => void
  ) => {
    onChange(value)
    if (accountIdEditedRef.current) return
    const handle = extractInstagramHandle(value)
    if (handle) {
      setValue("accountId", handle, { shouldValidate: true })
    }
  }

  const handleJoined = (tokens: TokenResponse & { accessToken: string }) => {
    setAccessToken(tokens.accessToken)
    // 웹 가입은 갱신 토큰이 본문에 없을 수 있다 — 앞서 로그인한 다른 계정의 것이 남지 않게 지운다
    if (tokens.refreshToken) {
      setRefreshToken(tokens.refreshToken)
    } else {
      removeRefreshToken()
    }
    setJoinState({ joined: true })
    setStep("channel")
    invite?.onJoined()
  }

  const allRequiredTermsChecked = REQUIRED_TERM_KEYS.every(k => agreements[k])

  // "보기" 버튼 → 서버 약관 원문 모달(TermsViewModal)
  const termsWithView = SIGNUP_TERMS.map(t => ({
    ...t,
    onView: () => setViewingTerm({ label: t.label, termsType: t.termsType }),
  }))
  const noticesWithView = SIGNUP_TERM_NOTICES.map(n => ({
    ...n,
    onView: () => setViewingTerm({ label: n.label, termsType: n.termsType }),
  }))

  const onSubmit = async (values: ChannelForm) => {
    setServerError(null)
    try {
      await authService.apply({
        snsType: "INSTAGRAM",
        channelUrl: values.channelUrl.trim(),
        accountId: values.accountId.trim(),
        followerCount: Number(values.followerCount),
        inviteCode: invite?.code,
        businessEmail: values.businessEmail.trim(),
        agreeTermsOfService: !!agreements.agreeTermsOfService,
        agreeOperationalPolicy: !!agreements.agreeOperationalPolicy,
        agreePrivacyPolicy: !!agreements.agreePrivacyPolicy,
        agreeMarketingPolicy: !!agreements.agreeMarketingPolicy,
      })
      if (invite) {
        invite.onSubmitted()
        return
      }
      setSubmittedAt(new Date())
      setStep("done")
    } catch (err) {
      if (!isAxiosError(err) || !err.response) {
        setServerError(SERVER_ERROR_MESSAGE)
        return
      }
      const code = err.response.data?.code as string | undefined
      const message = err.response.data?.message as string | undefined
      if (code === UNDER_AGE_CODE) {
        setAgeBlocked(true)
        return
      }
      setServerError(
        (code && SUBMIT_ERROR_BY_CODE[code]) ?? message ?? SERVER_ERROR_MESSAGE
      )
    }
  }

  return (
    <AuthShell variant="form" subtitle="쇼룸 스튜디오 신청">
      {invite?.banner}
      <Stepper
        steps={steps.map(s => s.label)}
        current={step === "done" ? steps.length : stepIndex}
      />

      {serverError && (
        <div
          role="alert"
          className="mb-5 rounded-[6px] bg-sz-warning-bg px-[13px] py-[11px] text-[11px] leading-[1.6] text-sz-warning-text"
        >
          {serverError}
        </div>
      )}

      {step === "identity" && joining && (
        <JoinIdentityStep
          registerToken={joining.registerToken}
          initialFailure={joining.failure}
          sheet={!!invite}
          onDone={() => {
            setJoinState({
              registerToken: joining.registerToken,
              identityDone: true,
            })
            setStep("account")
          }}
          onLogin={goLogin}
          onUnderAge={exit}
        />
      )}

      {step === "account" && joining && (
        <JoinAccountStep
          registerToken={joining.registerToken}
          sheet={!!invite}
          onJoined={handleJoined}
          onIdentityRequired={() => {
            setJoinState({
              registerToken: joining.registerToken,
              failure: "failed",
            })
            setStep("identity")
          }}
          onLeave={exit}
          onLogin={goLogin}
        />
      )}

      {step === "confirm" && (
        <>
          <AuthHeading
            title="본인 인증"
            lead="SHOWROOMZ에 가입할 때 인증한 정보로 신청해요. 다시 인증하지 않아요."
          />
          <ConfirmCheckRow
            checked={identityConfirmed}
            onChange={setIdentityConfirmed}
            label="[필수] 가입할 때 인증한 본인 정보로 신청합니다"
          />
          <AuthActions>
            <PrevButton onClick={exit} />
            <button
              type="button"
              disabled={!identityConfirmed}
              onClick={() => setStep("channel")}
              className={authButtonClass("primary", "flex-1")}
            >
              다음
            </button>
          </AuthActions>
        </>
      )}

      {step === "channel" && (
        <>
          <AuthHeading title="활동 채널" />

          <FormField label="플랫폼">
            {/* §8-2: 원본 4종 선택은 폐기되고 Instagram 고정(읽기전용)으로 확정 */}
            <div className={authReadonlyBoxClass()}>Instagram</div>
          </FormField>

          <Controller
            control={control}
            name="channelUrl"
            rules={{
              required: "채널 주소를 입력해 주세요.",
              validate: validateChannelUrl,
            }}
            render={({ field }) => (
              <FormField
                label={
                  <>
                    채널 주소
                    <RequiredMark />
                  </>
                }
                htmlFor="channelUrl"
                error={errors.channelUrl?.message}
              >
                <input
                  id="channelUrl"
                  type="text"
                  placeholder="https://www.instagram.com/"
                  disabled={isSubmitting}
                  className={authInputClass(!!errors.channelUrl)}
                  value={field.value}
                  onBlur={field.onBlur}
                  onChange={e =>
                    handleChannelUrlChange(e.target.value, field.onChange)
                  }
                />
              </FormField>
            )}
          />

          <Controller
            control={control}
            name="accountId"
            rules={{
              required: "계정 아이디를 입력해 주세요.",
              validate: validateAccountId,
            }}
            render={({ field }) => (
              <FormField
                label={
                  <>
                    계정 아이디
                    <RequiredMark />
                    {prefillAccountId && (
                      <span className="ml-1.5 font-normal text-sz-n-500">
                        초대에서 채웠어요
                      </span>
                    )}
                  </>
                }
                htmlFor="accountId"
                error={errors.accountId?.message}
                help={
                  // 01m I3 — 브랜드가 넣은 값 그대로일 때만 초대 안내, 고치면 평소 안내
                  prefillAccountId && accountIdValue === prefillAccountId
                    ? "브랜드가 입력한 아이디예요. 다르면 고쳐 주세요"
                    : "채널 주소에서 자동으로 채워져요. 다르면 고쳐 주세요."
                }
              >
                <input
                  id="accountId"
                  type="text"
                  maxLength={ACCOUNT_ID_MAX_LENGTH}
                  placeholder="아이디를 입력해 주세요"
                  disabled={isSubmitting}
                  className={authInputClass(!!errors.accountId)}
                  value={field.value}
                  onBlur={field.onBlur}
                  // §7-2: 브라우저 기본 검증이 아니라 입력 즉시 허용 문자 외 전부 제거 + 소문자 변환.
                  // 한글 IME가 개입할 수 없는 문자 집합이라 조합 처리는 필요 없다.
                  onChange={e => {
                    accountIdEditedRef.current = true
                    field.onChange(normalizeAccountId(e.target.value))
                  }}
                />
              </FormField>
            )}
          />

          <Controller
            control={control}
            name="followerCount"
            rules={{
              required: "팔로워 수를 입력해 주세요.",
              validate: v =>
                Number(v) >= 0 || "팔로워 수는 0 이상으로 입력해 주세요.",
            }}
            render={({ field }) => (
              <FormField
                label={
                  <>
                    팔로워 수
                    <RequiredMark />
                  </>
                }
                htmlFor="followerCount"
                error={errors.followerCount?.message}
                help="운영팀이 채널 주소로 확인해요."
              >
                <NumberField
                  id="followerCount"
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  hasError={!!errors.followerCount}
                  placeholder="현재 팔로워 수를 입력해 주세요"
                  disabled={isSubmitting}
                />
              </FormField>
            )}
          />

          <Controller
            control={control}
            name="businessEmail"
            rules={{
              required: "업무 이메일을 입력해 주세요.",
              validate: validateBusinessEmail,
            }}
            render={({ field }) => (
              <FormField
                label={
                  <>
                    업무 이메일
                    <RequiredMark />
                  </>
                }
                htmlFor="businessEmail"
                error={errors.businessEmail?.message}
                help="심사 결과를 이 이메일로 보내 드려요."
              >
                <input
                  id="businessEmail"
                  type="email"
                  placeholder="example@email.com"
                  disabled={isSubmitting}
                  className={authInputClass(!!errors.businessEmail)}
                  {...field}
                />
              </FormField>
            )}
          />

          <AuthActions>
            {/* 가입을 마치고 온 사람은 되돌아갈 단계가 없다(S3) */}
            {!joinState && <PrevButton onClick={() => setStep("confirm")} />}
            <button
              type="button"
              disabled={!isValid}
              onClick={() => setStep("terms")}
              className={authButtonClass("primary", "flex-1")}
            >
              다음
            </button>
          </AuthActions>
        </>
      )}

      {step === "terms" && (
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <AuthHeading title="쇼룸 스튜디오 약관" />
          <TermsAgreement
            terms={termsWithView}
            notices={noticesWithView}
            checked={agreements}
            onChange={setAgreements}
          />

          <AuthActions>
            <PrevButton onClick={() => setStep("channel")} />
            <button
              type="submit"
              disabled={!allRequiredTermsChecked || !isValid || isSubmitting}
              className={authButtonClass("primary", "flex-1")}
            >
              {isSubmitting && (
                <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/35 border-t-white" />
              )}
              신청하기
            </button>
          </AuthActions>
        </form>
      )}

      {step === "done" && (
        <>
          <div className="text-center">
            <div className="mx-auto mb-4 grid size-[52px] place-items-center rounded-full bg-sz-success-bg text-sz-success-text">
              <svg
                viewBox="0 0 24 24"
                width="24"
                height="24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </div>
            <AuthHeading
              title="쇼룸 스튜디오 신청을 마쳤어요"
              lead={
                <>
                  심사 결과는 3영업일 내에 업무 이메일로 보내 드려요.
                  {joinState && (
                    <>
                      <br />
                      SHOWROOMZ 앱은 지금부터 같은 계정으로 쓸 수 있어요.
                    </>
                  )}
                </>
              }
            />
          </div>

          <InfoRows
            rows={[
              { label: "계정 아이디", value: `@${getValues("accountId")}` },
              {
                label: "신청 일시",
                value: submittedAt ? formatSubmittedAt(submittedAt) : "-",
              },
              { label: "결과 받을 이메일", value: getValues("businessEmail") },
            ]}
          />

          {/* §8-4: 완료 화면은 접수 완료라는 긍정적 상태만 전달한다.
              반려·재신청 안내는 로그인 화면의 반려 창에서만 다룬다. */}
          <AuthActions>
            <button
              type="button"
              onClick={() => navigate("/login")}
              className={authButtonClass("primary", "flex-1")}
            >
              로그인 화면으로
            </button>
          </AuthActions>
        </>
      )}

      {ageBlocked && (
        <AlertModal
          title="만 19세 이상만 신청할 수 있어요"
          actions={
            <ModalButton variant="primary" onClick={exit}>
              확인
            </ModalButton>
          }
        >
          본인 인증 결과 만 19세 미만으로 확인됐어요.
        </AlertModal>
      )}

      {/* 약관 원문 보기 모달 — 서버 문서(target=INFLUENCER) */}
      {viewingTerm && (
        <TermsViewModal
          label={viewingTerm.label}
          termsType={viewingTerm.termsType}
          onClose={() => setViewingTerm(null)}
        />
      )}
    </AuthShell>
  )
}

function formatSubmittedAt(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(
    date.getDate()
  )} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** 시안 `.acts .btn-secondary` — 112px */
function PrevButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={authButtonClass("line", "w-28 shrink-0")}
    >
      이전
    </button>
  )
}
