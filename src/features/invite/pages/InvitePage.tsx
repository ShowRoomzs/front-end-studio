import { useCallback, useLayoutEffect, useRef, useState } from "react"
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom"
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
import { ContactStep } from "@/features/invite/components/ContactStep"
import { InviteLoginStep } from "@/features/invite/components/InviteLoginStep"
import {
  InviteAcceptedScreen,
  InviteAppliedScreen,
  InviteClosedScreen,
  InviteContactDoneScreen,
  InviteContactLockedScreen,
  InviteDeclinedScreen,
  InviteLoadFailedScreen,
  InviteLoadingScreen,
  InviteNotFoundScreen,
} from "@/features/invite/components/InviteResultScreens"
import {
  InviteBanner,
  InviteShell,
} from "@/features/invite/components/InviteShell"
import { ProductDetailView } from "@/features/invite/components/ProductDetailView"
import { ProposalView } from "@/features/invite/components/ProposalView"
import { CONTACT_FORM_ENABLED } from "@/features/invite/constants/contact"
import { inviteService } from "@/features/invite/services/inviteService"
import { inviteButtonClass } from "@/features/invite/styles"
import type {
  InviteContactRequest,
  ProposalInviteClaimDto,
} from "@/features/invite/types/invite"
import {
  formatPhone,
  hasLeftContact,
  markContactLeft,
} from "@/features/invite/utils/inviteContact"

/**
 * 01m 제안 링크 · 모바일(ui-studio-01m-invite-mobile v0.53) — `/invite/:code`.
 *
 * 파트너센터 제안서의 QR · [링크 복사] · 안내문 끝 줄이 여기로 온다. 로그인 없이 열린다.
 *
 * 상태는 라우팅이 아니라 한 화면 안의 단계다:
 *   I1 제안서(proposal) ─ 상품 줄 → I1c 상품 상세(`?product=` · 뒤로 가면 보던 자리로)
 *     [거절] → I1b(declined) — 회신 기한 안에는 다시 수락할 수 있다
 *     [수락]
 *       · 로그인한 입점 인플루언서 → 바로 수락 I5(accepted)
 *       · 쇼룸에서 판매 → I2 로그인(login) → 입점했으면 I5 / 처음이면 가입(join) · 신청(apply) → I4(applied)
 *       · 공구 전용 링크로 판매 → I6 연락처(contact) → I6c(contactDone) — 로그인이 없다
 *   I1e 답하려는 사이 제안 내용이 바뀜 → [새 내용 보기] → I1
 *   I7 마감(closed) · I7a 잘못된 링크
 *
 * 신청서는 `inviteCode`를 실어 보내 서버가 제안을 신청에 묶고, 승인되면 연결과 수락을 한 번에 한다.
 */
export default function InvitePage() {
  return <InviteFlow />
}

type Step =
  | "proposal"
  | "declined"
  | "login"
  | "join"
  | "apply"
  | "applied"
  | "accepted"
  | "contact"
  | "contactDone"
  | "closed"

type RejectedResult = Extract<LoginResult, { kind: "rejected" }>

const statusOf = (error: unknown) =>
  isAxiosError(error) ? error.response?.status : undefined

const PRODUCT_PARAM = "product"

function InviteFlow() {
  const { code = "" } = useParams<{ code: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  /** 회원가입 진행 상태 — 휴대폰 본인 인증을 다녀오거나 새로고침해도 이어진다 */
  const joinState = location.state as JoinRouteState | null

  const [role] = useCookie<string>(COOKIE_NAME.ROLE)
  const [, setAccessToken] = useCookie<string>(COOKIE_NAME.ACCESS_TOKEN)
  const [, setRefreshToken] = useCookie<string>(COOKIE_NAME.REFRESH_TOKEN)

  /** 방금 남긴 번호 — 화면에만 쓰고 저장하지 않는다. 다시 열면 번호 없이 완료 화면(I6c) */
  const [contactPhone, setContactPhone] = useState<string | null>(null)
  const [step, setStep] = useState<Step>(() => {
    if (joinState && "registerToken" in joinState) return "join"
    return hasLeftContact(code) ? "contactDone" : "proposal"
  })
  const [threadId, setThreadId] = useState<number | null>(null)
  /** 답하려는 사이 브랜드가 제안서를 수정함(I1e) */
  const [changedOpen, setChangedOpen] = useState(false)
  const [rejected, setRejected] = useState<RejectedResult | null>(null)

  const [searchParams, setSearchParams] = useSearchParams()
  const productId = Number(searchParams.get(PRODUCT_PARAM)) || null
  /** 상품을 누를 때 보던 자리 — 뒤로 오면 되돌린다. null이면 상세 주소로 바로 연 것 */
  const proposalScrollRef = useRef<number | null>(null)
  useLayoutEffect(() => {
    if (productId !== null) window.scrollTo(0, 0)
    else if (proposalScrollRef.current !== null) {
      window.scrollTo(0, proposalScrollRef.current)
      proposalScrollRef.current = null
    }
  }, [productId])

  const inviteQuery = useQuery({
    queryKey: ["invite", code],
    queryFn: () => inviteService.getInvite(code),
    enabled: !!code,
    staleTime: Infinity,
    retry: false,
  })

  /** 로그인 뒤 수락 결과 → 다음 단계 */
  const applyClaim = (result: ProposalInviteClaimDto) => {
    switch (result.outcome) {
      case "ACCEPTED":
        setThreadId(result.threadId)
        setStep("accepted")
        return
      case "NEED_APPLICATION":
        setStep("apply")
        return
      case "APPLICATION_PENDING":
        setStep("applied")
        return
      default:
        setStep("closed")
        return
    }
  }

  /** 답하기 실패 — 바뀐 제안(I1e) · 닫힌 링크(I7) · 그 밖은 하던 화면에서 다시 */
  const handleAnswerError = (error: unknown, stayOn?: Step) => {
    if (isProposalChanged(error)) {
      setStep("proposal")
      setChangedOpen(true)
      return
    }
    if (statusOf(error) === 409) {
      setStep("closed")
      return
    }
    setStep(stayOn ?? "proposal")
    toast.error("보내지 못했어요. 잠시 후 다시 시도해 주세요.")
  }

  const view = inviteQuery.data
  const invite = view?.state === "open" ? view.invite : null
  const snapshotId = invite?.snapshotId ?? null

  const claimMutation = useMutation({
    mutationFn: () => inviteService.claim(code, snapshotId),
    onSuccess: applyClaim,
    onError: error => handleAnswerError(error),
  })

  const declineMutation = useMutation({
    mutationFn: () => inviteService.decline(code),
    onSuccess: () => {
      setStep("declined")
      window.scrollTo(0, 0)
    },
    onError: error => handleAnswerError(error),
  })

  const contactMutation = useMutation({
    mutationFn: (contact: InviteContactRequest) =>
      inviteService.leaveContact(code, contact, snapshotId),
    onSuccess: (_, contact) => {
      markContactLeft(code)
      setContactPhone(formatPhone(contact.phone))
      setStep("contactDone")
      window.scrollTo(0, 0)
    },
    onError: error => handleAnswerError(error, "contact"),
  })

  /** [수락] — 스튜디오에 로그인한 입점 인플루언서면 판매 방식과 상관없이 바로 수락한다 */
  const accept = () => {
    if (role === "CREATOR") {
      claimMutation.mutate()
      return
    }
    setStep(invite?.salesMethod === "EXTERNAL_LINK" ? "contact" : "login")
    window.scrollTo(0, 0)
  }

  const openProduct = (id: number) => {
    proposalScrollRef.current = window.scrollY
    setSearchParams({ [PRODUCT_PARAM]: String(id) })
  }
  const closeProduct = () => {
    if (proposalScrollRef.current !== null) navigate(-1)
    else setSearchParams({}, { replace: true })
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
        // 승인됐지만 필수 정보를 아직 안 넣은 사람 — 온보딩부터. registerToken만 있어 수락을 부를 수 없다(서버 미제공)
        navigate("/onboarding", {
          state: { registerToken: result.registerToken },
        })
        return
      case "pendingReview":
        // 심사 중이면 로그인이 403(토큰 없음)이라 수락(APPLICATION_PENDING 묶기)을 부를 수 없다 — 화면만 I4
        setStep("applied")
        return
      case "rejected":
        // 01 C 모달 → [새로 신청하기]면 수락 → I3. 토큰은 noApplication과 같은 이유로 먼저 저장한다
        if (result.accessToken) {
          setAccessToken(result.accessToken)
          if (result.refreshToken) {
            setRefreshToken(result.refreshToken)
          }
        }
        setRejected(result)
        return
      case "noApplication":
        // 수락 · 신청 API가 로그인을 요구해 토큰부터 저장한다 → 수락 결과가 NEED_APPLICATION이면 I3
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

  /** I5 → 스튜디오 스레드. role이 바뀌므로 문서를 새로 띄운다(LoginPage와 같은 이유) */
  const openStudio = () => {
    if (cookie.get(COOKIE_NAME.ACCESS_TOKEN)) {
      cookie.set(COOKIE_NAME.ROLE, "CREATOR", { path: "/" })
    }
    window.location.assign(
      threadId === null ? "/connections" : `/connections?threadId=${threadId}`
    )
  }

  /** I4 [닫기] — QR로 연 탭은 스크립트로 닫히지 않는 일이 많아 로그인 화면으로 보낸다 */
  const closeApplied = () => {
    window.close()
    navigate("/login", { replace: true })
  }

  const backToProposal = useCallback(() => setStep("proposal"), [])
  const goLogin = useCallback(() => setStep("login"), [])
  const goApplied = useCallback(() => setStep("applied"), [])

  if (inviteQuery.isPending || claimMutation.isPending) {
    return <InviteLoadingScreen />
  }

  if (!view) {
    const status = statusOf(inviteQuery.error)
    if (status === 400 || status === 404) return <InviteNotFoundScreen />
    return <InviteLoadFailedScreen onRetry={() => void inviteQuery.refetch()} />
  }
  if (view.state === "notFound") return <InviteNotFoundScreen />
  // 연락처를 남긴 사람은 그 뒤에 링크가 닫혀도 완료 화면이다 — 이미 수락한 제안이다
  if (step === "contactDone") {
    return (
      <InviteContactDoneScreen
        brandName={view.invite.brand.name}
        phone={contactPhone}
      />
    )
  }
  if (!invite || step === "closed") {
    return <InviteClosedScreen invite={view.invite} />
  }

  const banner = (
    <InviteBanner
      brandName={invite.brand.name}
      brandImageUrl={invite.brand.profileImageUrl}
      productSummary={invite.productSummary}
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
            onExit: backToProposal,
            onLogin: goLogin,
            onJoined: () => claimMutation.mutate(),
            onSubmitted: goApplied,
          }}
        />
      )
    case "applied":
      return <InviteAppliedScreen invite={invite} onClose={closeApplied} />
    case "accepted":
      return <InviteAcceptedScreen invite={invite} onOpen={openStudio} />
    case "declined":
      return (
        <InviteDeclinedScreen
          invite={invite}
          onReview={() => {
            backToProposal()
            window.scrollTo(0, 0)
          }}
        />
      )
    case "contact":
      if (!CONTACT_FORM_ENABLED) {
        return <InviteContactLockedScreen onReview={backToProposal} />
      }
      return (
        <ContactStep
          banner={banner}
          brandName={invite.brand.name}
          sending={contactMutation.isPending}
          onPrev={backToProposal}
          onSubmit={contact => contactMutation.mutate(contact)}
        />
      )
    case "proposal": {
      const product = invite.products.find(
        item => item.detailId !== null && item.detailId === productId
      )
      if (product && productId !== null) {
        return (
          <InviteShell flush>
            <ProductDetailView
              key={productId}
              code={code}
              brandName={invite.brand.name}
              product={product}
              productId={productId}
              onBack={closeProduct}
            />
          </InviteShell>
        )
      }
      return (
        <InviteShell
          flush
          footerClassName="px-5"
          footer={
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={declineMutation.isPending}
                onClick={() => declineMutation.mutate()}
                className={inviteButtonClass("line")}
              >
                거절
              </button>
              <button
                type="button"
                disabled={declineMutation.isPending}
                onClick={accept}
                className={inviteButtonClass("primary")}
              >
                수락
              </button>
            </div>
          }
          overlay={
            changedOpen ? (
              <ChangedSheet
                loading={inviteQuery.isFetching}
                onView={() => void viewChanged()}
              />
            ) : null
          }
        >
          <ProposalView invite={invite} onOpenProduct={openProduct} />
        </InviteShell>
      )
    }
  }
}
