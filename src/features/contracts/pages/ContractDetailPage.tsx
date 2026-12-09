import { DetailLayout } from "@/common/components/DetailLayout/DetailLayout"
import { usePageSubtitle } from "@/common/components/MainLayout/usePageSubtitle"
import RecordNav from "@/common/components/RecordNav/RecordNav"
import StatusBadge from "@/common/components/StatusBadge/StatusBadge"
import SanctionHoldBadge from "@/common/components/Suspension/SanctionHoldBadge"
import SuspensionNotice from "@/common/components/Suspension/SuspensionNotice"
import WarnBox from "@/common/components/WarnBox/WarnBox"
import { useGetShowroomName } from "@/common/hooks/useGetShowroomName"
import { notify } from "@/common/lib/notify"
import { formatDateTimeShort } from "@/common/utils/formatDate"
import { Button } from "@/components/ui/button"
import ContractPanel from "@/features/contracts/components/detail/k3/ContractPanel"
import {
  ClosedConditions,
  ClosureCard,
  ConditionsCard,
  DocumentsCard,
} from "@/features/contracts/components/detail/k3/ContractLeftCards"
import DeclineModal from "@/features/contracts/components/modals/DeclineModal"
import {
  ACTOR_LABEL,
  contractStatusLabel,
} from "@/features/contracts/constants/labels"
import {
  CREATOR_CONTRACT_INITIAL_PARAMS,
  CREATOR_CONTRACT_LIST_PATH,
} from "@/features/contracts/constants/params"
import {
  useDeclineContract,
  useRequestResend,
} from "@/features/contracts/hooks/useCreatorContractMutations"
import { useGetCreatorContractDetail } from "@/features/contracts/hooks/useCreatorContractQueries"
import type {
  ContractDeclineReason,
  CreatorContractNavigationParams,
  CreatorContractSortType,
  CreatorContractTab,
} from "@/features/contracts/types"
import {
  CLOSED_VIEWS,
  deriveCreatorView,
} from "@/features/contracts/utils/contractView"
import { formatMonthDay } from "@/features/contracts/utils/format"
import { toneToVariant } from "@/features/contracts/utils/statusBadge"
import { useAccountStatus } from "@/features/home/hooks/useAccountStatus"
import { useCallback, useMemo, useState } from "react"
import {
  useLocation,
  useNavigate,
  useParams as useRouteParams,
  useSearchParams,
} from "react-router-dom"

/**
 * 받은 계약 상세(시안 06 rev.7 · K3) — 왼쪽 카드(종결 사유 · 계약 문서 · 계약 조건) + 오른쪽 고정 패널.
 *
 * 인플루언서가 할 수 있는 일은 **거절 · 서명 안내 재발송 요청 · 스레드 이동 · 문서 다운로드**뿐이다.
 * 조건 입력 필드는 어디에도 없다(§27-4). 서명은 이 화면 밖(전자서명 링크)에서 일어난다.
 * 행동 버튼은 오른쪽 패널에만 둔다(DS v1.4 K3).
 */
export default function ContractDetailPage() {
  usePageSubtitle("계약서")
  const navigate = useNavigate()
  const location = useLocation()
  const { contractId: contractIdParam } = useRouteParams<{
    contractId: string
  }>()
  const [searchParams] = useSearchParams()
  const contractId = Number(contractIdParam)

  // 목록에서 들고 온 조건 — 서버가 이 범위로 이전/다음 ID를 계산한다
  const navParams = useMemo<CreatorContractNavigationParams>(
    () => ({
      tab: (searchParams.get("tab") ??
        CREATOR_CONTRACT_INITIAL_PARAMS.tab) as CreatorContractTab,
      keyword: searchParams.get("keyword") ?? "",
      sort: (searchParams.get("sort") ??
        CREATOR_CONTRACT_INITIAL_PARAMS.sort) as CreatorContractSortType,
    }),
    [searchParams]
  )

  const {
    data: detail,
    isLoading,
    isError,
  } = useGetCreatorContractDetail(contractId, navParams)
  const { data: showroom } = useGetShowroomName()
  const { isSuspended } = useAccountStatus()
  const { mutateAsync: decline, isPending: isDeclining } = useDeclineContract()
  const { mutateAsync: requestResend, isPending: isResending } =
    useRequestResend()

  const [isDeclineOpen, setIsDeclineOpen] = useState(false)

  const goToList = useCallback(() => {
    navigate({ pathname: CREATOR_CONTRACT_LIST_PATH, search: location.search })
  }, [navigate, location.search])

  const goTo = useCallback(
    (id: number) => {
      navigate({
        pathname: `${CREATOR_CONTRACT_LIST_PATH}/${id}`,
        search: location.search,
      })
    },
    [navigate, location.search]
  )

  const threadId = detail?.brand.threadId ?? null
  const openThread = useCallback(() => {
    navigate(
      threadId !== null ? `/connections?threadId=${threadId}` : "/connections"
    )
  }, [threadId, navigate])

  // [공구 관리 열기] — 체결 시 자동 생성된 공구 상세로 간다(GNB #4 공구 관리)
  const groupBuyId = detail?.groupBuy.groupBuyId ?? null
  const openGroupBuy = useCallback(() => {
    if (groupBuyId !== null) {
      navigate(`/group-buy/${groupBuyId}`)
    }
  }, [groupBuyId, navigate])

  const handleResend = useCallback(async () => {
    if (!detail || isResending) {
      return
    }
    try {
      const result = await requestResend(detail.contractId)
      // 「재발송했어요」가 아니라 「요청했어요」 — 실제 재발송은 운영자가 모두싸인에서 한다
      if (result.alreadyRequested) {
        notify.info("이미 접수된 재발송 요청이 있어요", {
          message: "운영자 확인을 기다려 주세요",
        })
      } else {
        notify.success("서명 안내 재발송을 요청했어요", {
          message: "운영자가 확인한 뒤 모두싸인에서 다시 보내요",
        })
      }
    } catch {
      // 인터셉터가 서버 문구를 토스트로 띄운다
    }
  }, [detail, isResending, requestResend])

  const handleDecline = useCallback(
    async (reasonCode: ContractDeclineReason, memo: string) => {
      if (!detail || isDeclining) {
        return
      }
      try {
        await decline({
          contractId: detail.contractId,
          body: { reasonCode, memo: memo.trim() === "" ? undefined : memo },
        })
        setIsDeclineOpen(false)
        notify.success("계약을 거절했어요", {
          message: "사유가 브랜드에게 전달돼요",
        })
      } catch {
        setIsDeclineOpen(false)
      }
    },
    [decline, detail, isDeclining]
  )

  if (isLoading) {
    return (
      <div className="rounded-[8px] border border-sz-n-200 bg-white px-5 py-10 text-center text-[12px] text-sz-n-500">
        불러오는 중…
      </div>
    )
  }

  if (isError || !detail) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-[8px] border border-sz-n-200 bg-white px-5 py-10 text-center">
        <div className="text-[13px] font-semibold text-sz-n-700">
          계약을 찾을 수 없어요
        </div>
        <div className="text-[12px] text-sz-n-500">
          아직 도착하지 않았거나 존재하지 않는 계약이에요
        </div>
        <Button type="button" variant="outline" size="sm" onClick={goToList}>
          목록
        </Button>
      </div>
    )
  }

  const view = deriveCreatorView(detail)
  const isClosed = CLOSED_VIEWS.includes(view)
  const isSigning =
    view === "signingNone" || view === "signingTheirs" || view === "signingMine"
  const myName = showroom?.showroomName ?? "나"
  /*
    시안 13 S3 — 정지 중 [서명 안내 다시 받기]는 비활성(서버 `CONTRACT_RESEND_REQUEST` 409가 받친다).
    서버 permissions는 정지를 보지 않아 내 보류 배지 · 계정 상태로 가른다.
  */
  const resendBlocked =
    !!detail.permissions.suspensionBlockedMessage ||
    isSuspended ||
    detail.sanctionHold?.kind === "MINE"

  // 시안 `.page-d` — 「브랜드 · 계약번호 · MM.DD 받음|체결|거절|만료|취소|해지」
  const headerEvent = (() => {
    switch (view) {
      case "concluded":
        return `${formatMonthDay(detail.stepper.concludedAt)} 체결`
      case "declined":
        return `${formatMonthDay(detail.closure.closedAt)} 거절`
      case "expired":
        return `${formatMonthDay(detail.closure.closedAt)} 만료`
      case "canceled":
        return `${formatMonthDay(detail.closure.closedAt)} 취소`
      case "terminated":
        return `${formatMonthDay(detail.closure.closedAt)} 해지`
      default:
        return `${formatMonthDay(detail.receivedAt)} 받음`
    }
  })()

  const termination = detail.terminationRequested

  return (
    <>
      <div className="mb-4 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[20px] font-semibold text-sz-n-900">
            <span className="min-w-0 break-keep">{detail.title}</span>
            <StatusBadge variant={toneToVariant(detail.statusTone)}>
              {contractStatusLabel(detail)}
            </StatusBadge>
            {/* 시안 13 S3 · R1 — 상태는 그대로 두고 보류 보조 배지만 붙인다(서버 `sanctionHold`) */}
            <SanctionHoldBadge hold={detail.sanctionHold} />
          </h1>
          <p className="mt-0.5 text-[12px] tabular-nums text-sz-n-600">
            {detail.brand.name} · {detail.contractNumber} · {headerEvent}
          </p>
        </div>
        <RecordNav
          onList={goToList}
          onPrev={
            detail.navigation.prevContractId !== null
              ? () => goTo(detail.navigation.prevContractId as number)
              : undefined
          }
          onNext={
            detail.navigation.nextContractId !== null
              ? () => goTo(detail.navigation.nextContractId as number)
              : undefined
          }
        />
      </div>

      <DetailLayout
        panel={
          <ContractPanel
            detail={detail}
            view={view}
            myName={myName}
            isResending={isResending}
            resendBlocked={resendBlocked}
            onRequestResend={handleResend}
            onOpenThread={openThread}
            onDecline={() => setIsDeclineOpen(true)}
            onOpenGroupBuy={openGroupBuy}
          />
        }
      >
        {/* 시안 13 S3 — 내 정지로 체결 보류(서버 `sanctionHold.kind = MINE`). 상태는 서명 진행중 그대로다 */}
        {isSigning && detail.sanctionHold?.kind === "MINE" && (
          <SuspensionNotice tone="warning">
            <b>계정 이용 정지 중이라 체결이 보류돼요.</b> 서명은 해 둘 수 있지만
            정지가 풀리기 전에는 운영자가 체결 처리를 하지 않고, 서명 기한도
            멈춰요.
          </SuspensionNotice>
        )}
        {/* 시안 13 R1 — 상대 브랜드 정지로 체결 보류. 정지 사실 · 사유는 말하지 않는다(서버 kind = COUNTERPARTY) */}
        {isSigning && detail.sanctionHold?.kind === "COUNTERPARTY" && (
          <SuspensionNotice tone="neutral">
            <b>상대 브랜드 사정으로 체결이 잠시 보류됐어요.</b> 서명은 해 둘 수
            있고, 서명 기한은 보류 기간 동안 멈춰요. 재개되면 알려 드릴게요.
          </SuspensionNotice>
        )}
        {/* 브랜드의 해지 요청이 처리 대기 중(1021 기-05) — 시안에 없는 안내라 문구를 최소로 둔다 */}
        {termination && (
          <WarnBox
            title={`${ACTOR_LABEL[termination.requesterType ?? "SELLER"]}가 이 계약의 해지를 요청했어요`}
            meta={formatDateTimeShort(termination.requestedAt)}
          >
            사유 {termination.reasonLabel}
            {termination.memo && ` · ${termination.memo}`}
            <br />
            의견은 <b>운영팀 채널</b>에서 받아요 · 운영자가 처리하기 전까지
            계약은 그대로 유지돼요
          </WarnBox>
        )}

        {isClosed ? (
          <>
            <ClosureCard detail={detail} view={view} />
            <ClosedConditions detail={detail} />
          </>
        ) : (
          <>
            {view === "concluded" && <DocumentsCard detail={detail} />}
            <ConditionsCard detail={detail} />
          </>
        )}
      </DetailLayout>

      {isDeclineOpen && (
        <DeclineModal
          detail={detail}
          isPending={isDeclining}
          onClose={() => setIsDeclineOpen(false)}
          onConfirm={handleDecline}
        />
      )}
    </>
  )
}
