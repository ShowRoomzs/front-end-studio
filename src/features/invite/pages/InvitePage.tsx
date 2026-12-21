import { useCallback, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { useMutation, useQuery } from "@tanstack/react-query"
import toast from "react-hot-toast"

import { COOKIE_NAME } from "@/common/constants/cookie"
import { useCookie } from "@/common/hooks/useCookie"
import { cookie } from "@/common/lib/cookie"
import { mockScenario } from "@/common/utils/devMock"
import { RejectedApplicationModal } from "@/features/auth/components/RejectedApplicationModal"
import SignupPage from "@/features/auth/pages/SignupPage"
import type { LoginResult } from "@/features/auth/utils/resolveLoginResult"
import { DeclineSheet } from "@/features/invite/components/DeclineSheet"
import { InviteLoginStep } from "@/features/invite/components/InviteLoginStep"
import {
  InviteAppliedScreen,
  InviteClosedScreen,
  InviteJoinedScreen,
  InviteLoadingScreen,
  InvitePreparingScreen,
} from "@/features/invite/components/InviteResultScreens"
import {
  InviteBanner,
  InviteShell,
} from "@/features/invite/components/InviteShell"
import { ProposalView } from "@/features/invite/components/ProposalView"
import { INVITE_SCREEN_ENABLED } from "@/features/invite/constants/invite"
import { inviteService } from "@/features/invite/services/inviteService"
import { inviteButtonClass, inviteFineClass } from "@/features/invite/styles"
import type {
  InviteClaimResult,
  InviteDetail,
} from "@/features/invite/types/invite"
import { cn } from "@/lib/utils"

/**
 * 01m 제안 초대 · 모바일(ui-studio-01m-invite-mobile v0.4) — `/invite/:code`.
 *
 * 파트너센터 제안서의 QR · [링크 복사] · 안내문 끝 줄이 여기로 온다. 로그인 없이 열린다.
 *
 * 상태는 라우팅이 아니라 한 화면 안의 단계다:
 *   I1 제안서(proposal) → I2 로그인(login) → I3 신청(apply · 스튜디오 신청서 그대로) → I4 신청 완료(applied)
 *                                         ↘ I5 · I5a 이미 입점(joined) / 심사 중이면 바로 I4
 *   I6 [관심 없어요] 시트(전용 링크만) → I7 마감(closed)
 *
 * ⚠️ 서버에 초대 API가 아직 없다(AB 설계서 대기). 배포본은 서버를 부르지 않고 「준비 중」만 보이고,
 * 개발 서버는 목업(mocks/inviteMock.ts)으로 전 상태를 그린다 — `?mock=i2 … i7`로 바로 볼 수 있다.
 */
export default function InvitePage() {
  if (!INVITE_SCREEN_ENABLED) {
    return <InvitePreparingScreen />
  }
  return <InviteFlow />
}

type Step = "proposal" | "login" | "apply" | "applied" | "joined" | "closed"

/** 개발 서버 `?mock=` → 처음 보일 단계 */
const SCENARIO_STEP: Record<string, Step> = {
  i1: "proposal",
  i2: "login",
  i3: "apply",
  i4: "applied",
  i5: "joined",
  i5a: "joined",
  i6: "proposal",
  i7: "closed",
}

const SCENARIO_CLAIM: Record<string, InviteClaimResult> = {
  i5: { kind: "REQUEST_CREATED" },
  i5a: { kind: "ADDED_TO_THREAD", threadId: 1 },
}

type RejectedResult = Extract<LoginResult, { kind: "rejected" }>

function InviteFlow() {
  const { code = "" } = useParams<{ code: string }>()
  const navigate = useNavigate()
  const [scenario] = useState(() => mockScenario())

  const [role] = useCookie<string>(COOKIE_NAME.ROLE)
  const [, setAccessToken] = useCookie<string>(COOKIE_NAME.ACCESS_TOKEN)
  const [, setRefreshToken] = useCookie<string>(COOKIE_NAME.REFRESH_TOKEN)

  const [step, setStep] = useState<Step>(
    () => (scenario && SCENARIO_STEP[scenario]) || "proposal"
  )
  const [claimResult, setClaimResult] = useState<InviteClaimResult | null>(
    () => (scenario && SCENARIO_CLAIM[scenario]) || null
  )
  const [declineOpen, setDeclineOpen] = useState(scenario === "i6")
  const [declineError, setDeclineError] = useState<string | null>(null)
  const [rejected, setRejected] = useState<RejectedResult | null>(null)

  const inviteQuery = useQuery({
    queryKey: ["invite", code],
    queryFn: () => inviteService.getInvite(code),
    enabled: !!code,
    staleTime: Infinity,
    retry: false,
  })

  const claimMutation = useMutation({
    mutationFn: () => inviteService.claim(code),
    onSuccess: result => {
      setClaimResult(result)
      setStep("joined")
    },
    onError: () => {
      setStep("proposal")
      toast.error("제안을 넣지 못했어요. 잠시 후 다시 시도해 주세요.")
    },
  })

  const declineMutation = useMutation({
    mutationFn: () => inviteService.decline(code),
    onSuccess: () => {
      setDeclineOpen(false)
      setStep("closed")
    },
    onError: () => {
      setDeclineError("보내지 못했어요. 잠시 후 다시 시도해 주세요.")
    },
  })

  /** [신청하고 답하기] · 「로그인하고 답하기」 — 이미 스튜디오에 로그인한 크리에이터면 바로 넣는다 */
  const startAnswer = () => {
    if (role === "CREATOR") {
      claimMutation.mutate()
      return
    }
    setStep("login")
  }

  /**
   * I2 로그인 결과 → 다음 단계(시안 I2 설명).
   *
   * ⚠️ 여기서는 role 쿠키를 바꾸지 않는다. role이 바뀌면 App이 라우터를 통째로 다시 만들어
   * 이 화면이 처음부터 다시 그려진다(router.ts) — 진행 중인 단계가 사라진다. 토큰만 저장해 두고,
   * 스튜디오로 넘어가는 순간(openStudio)에 role을 쓰고 문서를 새로 띄운다.
   */
  const handleLoginResult = (result: LoginResult) => {
    switch (result.kind) {
      case "approved":
        setAccessToken(result.accessToken)
        setRefreshToken(result.refreshToken)
        claimMutation.mutate()
        return
      case "onboarding":
        // 승인됐지만 필수 정보를 아직 안 넣은 사람 — 온보딩부터. 이 초대를 요청함에 넣는 일은 서버가 맡아야 한다.
        navigate("/onboarding", {
          state: { registerToken: result.registerToken },
        })
        return
      case "pendingReview":
        setStep("applied")
        return
      case "rejected":
        // 01 C 모달 그대로(브랜드 쪽은 「기한 지남」)
        setRejected(result)
        return
      case "noApplication":
        // 신청 API가 로그인을 요구해 토큰부터 저장한다(01 로그인 모달 D와 같은 이유)
        setAccessToken(result.accessToken)
        if (result.refreshToken) {
          setRefreshToken(result.refreshToken)
        }
        setStep("apply")
        return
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
      claimResult?.kind === "ADDED_TO_THREAD"
        ? `/connections?threadId=${claimResult.threadId}`
        : "/connections?tab=requests"
    window.location.assign(target)
  }

  /** I4 [닫기] — QR로 연 탭은 스크립트로 닫히지 않는 일이 많아 로그인 화면으로 보낸다 */
  const closeApplied = () => {
    window.close()
    navigate("/login", { replace: true })
  }

  const backToProposal = useCallback(() => setStep("proposal"), [])
  const goApplied = useCallback(() => setStep("applied"), [])

  if (inviteQuery.isLoading || claimMutation.isPending) {
    return <InviteLoadingScreen />
  }

  const invite = inviteQuery.data ?? null
  if (!invite) {
    // 조회 실패 · 잘못된 코드 → I7
    return <InviteClosedScreen invite={null} />
  }

  if (step === "closed" || (invite.status === "CLOSED" && !scenario)) {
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
          />
          {rejected && (
            <RejectedApplicationModal
              reasonLabel={rejected.reasonLabel}
              reapplyAvailableAt={rejected.reapplyAvailableAt}
              onClose={() => setRejected(null)}
            />
          )}
        </>
      )
    case "apply":
      return (
        <SignupPage
          invite={{
            banner,
            // Z-2 — 브랜드가 받는 사람에 @아이디를 넣은 전용 링크만 미리 채운다
            prefillAccountId:
              invite.linkType === "PERSONAL"
                ? (invite.recipientAccountId ?? undefined)
                : undefined,
            onExit: backToProposal,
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
          target={
            claimResult?.kind === "ADDED_TO_THREAD" ? "thread" : "requests"
          }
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
              onDecline={() => {
                setDeclineError(null)
                setDeclineOpen(true)
              }}
              onAnswer={startAnswer}
            />
          }
          overlay={
            declineOpen && (
              <DeclineSheet
                brandName={invite.brand.name}
                sending={declineMutation.isPending}
                error={declineError}
                onCancel={() => setDeclineOpen(false)}
                onConfirm={() => declineMutation.mutate()}
              />
            )
          }
        >
          <ProposalView invite={invite} />
        </InviteShell>
      )
  }
}

/**
 * I1 아래 고정 줄 — [관심 없어요] [신청하고 답하기] + 「로그인하고 답하기」.
 * - [관심 없어요]는 받는 사람이 정해진 전용 링크에만(Z-2 · 공용 링크는 누가 눌렀는지 알 수 없다)
 * - 전용 링크를 이미 다른 사람이 썼으면 버튼 자리에 안내만(I7 메모)
 * - 주 버튼은 가입 화면이라 검정(01m · DS 「검정 주 액션은 로그인 · 가입 · 온보딩에만」)
 */
function ProposalFooter({
  invite,
  onDecline,
  onAnswer,
}: {
  invite: InviteDetail
  onDecline: () => void
  onAnswer: () => void
}) {
  if (invite.status === "TAKEN") {
    return (
      <p className="flex h-[52px] items-center justify-center rounded-[12px] bg-sz-n-50 text-[14px] text-sz-n-600">
        이미 다른 분이 신청한 링크예요
      </p>
    )
  }

  const canDecline = invite.linkType === "PERSONAL"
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
          className={inviteButtonClass("black")}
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
