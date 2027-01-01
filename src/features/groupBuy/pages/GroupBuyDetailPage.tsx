import { statusText } from "@/common/utils/statusText"
import { DetailLayout } from "@/common/components/DetailLayout/DetailLayout"
import EmptyState from "@/common/components/EmptyState/EmptyState"
import { usePageSubtitle } from "@/common/components/MainLayout/usePageSubtitle"
import BackButton from "@/common/components/BackButton/BackButton"
import RecordNav from "@/common/components/RecordNav/RecordNav"
import { notify } from "@/common/lib/notify"
import { Button } from "@/components/ui/button"
import { useGetCreatorContractDetail } from "@/features/contracts/hooks/useCreatorContractQueries"
import {
  useCurrentEvidenceType,
  useCurrentTaxType,
} from "@/features/contracts/hooks/useCurrentEvidenceType"
import { operatorChannelPath } from "@/common/utils/operatorRequest"
import type { CreatorContractNavigationParams } from "@/features/contracts/types"
import { withDevScenario } from "@/features/contracts/utils/devFill"
import { evidenceOf } from "@/features/contracts/utils/evidence"
import {
  type ContractTerms,
  ExtensionCard,
  ItemSalesCard,
  ItemsCard,
  NoticeCard,
  OpenGateCard,
  OrderClosureCard,
  PostCard,
  RequestCard,
  SalesSummaryCard,
  SettledCard,
  SettlementCard,
  SuspendedCard,
  TermsCard,
  TerminationRequestCard,
} from "@/features/groupBuy/components/detail/StudioCards"
import { StudioPanel } from "@/features/groupBuy/components/detail/StudioPanel"
import {
  AcceptExtensionModal,
  PostEditorModal,
  RejectExtensionModal,
  SuspensionModal,
} from "@/features/groupBuy/components/modals/StudioModals"
import { GbBadge } from "@/features/groupBuy/components/shared/GbParts"
import { GROUP_BUY_LIST_PATH } from "@/features/groupBuy/constants/params"
import {
  useAcceptExtension,
  useEditPost,
  useGetCreatorGroupBuyDetail,
  useRejectExtension,
  useRequestSuspension,
  useSaveDraft,
  useSubmitPost,
} from "@/features/groupBuy/hooks/useCreatorGroupBuy"
import {
  endedSettlement as toEndedSettlement,
  headerMeta,
  isSelling,
  salesBasis,
  sellingSituation,
} from "@/features/groupBuy/utils/view"
import { useAccountStatus } from "@/features/home/hooks/useAccountStatus"
import { type ReactNode, useCallback, useMemo, useState } from "react"
import {
  useLocation,
  useNavigate,
  useParams as useRouteParams,
} from "react-router-dom"

type ModalKind = "post" | "accept" | "reject" | "suspension" | null

/** 계약 조건 카드용 계약 상세 조회 — 목록 조건 없이(이웃 계산이 필요 없다) */
const CONTRACT_NAV: CreatorContractNavigationParams = {
  tab: "ALL",
  keyword: "",
  sort: "RECEIVED_DESC",
}

/**
 * `/group-buy/:groupBuyId` — 상세 B1~B13이 모두 이 한 화면이다(시안 07 rev.6 · K3 틀).
 * 서버가 상태·요청·통지·권한을 판정해 내려주고, 화면은 그 값으로 맨 위 카드와 패널 문장을 고른다.
 * 왼쪽 = 상태별 맨 위 카드 → 판매 요약 → 상품별 판매 → 내 공구 게시물 → 계약 조건, 오른쪽 = 패널(버튼 · 이력).
 */
export default function GroupBuyDetailPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { groupBuyId: idParam } = useRouteParams<{ groupBuyId: string }>()
  const groupBuyId = Number(idParam)

  usePageSubtitle("공구 상세")

  // 목록 조건을 넘기면 서버가 그 범위로 이전/다음 공구를 계산한다
  const navParams = useMemo(() => {
    const query = new URLSearchParams(location.search)
    return {
      tab: query.get("tab") ?? undefined,
      keyword: query.get("keyword") || undefined,
      sort: query.get("sort") ?? undefined,
    }
  }, [location.search])

  const {
    data: detail,
    isLoading,
    isError,
  } = useGetCreatorGroupBuyDetail(groupBuyId, navParams)
  // 계약 조건의 세금 · 콘텐츠 의무는 공구 응답에 없다 — 원 계약 상세에서 읽는다
  const contractQuery = useGetCreatorContractDetail(
    detail?.contract.contractId ?? 0,
    CONTRACT_NAV
  )
  // 개발 서버의 `?mock=b4r` 시안 미리보기 — 배포본은 응답 그대로
  const contractData = useMemo(
    () =>
      contractQuery.data ? withDevScenario(contractQuery.data) : undefined,
    [contractQuery.data]
  )
  /*
    B4r 브랜드 해지 요청 · 운영팀 검토 중(Z-6) — 공구 응답에는 해지 요청이 없어 원 계약 상세의 `terminationRequested`를 읽는다.
    서버는 「공구 없음 · 준비중 · 준비완료」에서만 해지 요청을 받는다(ContractTerminationPolicy)
  */
  const preOpen =
    detail?.groupBuy.status === "PREPARING" ||
    detail?.groupBuy.status === "READY"
  const termination = preOpen
    ? (contractData?.terminationRequested ?? null)
    : null
  // 계약 조건 세금 행 — 계약 응답에 증빙 칸이 없어 기본정보의 현재 값으로(현금영수증까지 가른다)
  const currentEvidence = useCurrentEvidenceType()
  const taxType = useCurrentTaxType()
  const [modal, setModal] = useState<ModalKind>(null)
  // 시안 13 — 연장 수락 · 공구 게시물 등록은 정지 중 막힌다. 서버 permissions가 정지를 보지 않아 계정 상태로 가른다
  const { isSuspended } = useAccountStatus()

  const { mutate: saveDraft, isPending: isSaving } = useSaveDraft()
  const { mutate: submitPost, isPending: isSubmitting } = useSubmitPost()
  const { mutate: editPost, isPending: isEditing } = useEditPost()
  const { mutate: acceptExtension, isPending: isAccepting } =
    useAcceptExtension()
  const { mutate: rejectExtension, isPending: isRejecting } =
    useRejectExtension()
  const { mutate: requestSuspension, isPending: isSuspending } =
    useRequestSuspension()

  const closeModal = useCallback(() => setModal(null), [])

  const goToList = useCallback(() => {
    navigate({ pathname: GROUP_BUY_LIST_PATH, search: location.search })
  }, [navigate, location.search])

  const goToRecord = useCallback(
    (id: number) => {
      navigate({
        pathname: `${GROUP_BUY_LIST_PATH}/${id}`,
        search: location.search,
      })
    },
    [navigate, location.search]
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
      <div className="rounded-[8px] border border-sz-n-200 bg-white">
        <EmptyState
          title="공구를 찾을 수 없어요"
          description="삭제됐거나 내 공구가 아니에요."
          action={
            <Button
              variant="outline"
              onClick={() => navigate(GROUP_BUY_LIST_PATH)}
            >
              목록
            </Button>
          }
        />
      </div>
    )
  }

  const status = detail.groupBuy.status
  const selling = isSelling(detail)
  const situation = selling ? sellingSituation(detail) : null
  // [연장 수락]만 정지로 막힌다 — 서버 판정(BE 58 3-2)이 우선, 옛 서버면 계정 상태로
  const acceptBlocked =
    detail.permissions.canAcceptExtension === false || isSuspended
  const prevId = detail.navigation?.prevGroupBuyId ?? null
  const nextId = detail.navigation?.nextGroupBuyId ?? null

  const openThread = (threadId: number | null | undefined) => {
    navigate(threadId ? `/connections?threadId=${threadId}` : "/connections")
  }
  const openPairThread = () => openThread(detail.brand.pairThreadId)
  // 내 운영팀 채널 — 직권 중단 예고(B13)는 「공구 중단 의견」, 노출 중지(B5a)는 「노출 중지 문의」와 공구명을 붙여 연다.
  // 해지 요청(B4r)은 요청 이름이 없다(04b 맨 위 표에 없는 자리)
  const openOperatorChannel = () => {
    const request = termination
      ? undefined
      : situation === "notice"
        ? "GROUP_BUY_SUSPENSION"
        : detail.post.status === "EXPOSURE_SUSPENDED"
          ? "POST_HIDDEN"
          : undefined
    navigate(
      operatorChannelPath(request, {
        target: request && detail.groupBuy.title,
      })
    )
  }
  const openContract = () =>
    navigate(`/contracts/${detail.contract.contractId}`)
  // 게시물이 승인된 뒤(노출중·노출 중지)의 수정은 PATCH — 재승인 없이 바로 반영된다
  const isEditMode =
    detail.permissions.canEditPost && !detail.permissions.canWritePost
  // 시안 B11 — 종료 공구에 정산이 생겼는지(서버가 종료 공구에도 정산 상태를 내린다 · BE 11-15)
  const endedSettlement = toEndedSettlement(detail)
  const basis = salesBasis(detail, endedSettlement)
  // B11 [정산 보기] · B8 [정산 명세 보기] — 그 정산 상세로. id를 모르면 정산 목록
  const settlementId = detail.settlement?.settlementId ?? null
  const goSettlement = () =>
    navigate(settlementId ? `/settlement/${settlementId}` : "/settlement")

  const terms: ContractTerms | null | undefined = contractData
    ? {
        evidence: evidenceOf(contractData.settlement, currentEvidence),
        taxType,
        content: contractData.content,
        fixedFeeBusinessDays: contractData.fixedFee.paymentBusinessDays ?? null,
      }
    : contractQuery.isError
      ? null
      : undefined

  // ── 왼쪽 카드 — 맨 위 카드만 상태마다 바뀐다(rev.6 ①) ──
  const postCard = <PostCard key="post" detail={detail} />
  const salesCards = [
    <SalesSummaryCard key="summary" detail={detail} basis={basis} />,
    <ItemSalesCard key="items" detail={detail} basis={basis} />,
  ]
  // B4r — 해지 요청 카드가 맨 위(준비중 · 준비완료 같은 카드)
  const terminationCard = termination ? (
    <TerminationRequestCard
      key="termination"
      detail={detail}
      termination={termination}
    />
  ) : null
  let cards: Array<ReactNode>
  if (status === "PREPARING") {
    cards = [
      terminationCard,
      <OpenGateCard key="gate" detail={detail} />,
      postCard,
      <ItemsCard key="items" detail={detail} />,
    ]
  } else if (status === "READY" || status === "TERMINATED") {
    // B4 — 조건이 충족돼 「오픈까지」 카드가 사라진다
    cards = [
      terminationCard,
      postCard,
      <ItemsCard key="items" detail={detail} />,
    ]
  } else if (selling) {
    const top =
      situation === "notice" ? (
        <NoticeCard key="top" detail={detail} />
      ) : situation === "brandRequest" || situation === "myRequest" ? (
        <RequestCard key="top" detail={detail} />
      ) : situation === "extensionPending" ? (
        <ExtensionCard key="top" detail={detail} />
      ) : null
    // B5a — 노출 중지면 게시물 카드가 맨 위
    cards =
      situation === "suspendedPost"
        ? [postCard, ...salesCards]
        : [top, ...salesCards, postCard]
  } else {
    const top =
      status === "SETTLED" ? (
        <SettledCard key="top" detail={detail} />
      ) : status === "SUSPENDED" ? (
        <SuspendedCard key="top" detail={detail} />
      ) : endedSettlement ? (
        <SettlementCard
          key="top"
          detail={detail}
          settlement={endedSettlement}
        />
      ) : (
        <OrderClosureCard key="top" detail={detail} />
      )
    cards = [top, ...salesCards, postCard]
  }

  return (
    <>
      {/* 시안 13 R2 · 오픈 전 정지 보류는 안내 띠 · 머리 배지 없이 오른쪽 패널 상태 카드가 말한다(13 rev.4 ②) */}
      <div className="mb-4 flex items-center">
        <BackButton label="공구 목록으로" onClick={goToList} />
        <div className="mr-4 min-w-0 flex-1">
          {/* 헤더 = 제목 + 상태 배지 하나(목록과 같은 말) · 세부 상태는 패널에서 */}
          <h1 className="flex flex-wrap items-center gap-2 text-[20px] font-semibold text-sz-n-900">
            {detail.groupBuy.title}
            <GbBadge tone={detail.groupBuy.statusTone}>
              {statusText(detail.groupBuy.statusLabel)}
            </GbBadge>
          </h1>
          <p className="mt-0.5 text-[12px] tabular-nums text-sz-n-600">
            {headerMeta(detail, endedSettlement !== null)}
          </p>
        </div>
        <RecordNav
          onPrev={prevId !== null ? () => goToRecord(prevId) : undefined}
          onNext={nextId !== null ? () => goToRecord(nextId) : undefined}
        />
      </div>

      <DetailLayout
        rowSize="md"
        panel={
          <StudioPanel
            detail={detail}
            situation={situation}
            acceptBlocked={acceptBlocked}
            settlement={endedSettlement}
            termination={termination}
            actions={{
              onWritePost: () => setModal("post"),
              onOpenThread: openPairThread,
              onOpenOperatorChannel: openOperatorChannel,
              onAcceptExtension: () => setModal("accept"),
              onRejectExtension: () => setModal("reject"),
              onSuspension: () => setModal("suspension"),
              onGoSettlement: goSettlement,
            }}
          />
        }
      >
        {cards}
        <TermsCard
          detail={detail}
          terms={terms}
          onOpenContract={openContract}
        />
      </DetailLayout>

      {modal === "post" && (
        <PostEditorModal
          detail={detail}
          isEdit={isEditMode}
          isPending={isEditMode ? isEditing : isSubmitting}
          isSaving={isSaving}
          submitBlocked={isSuspended}
          onClose={closeModal}
          onSaveDraft={body =>
            saveDraft(
              { groupBuyId, body },
              {
                onSuccess: () => {
                  closeModal()
                  notify.success("임시저장했어요", {
                    message: "아직 운영팀 검토는 시작되지 않았어요.",
                  })
                },
              }
            )
          }
          onSubmit={body =>
            isEditMode
              ? editPost(
                  { groupBuyId, body },
                  {
                    onSuccess: () => {
                      closeModal()
                      // 노출 중지 중 수정은 자동으로 다시 노출되지 않는다 — 운영자가 확인하고 해제한다
                      notify.success(
                        "게시물을 수정했어요",
                        detail.post.status === "EXPOSURE_SUSPENDED"
                          ? {
                              message:
                                "운영팀이 확인한 뒤 노출 중지를 해제해요.",
                            }
                          : { message: "바로 반영됐어요." }
                      )
                    },
                  }
                )
              : submitPost(
                  { groupBuyId, body },
                  {
                    onSuccess: () => {
                      closeModal()
                      notify.success("게시물을 등록했어요", {
                        message:
                          "운영팀 검토가 시작돼요. 결과는 알림으로 와요.",
                      })
                    },
                  }
                )
          }
        />
      )}
      {modal === "accept" && (
        <AcceptExtensionModal
          detail={detail}
          storyCount={terms?.content.storyCount}
          isPending={isAccepting}
          onClose={closeModal}
          onConfirm={() =>
            acceptExtension(
              { groupBuyId, body: undefined },
              {
                onSuccess: () => {
                  closeModal()
                  notify.success("연장을 수락했어요", {
                    message: "종료일이 바뀌었어요.",
                  })
                },
              }
            )
          }
        />
      )}
      {modal === "reject" && (
        <RejectExtensionModal
          detail={detail}
          isPending={isRejecting}
          onClose={closeModal}
          onConfirm={body =>
            rejectExtension(
              { groupBuyId, body },
              {
                onSuccess: () => {
                  closeModal()
                  notify.success("연장 요청을 거절했어요", {
                    message: "원래 일정대로 진행돼요.",
                  })
                },
              }
            )
          }
        />
      )}
      {modal === "suspension" && (
        <SuspensionModal
          detail={detail}
          isPending={isSuspending}
          onClose={closeModal}
          onConfirm={body =>
            requestSuspension(
              { groupBuyId, body },
              {
                onSuccess: () => {
                  closeModal()
                  notify.success("중단을 요청했어요", {
                    message: "검토 중에도 공구는 계속 진행돼요.",
                  })
                },
              }
            )
          }
        />
      )}
    </>
  )
}
