import { notify } from "@/common/lib/notify"
import { PreviewModal } from "@/common/components/PreviewModal/PreviewModal"
import { Button } from "@/components/ui/button"
import BrandAvatar from "@/features/connections/components/BrandAvatar/BrandAvatar"
import BrandMenu from "@/features/connections/components/BrandMenu/BrandMenu"
import DraftCard from "@/features/connections/components/Draft/DraftCard"
import DraftSendModal from "@/features/connections/components/Draft/DraftSendModal"
import {
  AcceptModal,
  CounterModal,
  WithdrawModal,
} from "@/features/connections/components/IssueThread/AdjustmentModals"
import IssuePanel from "@/features/connections/components/IssueThread/IssuePanel"
import { isClosedStatus } from "@/features/connections/components/IssueThread/issueView"
import type { AdjustmentResponse } from "@/features/connections/components/IssueThread/SystemCard"
import MessageInput from "@/features/connections/components/MessageInput/MessageInput"
import MessageList from "@/features/connections/components/MessageList/MessageList"
import {
  RequestFirstCard,
  ThreadProposalCard,
} from "@/features/connections/components/Proposal/ProposalCards"
import ProposalDocModal from "@/features/connections/components/Proposal/ProposalDocModal"
import {
  AcceptProposalModal,
  RejectProposalModal,
} from "@/features/connections/components/Proposal/ProposalModals"
import ProposalPanel from "@/features/connections/components/Proposal/ProposalPanel"
import VideoPlayerModal from "@/features/connections/components/VideoPlayerModal/VideoPlayerModal"
import {
  CONNECTED_THREAD_DATE_TEXT,
  CONNECTED_THREAD_STATUS_TEXT,
  ISSUE_CLOSED_INPUT_TEXT,
  ISSUE_NOTICE_TEXT,
  OPERATOR_CHANNEL_STATUS_TEXT,
  OPERATOR_CHANNEL_SUSPENDED_STATUS_TEXT,
  OPERATOR_NOTICE_TEXT,
} from "@/features/connections/constants/params"
import { useBrandHistory } from "@/features/connections/hooks/useBrandHistory"
import { useDraftContracts } from "@/features/connections/hooks/useDraftContracts"
import {
  useRespondProposal,
  useThreadProposals,
} from "@/features/connections/hooks/useProposals"
import { useGetThreadMessages } from "@/features/connections/hooks/useGetThreadMessages"
import { useMarkThreadRead } from "@/features/connections/hooks/useMarkThreadRead"
import { useOutgoingMessages } from "@/features/connections/hooks/useOutgoingMessages"
import {
  useAdjustmentActions,
  useGetThreadAdjustment,
} from "@/features/connections/hooks/useThreadAdjustment"
import {
  brandShortcuts,
  useThreadHeader,
} from "@/features/connections/hooks/useThreadHeader"
import type { ReceivedProposal } from "@/features/connections/services/proposalService"
import type {
  AttachmentSummary,
  ThreadListItem,
} from "@/features/connections/services/threadService"
import { downloadAttachment } from "@/features/connections/utils/download"
import { HOME_PATHS } from "@/features/home/constants/params"
import { useAccountStatus } from "@/features/home/hooks/useAccountStatus"
import { SETTLEMENT_LIST_PATH } from "@/features/settlement/constants/params"
import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"

interface ThreadPanelProps {
  thread: ThreadListItem
  /** 같은 브랜드와의 1:1 대화 — 종결된 이슈의 잠금 안내에서 넘어간다(시안 05 T3). 없으면 null */
  pairThread: ThreadListItem | null
  onOpenThread: (threadId: number) => void
  /** 계약 상세 [초안 보내기]로 넘어왔을 때 그 계약 — 초안 보내기 창(S20)을 연다. 처리 뒤 onDraftHandled */
  draftContractId?: number | null
  onDraftHandled?: () => void
  /** 계약 상세 「초안 승인 기록」에서 넘어온 메시지 — 스크롤 · 강조 */
  highlightMessageId?: number | null
}

/** 열린 초안 보내기 창 — [다시 보내기]면 계약 · 제목이 채워진다 */
interface DraftModalState {
  contractId: number | null
  title?: string
}

interface ProposalConfirm {
  kind: "accept" | "reject"
  proposal: ReceivedProposal
}

/** 열린 응답 모달 — 어느 제안에 답하는지 함께 든다 */
interface ResponseState {
  response: AdjustmentResponse
  proposalId: number
}

interface LightboxState {
  images: Array<AttachmentSummary>
  index: number
  senderLabel: string
}

/**
 * 오른쪽 대화(시안 04 A1 `.cs-thread` · 05 rev.4).
 *
 * 1:1 대화 — 머리 = 브랜드명 ▾(드롭다운) · 「MM.DD 연결」 · [계약 보기] [공구 보기](해당 건 있을 때만).
 * 정산 조정 이슈 스레드(kind = SETTLEMENT_ADJUSTMENT) — 같은 셸에 오른쪽 패널(300px)이 붙는다. 머리 = 브랜드명 ▾ ·
 * 「{공구명} · 정산 조정」 · [정산 상세]. 가운데는 대화와 시스템 한 줄뿐이고 응답 버튼은 패널에만 있다.
 * 종결 뒤 입력창은 잠금 안내 + 1:1 대화 링크다. 버튼 권한 · 차례는 전부 서버 값이다.
 */
export default function ThreadPanel(props: ThreadPanelProps) {
  const {
    thread,
    pairThread,
    onOpenThread,
    draftContractId = null,
    onDraftHandled,
    highlightMessageId = null,
  } = props
  const navigate = useNavigate()

  const { messages, hasNextPage, isFetchingNextPage, fetchNextPage } =
    useGetThreadMessages(thread.threadId)
  const { outgoing, send, retry, cancel } = useOutgoingMessages(thread.threadId)
  useMarkThreadRead(thread.threadId, thread.unreadCount)

  const isIssue = thread.kind === "SETTLEMENT_ADJUSTMENT"
  // 브랜드와의 1:1 대화 — [계약 보기] · [공구 보기]가 붙는 줄(시안 04 S1)
  const isBrandChat = thread.kind === "CONNECTION" && !thread.operatorChannel
  // 대화 헤더(12-09 2-3) — 브랜드 정보(상호 · 연결일)와 진행 중 계약 · 공구 id. 운영팀 채널은 부르지 않는다
  const header = useThreadHeader(thread.threadId, !thread.operatorChannel)
  const brand = header.data?.brand ?? null
  const brandHistory = useBrandHistory(thread.threadId, !thread.operatorChannel)
  const shortcuts = isBrandChat
    ? brandShortcuts(header.data)
    : { contract: null, groupBuy: null }
  const { isSuspended } = useAccountStatus()
  const { data: issueView } = useGetThreadAdjustment(thread.threadId, isIssue)
  const { counter, accept, withdraw } = useAdjustmentActions(thread.threadId)
  const [responding, setResponding] = useState<ResponseState | null>(null)
  const isResponding =
    counter.isPending || accept.isPending || withdraw.isPending

  const [lightbox, setLightbox] = useState<LightboxState | null>(null)
  const [playingVideo, setPlayingVideo] = useState<AttachmentSummary | null>(
    null
  )

  const currentImage = lightbox?.images[lightbox.index]

  // 받은 제안서(S14 ~ S19) — 서버에 아직 없어 개발 서버 목업만 부른다(배포본은 카드 · [제안서] 없음)
  const { data: proposalData } = useThreadProposals(
    thread.threadId,
    thread.counterpartName,
    isBrandChat
  )
  const respondProposal = useRespondProposal()
  const allProposals = useMemo(() => {
    if (!proposalData) return []
    const list = [...proposalData.proposals]
    if (proposalData.firstCard?.proposal) {
      list.push(proposalData.firstCard.proposal)
    }
    return list.sort((a, b) => b.receivedAt.localeCompare(a.receivedAt))
  }, [proposalData])
  const [isProposalPanelOpen, setProposalPanelOpen] = useState(false)
  const [selectedProposalId, setSelectedProposalId] = useState<number | null>(
    null
  )
  const [docProposal, setDocProposal] = useState<ReceivedProposal | null>(null)
  const [proposalConfirm, setProposalConfirm] =
    useState<ProposalConfirm | null>(null)
  const proposalActions = {
    isSuspended,
    selectedId: isProposalPanelOpen ? selectedProposalId : null,
    onView: (proposal: ReceivedProposal) => {
      setSelectedProposalId(proposal.proposalId)
      setProposalPanelOpen(true)
    },
    onReject: (proposal: ReceivedProposal) =>
      setProposalConfirm({ kind: "reject", proposal }),
    onAccept: (proposal: ReceivedProposal) =>
      setProposalConfirm({ kind: "accept", proposal }),
  }
  const submitProposalConfirm = () => {
    if (!proposalConfirm) return
    const { kind, proposal } = proposalConfirm
    respondProposal.mutate(
      { proposalId: proposal.proposalId, action: kind },
      {
        onSuccess: () => {
          notify.success(
            kind === "accept" ? "제안을 수락했어요" : "제안을 거절했어요",
            { message: `${proposal.brandName}에 알렸어요` }
          )
          setDocProposal(null)
        },
        onSettled: () => setProposalConfirm(null),
      }
    )
  }

  // 콘텐츠 초안(S20 ~ S23a) — 사전 검수 있는 체결 계약이 있을 때만 [초안 보내기]
  const drafts = useDraftContracts(
    thread.threadId,
    thread.counterpartName,
    isBrandChat
  )
  const [draftModal, setDraftModal] = useState<DraftModalState | null>(null)

  // 계약 상세 [초안 보내기]로 넘어왔으면 그 계약으로 창을 연다(초안 계약을 읽은 뒤 한 번)
  const isDraftsLoading = drafts.isLoading
  const sendableDrafts = drafts.sendable
  useEffect(() => {
    if (draftContractId === null) return
    if (isBrandChat && isDraftsLoading) return
    if (
      isBrandChat &&
      sendableDrafts.some(item => item.contractId === draftContractId)
    ) {
      setDraftModal({ contractId: draftContractId })
    } else {
      notify.warning("지금은 이 계약의 초안을 보낼 수 없어요", {
        message: "사전 검수가 있는 체결 계약만 게시 기한까지 보낼 수 있어요",
      })
    }
    onDraftHandled?.()
  }, [
    draftContractId,
    isBrandChat,
    isDraftsLoading,
    sendableDrafts,
    onDraftHandled,
  ])

  // 조정 상태를 아직 못 읽었으면 목록 줄의 요약으로 잠금을 정한다
  const issueStatus = issueView?.status ?? thread.adjustment?.status ?? "OPEN"
  const isIssueClosed = isIssue && isClosedStatus(issueStatus)
  const canSend = issueView ? issueView.permissions.canSend : !isIssueClosed
  const settlementId = issueView?.settlement.settlementId
  const openSettlement = () =>
    settlementId !== undefined &&
    navigate(`${SETTLEMENT_LIST_PATH}/${settlementId}`)

  const respondingProposal =
    responding && issueView
      ? (issueView.proposals.find(
          proposal => proposal.proposalId === responding.proposalId
        ) ?? issueView.latestProposal)
      : null
  const closeResponse = () => setResponding(null)

  const groupBuyTitle = issueView?.groupBuy.title ?? thread.groupBuyTitle

  return (
    <div className="flex min-w-0 flex-1">
      <div className="relative flex min-w-0 flex-1 flex-col bg-sz-n-50">
        <div className="relative flex h-16 shrink-0 items-center gap-3 border-b border-sz-n-200 bg-white px-5">
          {/* 브랜드 프로필 이미지 32px(12.15 추가 · 1220 §1) — 운영팀 채널은 아바타 없이 이름만 */}
          {!thread.operatorChannel && (
            <BrandAvatar
              imageUrl={thread.counterpartImageUrl}
              name={thread.counterpartName}
            />
          )}
          <div className="min-w-0 flex-1">
            {thread.operatorChannel ? (
              <div className="truncate text-[13px] font-semibold text-sz-n-900">
                {thread.counterpartName}
              </div>
            ) : (
              <BrandMenu
                brandName={thread.counterpartName}
                brand={brand}
                isBrandLoading={header.isLoading}
                history={brandHistory.data ?? null}
                isHistoryLoading={brandHistory.isLoading}
              />
            )}
            <div className="mt-0.5 truncate text-[11px] text-sz-n-500">
              {isIssue
                ? [groupBuyTitle, "정산 조정"].filter(Boolean).join(" · ")
                : thread.operatorChannel
                  ? isSuspended
                    ? OPERATOR_CHANNEL_SUSPENDED_STATUS_TEXT
                    : OPERATOR_CHANNEL_STATUS_TEXT
                  : brand?.connectedAt
                    ? CONNECTED_THREAD_DATE_TEXT(brand.connectedAt)
                    : CONNECTED_THREAD_STATUS_TEXT}
            </div>
          </div>
          {/*
            보조 버튼은 해당 건이 있을 때만(시안 04 S1 · DS v1.4) — 서명 진행 중 계약 → 06, 오픈 준비 ~ 주문 처리 중 공구 → 07.
            한 건이면 상세, 여러 건이면 목록(브랜드 필터)이다. 이슈 스레드는 [정산 상세] 하나(05 rev.4 ⑤).
          */}
          {isIssue && settlementId !== undefined && (
            <Button
              type="button"
              variant="outline"
              className="ml-auto shrink-0"
              onClick={openSettlement}
            >
              정산 상세
            </Button>
          )}
          {isBrandChat &&
            (shortcuts.contract ||
              shortcuts.groupBuy ||
              allProposals.length > 0 ||
              drafts.sendable.length > 0) && (
              <div className="ml-auto flex shrink-0 gap-1.5">
                {allProposals.length > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    aria-pressed={isProposalPanelOpen}
                    className={
                      isProposalPanelOpen
                        ? "border-sz-n-900 bg-sz-n-100"
                        : undefined
                    }
                    onClick={() => {
                      if (!isProposalPanelOpen && selectedProposalId === null) {
                        setSelectedProposalId(allProposals[0].proposalId)
                      }
                      setProposalPanelOpen(open => !open)
                    }}
                  >
                    제안서
                  </Button>
                )}
                {drafts.sendable.length > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setDraftModal({ contractId: null })}
                  >
                    초안 보내기
                  </Button>
                )}
                {shortcuts.contract && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => navigate(shortcuts.contract!.to)}
                  >
                    계약 보기
                  </Button>
                )}
                {shortcuts.groupBuy && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => navigate(shortcuts.groupBuy!.to)}
                  >
                    공구 보기
                  </Button>
                )}
              </div>
            )}
        </div>

        <MessageList
          messages={messages}
          outgoing={outgoing}
          counterpartName={thread.counterpartName}
          notice={
            thread.operatorChannel
              ? null
              : isIssue
                ? ISSUE_NOTICE_TEXT
                : OPERATOR_NOTICE_TEXT
          }
          hasOlderMessages={Boolean(hasNextPage)}
          isFetchingOlder={isFetchingNextPage}
          onLoadOlder={() => void fetchNextPage()}
          onRetry={retry}
          onCancel={cancel}
          onClickImage={(images, index, senderLabel) =>
            setLightbox({ images, index, senderLabel })
          }
          onPlayVideo={setPlayingVideo}
          issueView={isIssue ? (issueView ?? null) : null}
          leading={
            proposalData?.firstCard ? (
              <RequestFirstCard
                card={proposalData.firstCard}
                {...proposalActions}
              />
            ) : null
          }
          timeline={(proposalData?.proposals ?? []).map(proposal => ({
            key: `proposal-${proposal.proposalId}`,
            at: proposal.receivedAt,
            node: (
              <ThreadProposalCard proposal={proposal} {...proposalActions} />
            ),
          }))}
          renderMessage={message => {
            const draft = drafts.byMessageId.get(message.messageId)
            return draft ? (
              <DraftCard
                data={draft}
                message={message}
                onResend={(contractId, title) =>
                  setDraftModal({ contractId, title })
                }
                onOpenContract={contractId =>
                  navigate(HOME_PATHS.contract(contractId))
                }
                onPlayVideo={setPlayingVideo}
              />
            ) : null
          }}
          highlightMessageId={highlightMessageId}
        />

        {isProposalPanelOpen && allProposals.length > 0 && (
          <ProposalPanel
            proposals={allProposals}
            selectedId={selectedProposalId ?? allProposals[0].proposalId}
            onSelect={setSelectedProposalId}
            onClose={() => setProposalPanelOpen(false)}
            onOpenDocument={setDocProposal}
            onReject={proposalActions.onReject}
            onAccept={proposalActions.onAccept}
            isSuspended={isSuspended}
          />
        )}

        <MessageInput
          onSend={send}
          locked={
            canSend ? undefined : (
              // 한 덩어리로 감싼다 — 부모가 flex라 글자 조각 끝의 띄어쓰기가 사라졌다(「대화는수정테스트」 · 12-19 운영)
              <span>
                {ISSUE_CLOSED_INPUT_TEXT}
                {pairThread && (
                  <>
                    {" · 일반 대화는 "}
                    <button
                      type="button"
                      onClick={() => onOpenThread(pairThread.threadId)}
                      className="cursor-pointer font-medium text-sz-accent-600 hover:underline"
                    >
                      {pairThread.counterpartName} 1:1 대화 →
                    </button>
                  </>
                )}
              </span>
            )
          }
        />
      </div>

      {isIssue && issueView && (
        <IssuePanel
          view={issueView}
          isResponding={isResponding}
          onRespond={(response, proposalId) =>
            setResponding({ response, proposalId })
          }
          onOpenSettlement={openSettlement}
        />
      )}

      {issueView &&
        respondingProposal &&
        responding?.response === "COUNTER" && (
          <CounterModal
            view={issueView}
            proposal={respondingProposal}
            isPending={counter.isPending}
            onClose={closeResponse}
            onSubmit={(rewardAmount, reason) =>
              counter.mutate(
                {
                  adjustmentId: issueView.adjustmentId,
                  body: { rewardAmount, reason: reason || undefined },
                },
                {
                  onSuccess: () => notify.success("다른 금액을 제안했어요"),
                  onSettled: closeResponse,
                }
              )
            }
          />
        )}
      {issueView && respondingProposal && responding?.response === "ACCEPT" && (
        <AcceptModal
          view={issueView}
          proposal={respondingProposal}
          isPending={accept.isPending}
          onClose={closeResponse}
          onSubmit={() =>
            accept.mutate(
              {
                adjustmentId: issueView.adjustmentId,
                proposalId: respondingProposal.proposalId,
              },
              {
                onSuccess: () =>
                  notify.success("동의했어요", {
                    message: "정산 금액이 바뀌고 보류가 풀렸어요",
                  }),
                onSettled: closeResponse,
              }
            )
          }
        />
      )}
      {issueView &&
        respondingProposal &&
        responding?.response === "WITHDRAW" && (
          <WithdrawModal
            view={issueView}
            proposal={respondingProposal}
            isPending={withdraw.isPending}
            onClose={closeResponse}
            onSubmit={() =>
              withdraw.mutate(issueView, {
                onSuccess: () =>
                  notify.success("요청을 철회했어요", {
                    message: "원래 금액으로 확정되고 보류가 풀렸어요",
                  }),
                onSettled: closeResponse,
              })
            }
          />
        )}

      {docProposal && (
        <ProposalDocModal
          proposal={
            allProposals.find(
              proposal => proposal.proposalId === docProposal.proposalId
            ) ?? docProposal
          }
          isSuspended={isSuspended}
          onReject={() =>
            setProposalConfirm({ kind: "reject", proposal: docProposal })
          }
          onAccept={() =>
            setProposalConfirm({ kind: "accept", proposal: docProposal })
          }
          onClose={() => setDocProposal(null)}
        />
      )}
      {proposalConfirm?.kind === "accept" && (
        <AcceptProposalModal
          proposal={proposalConfirm.proposal}
          isPending={respondProposal.isPending}
          onClose={() => setProposalConfirm(null)}
          onSubmit={submitProposalConfirm}
        />
      )}
      {proposalConfirm?.kind === "reject" && (
        <RejectProposalModal
          proposal={proposalConfirm.proposal}
          isPending={respondProposal.isPending}
          onClose={() => setProposalConfirm(null)}
          onSubmit={submitProposalConfirm}
        />
      )}
      {draftModal && (
        <DraftSendModal
          threadId={thread.threadId}
          contracts={drafts.sendable}
          initialContractId={draftModal.contractId}
          initialTitle={draftModal.title}
          onClose={() => setDraftModal(null)}
        />
      )}

      <PreviewModal
        isOpen={Boolean(currentImage)}
        onOpenChange={open => !open && setLightbox(null)}
        imageUrl={currentImage?.fileUrl ?? ""}
        currentIndex={lightbox?.index ?? 0}
        fileLength={lightbox?.images.length ?? 0}
        onIndexChange={index =>
          setLightbox(current => current && { ...current, index })
        }
        senderLabel={lightbox?.senderLabel}
        onDownload={() =>
          currentImage && downloadAttachment(currentImage.attachmentId)
        }
      />

      <VideoPlayerModal
        attachment={playingVideo}
        onClose={() => setPlayingVideo(null)}
      />
    </div>
  )
}
