import { useCallback, useState } from "react"
import { useLocation, useNavigate, useParams } from "react-router-dom"
import { useMutation, useQuery } from "@tanstack/react-query"
import { isAxiosError } from "axios"
import toast from "react-hot-toast"

import { COOKIE_NAME } from "@/common/constants/cookie"
import { useCookie } from "@/common/hooks/useCookie"
import { cookie } from "@/common/lib/cookie"
import { RejectedApplicationModal } from "@/features/auth/components/RejectedApplicationModal"
import SignupPage from "@/features/auth/pages/SignupPage"
import type { JoinRouteState } from "@/features/auth/types/join"
import { isProposalChanged } from "@/common/utils/proposalUpdate"
import type { LoginResult } from "@/features/auth/utils/resolveLoginResult"
import { ChangedSheet } from "@/features/invite/components/ChangedSheet"
import { DeclineSheet } from "@/features/invite/components/DeclineSheet"
import { InviteLoginStep } from "@/features/invite/components/InviteLoginStep"
import {
  InviteAppliedScreen,
  InviteClosedScreen,
  InviteJoinedScreen,
  InviteLoadingScreen,
} from "@/features/invite/components/InviteResultScreens"
import {
  InviteBanner,
  InviteShell,
} from "@/features/invite/components/InviteShell"
import { ProposalView } from "@/features/invite/components/ProposalView"
import { INVITE_CLAIMED_CODE } from "@/features/invite/constants/invite"
import { inviteService } from "@/features/invite/services/inviteService"
import { inviteButtonClass, inviteFineClass } from "@/features/invite/styles"
import type {
  InviteDetail,
  ProposalInviteClaimDto,
} from "@/features/invite/types/invite"
import { cn } from "@/lib/utils"

/**
 * 01m 제안 초대 · 모바일(ui-studio-01m-invite-mobile v0.4) — `/invite/:code`.
 *
 * 파트너센터 제안서의 QR · [링크 복사] · 안내문 끝 줄이 여기로 온다. 로그인 없이 열린다.
 *
 * 상태는 라우팅이 아니라 한 화면 안의 단계다:
 *   I1 제안서(proposal) → I2 로그인(login) → 이어받기(claim) → I3 신청(apply · 스튜디오 신청서 그대로) → I4 신청 완료(applied)
 *                              ↳ 회원이 아니면 가입(join · I2b 본인 인증 → I2c 회원가입) → 이어받기 → I3(4단계 중 3단계)
 *                                                          ↘ I5 · I5a 이미 입점(joined) / 심사 중 신청에 묶임 → I4
 *   I1e 이어받으려는 사이 제안 내용이 바뀜 → [새 내용 보기] → I1
 *   I6 [관심 없어요] 시트(전용 링크만) → I7 마감(closed)
 *
 * 서버: 조회 · [관심 없어요]는 `/v1/common/proposal-invites/{code}`(로그인 없음), 이어받기는 로그인 뒤
 * `/v1/user/proposal-invites/{code}/claim`이 갈래(신청 필요 · 심사 중 · 요청함 · 대화방 · 마감)를 정한다.
 * 신청서는 `inviteCode`를 실어 보내 서버가 제안을 신청에 묶는다.
 */
export default function InvitePage() {
  return <InviteFlow />
}

type Step =
  "proposal" | "login" | "join" | "apply" | "applied" | "joined" | "closed"

type Joined = { target: "requests" } | { target: "thread"; threadId: number }

type RejectedResult = Extract<LoginResult, { kind: "rejected" }>

const errorCode = (error: unknown) =>
  isAxiosError(error)
    ? (error.response?.data?.code as string | undefined)
    : undefined

function InviteFlow() {
  const { code = "" } = useParams<{ code: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  /** 회원가입 진행 상태 — 휴대폰 본인 인증을 다녀오거나 새로고침해도 이어진다 */
  const joinState = location.state as JoinRouteState | null

  const [role] = useCookie<string>(COOKIE_NAME.ROLE)
  const [, setAccessToken] = useCookie<string>(COOKIE_NAME.ACCESS_TOKEN)
  const [, setRefreshToken] = useCookie<string>(COOKIE_NAME.REFRESH_TOKEN)

  const [step, setStep] = useState<Step>(
    joinState && "registerToken" in joinState ? "join" : "proposal"
  )
  const [joined, setJoined] = useState<Joined | null>(null)
  /** 이어받기 응답 — 전용 링크면 브랜드가 넣은 @아이디(I3 계정 아이디 미리 채움 · Z-2) */
  const [prefillAccountId, setPrefillAccountId] = useState<string>()
  /** 이어받기가 409 PROPOSAL_INVITE_CLAIMED — 조회 뒤 다른 사람이 먼저 이어받았다 */
  const [takenByOther, setTakenByOther] = useState(false)
  const [declineOpen, setDeclineOpen] = useState(false)
  const [declineError, setDeclineError] = useState<string | null>(null)
  /** 이어받으려는 사이 브랜드가 제안서를 수정함(I1e) */
  const [changedOpen, setChangedOpen] = useState(false)
  const [rejected, setRejected] = useState<RejectedResult | null>(null)

  const inviteQuery = useQuery({
    queryKey: ["invite", code],
    queryFn: () => inviteService.getInvite(code),
    enabled: !!code,
    staleTime: Infinity,
    retry: false,
  })

  /** 이어받기 갈래 → 다음 단계(61 설계서 6-4) */
  const applyClaim = (result: ProposalInviteClaimDto) => {
    switch (result.outcome) {
      case "NEED_APPLICATION":
        setPrefillAccountId(result.prefillAccountId ?? undefined)
        setStep("apply")
        return
      case "APPLICATION_PENDING":
        setStep("applied")
        return
      case "REQUEST_CREATED":
        setJoined({ target: "requests" })
        setStep("joined")
        return
      case "THREAD_CARD":
        setJoined(
          result.threadId !== null
            ? { target: "thread", threadId: result.threadId }
            : { target: "requests" }
        )
        setStep("joined")
        return
      default:
        // CLOSED · 모르는 값(옛 서버의 재신청 대기 등)
        setStep("closed")
        return
    }
  }

  const claimMutation = useMutation({
    mutationFn: () =>
      inviteService.claim(code, inviteQuery.data?.snapshotId ?? null),
    onSuccess: applyClaim,
    onError: error => {
      setStep("proposal")
      if (errorCode(error) === INVITE_CLAIMED_CODE) {
        setTakenByOther(true)
        return
      }
      if (isProposalChanged(error)) {
        setChangedOpen(true)
        return
      }
      toast.error("제안을 넣지 못했어요. 잠시 후 다시 시도해 주세요.")
    },
  })

  const declineMutation = useMutation({
    mutationFn: () => inviteService.decline(code),
    onSuccess: () => {
      setDeclineOpen(false)
      setStep("closed")
    },
    onError: error => {
      // 409 PROPOSAL_INVITE_CLOSED — 그사이 닫혔거나 이어받은 링크
      if (isAxiosError(error) && error.response?.status === 409) {
        setDeclineOpen(false)
        setStep("closed")
        return
      }
      setDeclineError("보내지 못했어요. 잠시 후 다시 시도해 주세요.")
    },
  })

  /** [신청하고 답하기] · 「로그인하고 답하기」 — 이미 스튜디오에 로그인한 크리에이터면 바로 이어받는다 */
  const startAnswer = () => {
    if (role === "CREATOR") {
      claimMutation.mutate()
      return
    }
    setStep("login")
  }

  /** I1e [새 내용 보기] → 새 내용으로 바뀐 제안서 맨 위 */
  const viewChanged = async () => {
    await inviteQuery.refetch()
    setChangedOpen(false)
    window.scrollTo(0, 0)
  }

  const setJoinState = (state: JoinRouteState | null) =>
    navigate(location.pathname, { replace: true, state })

  /** I2a [회원가입] → I2b. 초대 코드는 주소에 있어 끝까지 따라간다 */
  const startJoin = (registerToken: string) => {
    setJoinState({ registerToken })
    setStep("join")
  }

  /**
   * I2 로그인 결과 → 다음 단계(시안 I2 설명).
   *
   * ⚠️ 여기서는 role 쿠키를 바꾸지 않는다. role이 바뀌면 App이 라우터를 통째로 다시 만들어
   * 이 화면이 처음부터 다시 그려진다(router.ts) — 진행 중인 단계가 사라진다. 토큰만 저장해 두고,
   * 스튜디오로 넘어가는 순간(openStudio)에 role을 쓰고 문서를 새로 띄운다.
   */
  const handleLoginResult = (result: LoginResult) => {
    // 앞서 가입하던 흔적을 지운다 — 남아 있으면 이미 회원인 사람도 가입한 직후로 보여 본인 확인을 건너뛴다
    if (joinState) setJoinState(null)
    switch (result.kind) {
      case "approved":
        setAccessToken(result.accessToken)
        setRefreshToken(result.refreshToken)
        claimMutation.mutate()
        return
      case "onboarding":
        // 승인됐지만 필수 정보를 아직 안 넣은 사람 — 온보딩부터. registerToken만 있어 이어받기를 부를 수 없다(서버 미제공)
        navigate("/onboarding", {
          state: { registerToken: result.registerToken },
        })
        return
      case "pendingReview":
        // 심사 중이면 로그인이 403(토큰 없음)이라 이어받기(APPLICATION_PENDING 묶기)를 부를 수 없다 — 화면만 I4
        setStep("applied")
        return
      case "rejected":
        // 01 C 모달 → [새로 신청하기]면 이어받기 → I3. 토큰은 noApplication과 같은 이유로 먼저 저장한다
        if (result.accessToken) {
          setAccessToken(result.accessToken)
          if (result.refreshToken) {
            setRefreshToken(result.refreshToken)
          }
        }
        setRejected(result)
        return
      case "noApplication":
        // 이어받기 · 신청 API가 로그인을 요구해 토큰부터 저장한다 → 이어받기가 NEED_APPLICATION이면 I3
        setAccessToken(result.accessToken)
        if (result.refreshToken) {
          setRefreshToken(result.refreshToken)
        }
        claimMutation.mutate()
        return
      // 회원이 아님 · 같은 이메일은 로그인 화면이 창으로 묻는다(I2a)
      case "notMember":
      case "emailTaken":
      case "error":
        return
    }
  }

  /** I5 · I5a → 스튜디오 요청함 · 대화방. role이 바뀌므로 문서를 새로 띄운다(LoginPage와 같은 이유) */
  const openStudio = () => {
    if (cookie.get(COOKIE_NAME.ACCESS_TOKEN)) {
      cookie.set(COOKIE_NAME.ROLE, "CREATOR", { path: "/" })
    }
    const target =
      joined?.target === "thread"
        ? `/connections?threadId=${joined.threadId}`
        : "/connections?tab=requests"
    window.location.assign(target)
  }

  /** I4 [닫기] — QR로 연 탭은 스크립트로 닫히지 않는 일이 많아 로그인 화면으로 보낸다 */
  const closeApplied = () => {
    window.close()
    navigate("/login", { replace: true })
  }

  const backToProposal = useCallback(() => setStep("proposal"), [])
  const goLogin = useCallback(() => setStep("login"), [])
  const goApplied = useCallback(() => setStep("applied"), [])

  if (inviteQuery.isLoading || claimMutation.isPending) {
    return <InviteLoadingScreen />
  }

  const invite = inviteQuery.data ?? null
  if (!invite) {
    // 닫힌 링크 · 잘못된 코드 · 조회 실패 → I7
    return <InviteClosedScreen invite={null} />
  }

  if (step === "closed") {
    return <InviteClosedScreen invite={invite} />
  }

  const banner = (
    <InviteBanner
      brandName={invite.brand.name}
      brandImageUrl={invite.brand.profileImageUrl}
    />
  )

  switch (step) {
    case "login":
      return (
        <>
          <InviteLoginStep
            invite={invite}
            busy={claimMutation.isPending}
            onResult={handleLoginResult}
            onJoin={startJoin}
          />
          {rejected && (
            <RejectedApplicationModal
              reasonLabel={rejected.reasonLabel}
              reapplyAvailableAt={rejected.reapplyAvailableAt}
              onClose={() => setRejected(null)}
              onReapply={
                rejected.accessToken
                  ? () => {
                      setRejected(null)
                      claimMutation.mutate()
                    }
                  : undefined
              }
            />
          )}
        </>
      )
    // 가입(I2b · I2c)과 신청(I3)은 같은 신청서 — 어느 단계부터인지는 history state가 정한다
    case "join":
    case "apply":
      // 주소의 상태가 단계보다 한 박자 늦게 바뀐다 — 그 사이에 신청서를 그리면 로그인이 없다고 보고 되돌아간다
      if (step === "join" && !(joinState && "registerToken" in joinState)) {
        return <InviteLoadingScreen />
      }
      return (
        <SignupPage
          key={step}
          invite={{
            banner,
            code,
            prefillAccountId,
            onExit: backToProposal,
            onLogin: goLogin,
            onJoined: () => claimMutation.mutate(),
            onSubmitted: goApplied,
          }}
        />
      )
    case "applied":
      return <InviteAppliedScreen invite={invite} onClose={closeApplied} />
    case "joined":
      return (
        <InviteJoinedScreen
          invite={invite}
          target={joined?.target ?? "requests"}
          onOpen={openStudio}
        />
      )
    case "proposal":
      return (
        <InviteShell
          flush
          footer={
            <ProposalFooter
              invite={invite}
              taken={takenByOther}
              onDecline={() => {
                setDeclineError(null)
                setDeclineOpen(true)
              }}
              onAnswer={startAnswer}
            />
          }
          overlay={
            changedOpen ? (
              <ChangedSheet
                loading={inviteQuery.isFetching}
                onView={() => void viewChanged()}
              />
            ) : declineOpen ? (
              <DeclineSheet
                brandName={invite.brand.name}
                sending={declineMutation.isPending}
                error={declineError}
                onCancel={() => setDeclineOpen(false)}
                onConfirm={() => declineMutation.mutate()}
              />
            ) : null
          }
        >
          <ProposalView invite={invite} />
        </InviteShell>
      )
  }
}

/**
 * I1 아래 고정 줄 — [관심 없어요] [신청하고 답하기] + 「로그인하고 답하기」.
 * - [관심 없어요]는 받는 사람이 정해진 전용 링크에만(Z-2 · 공용 링크는 누가 눌렀는지 알 수 없다) — 서버 `canDecline`
 * - 전용 링크를 이미 다른 사람이 썼으면 버튼 자리에 안내만(I7 메모) — 조회 `CLAIMED_BY_OTHER` · 이어받기 409
 */
function ProposalFooter({
  invite,
  taken,
  onDecline,
  onAnswer,
}: {
  invite: InviteDetail
  taken: boolean
  onDecline: () => void
  onAnswer: () => void
}) {
  if (taken || invite.status === "TAKEN" || !invite.canApply) {
    return (
      <p className="flex h-[52px] items-center justify-center rounded-[12px] bg-sz-n-50 text-[14px] text-sz-n-600">
        이미 다른 분이 신청한 링크예요
      </p>
    )
  }

  const canDecline = invite.canDecline
  return (
    <>
      <div
        className={cn(
          "grid items-center gap-2",
          canDecline ? "grid-cols-[1fr_1.4fr]" : "grid-cols-1"
        )}
      >
        {canDecline && (
          <button
            type="button"
            onClick={onDecline}
            className={inviteButtonClass("line")}
          >
            관심 없어요
          </button>
        )}
        <button
          type="button"
          onClick={onAnswer}
          className={inviteButtonClass("primary")}
        >
          신청하고 답하기
        </button>
      </div>
      <div
        className={cn(
          inviteFineClass,
          "flex justify-center gap-3.5 text-[12.5px] text-sz-n-600"
        )}
      >
        <span>이미 쇼룸 스튜디오를 쓰고 있나요?</span>
        <button
          type="button"
          onClick={onAnswer}
          className="font-semibold text-sz-n-900 underline underline-offset-[3px]"
        >
          로그인하고 답하기
        </button>
      </div>
    </>
  )
}
