import {
  isProposalChanged,
  PROPOSAL_UPDATED_CARD,
} from "@/common/utils/proposalUpdate"
import { notify } from "@/common/lib/notify"
import { queryClient } from "@/common/lib/queryClient"
import { THREAD_QUERY_KEYS } from "@/features/connections/constants/queryKeys"
import {
  withRequestLine,
  type OperatorRequest,
} from "@/common/utils/operatorRequest"
import { PreviewModal } from "@/common/components/PreviewModal/PreviewModal"
import { Button } from "@/components/ui/button"
import BrandAvatar from "@/common/components/BrandAvatar/BrandAvatar"
import BrandMenu from "@/features/connections/components/BrandMenu/BrandMenu"
import DraftCard from "@/features/connections/components/Draft/DraftCard"
import DraftSendModal from "@/features/connections/components/Draft/DraftSendModal"
import {
  AcceptModal,
  CounterModal,
  WithdrawModal,
} from "@/features/connections/components/IssueThread/AdjustmentModals"
import IssuePanel from "@/features/connections/components/IssueThread/IssuePanel"
import { SysLine } from "@/features/connections/components/IssueThread/SystemCard"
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
  ProposalChangedModal,
  RejectProposalModal,
} from "@/features/connections/components/Proposal/ProposalModals"
import NameTag from "@/features/connections/components/NameTag/NameTag"
import ProposalPanel from "@/features/connections/components/Proposal/ProposalPanel"
import { proposalLineText } from "@/features/connections/components/Proposal/proposalView"
import VideoPlayerModal from "@/features/connections/components/VideoPlayerModal/VideoPlayerModal"
import {
  CONNECTED_THREAD_DATE_TEXT,
  CONNECTED_THREAD_STATUS_TEXT,
  ISSUE_CLOSED_INPUT_TEXT,
  ISSUE_NOTICE_TEXT,
  OPERATOR_CHANNEL_STATUS_TEXT,
  OPERATOR_NOTICE_TEXT,
} from "@/features/connections/constants/params"
import { useBrandHistory } from "@/features/connections/hooks/useBrandHistory"
import { useDraftContracts } from "@/features/connections/hooks/useDraftContracts"
import {
  useReloadProposals,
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
import {
  toProposalFile,
  type ReceivedProposal,
} from "@/features/connections/services/proposalService"
import type {
  AttachmentSummary,
  ThreadListItem,
} from "@/features/connections/services/threadService"
import { downloadAttachment } from "@/features/connections/utils/download"
import { HOME_PATHS } from "@/features/home/constants/params"
import { useAccountStatus } from "@/features/home/hooks/useAccountStatus"
import { SETTLEMENT_LIST_PATH } from "@/features/settlement/constants/params"
import { useGetSettlementDetail } from "@/features/settlement/hooks/useSettlementQueries"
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
  /** 알림 「새 제안서」(H1a)에서 넘어온 제안 — 제안 패널을 열고 그 건을 고른다 */
  focusProposalSendId?: number | null
  /** 운영팀 채널에 붙은 요청(04b W3b) — 보내면 글 위에 남고, 보내거나 ✕를 누르면 뗀다 */
  operatorRequest?: OperatorRequest | null
  /** 입력칸에 미리 적는 글(「오류 문의」) */
  initialText?: string
  onRequestClear?: () => void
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
    focusProposalSendId = null,
    operatorRequest = null,
    initialText = "",
    onRequestClear,
  } = props
  const navigate = useNavigate()

  const { messages, hasNextPage, isFetchingNextPage, fetchNextPage } =
    useGetThreadMessages(thread.threadId)
  const { outgoing, send, retry, cancel, cancelAttachment } =
    useOutgoingMessages(thread.threadId)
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

  // 받은 제안서(S14 ~ S19) — 이 브랜드에게 받은 건(최신 순). 카드는 메시지 목록의 시스템 카드(첫 카드 · 제안서 카드 · 회색 한 줄)다
  const { data: proposalData } = useThreadProposals(
    thread.threadId,
    isBrandChat
  )
  const respondProposal = useRespondProposal()
  const allProposals = useMemo(
    () =>
      [...(proposalData ?? [])].sort((a, b) =>
        b.receivedAt.localeCompare(a.receivedAt)
      ),
    [proposalData]
  )
  const findProposal = (sendId: number) =>
    allProposals.find(proposal => proposal.sendId === sendId) ?? null
  const [isProposalPanelOpen, setProposalPanelOpen] = useState(false)
  const [selectedProposalId, setSelectedProposalId] = useState<number | null>(
    null
  )
  // 대화의 카드 [제안서 보기]로 연 제안 — 그 카드만 인디고 테두리(시안 04 S15a). 머리 [제안서]로 열면 없다(S15)
  const [pressedProposalId, setPressedProposalId] = useState<number | null>(
    null
  )
  // 알림에서 넘어온 제안 — 목록을 읽은 뒤 한 번 패널을 열고 고른다
  const [focusedSendId, setFocusedSendId] = useState<number | null>(null)
  if (
    focusProposalSendId !== null &&
    focusProposalSendId !== focusedSendId &&
    allProposals.some(proposal => proposal.sendId === focusProposalSendId)
  ) {
    setFocusedSendId(focusProposalSendId)
    setSelectedProposalId(focusProposalSendId)
    setProposalPanelOpen(true)
  }
  const [docProposal, setDocProposal] = useState<ReceivedProposal | null>(null)
  const [proposalConfirm, setProposalConfirm] =
    useState<ProposalConfirm | null>(null)
  /** 수락하려는 사이 내용이 바뀐 제안(S16b) */
  const [changedSendId, setChangedSendId] = useState<number | null>(null)
  const [isReloading, setReloading] = useState(false)
  const reloadProposals = useReloadProposals()
  const viewChangedProposal = async (sendId: number) => {
    setReloading(true)
    await reloadProposals()
    setReloading(false)
    setChangedSendId(null)
    setDocProposal(null)
    setSelectedProposalId(sendId)
    setProposalPanelOpen(true)
  }
  // 대화를 보는 사이 「제안서를 수정했어요」 줄이 오면 카드 · 패널 · 문서도 새 내용으로 바꾼다
  const lastUpdateId = Math.max(
    0,
    ...messages
      .filter(message => message.card?.cardType === PROPOSAL_UPDATED_CARD)
      .map(message => message.messageId)
  )
  useEffect(() => {
    if (lastUpdateId === 0) return
    void queryClient.invalidateQueries({
      queryKey: [THREAD_QUERY_KEYS.THREAD_PROPOSALS, thread.threadId],
    })
  }, [lastUpdateId, thread.threadId])
  const proposalActions = {
    isSuspended,
    selectedId: isProposalPanelOpen ? pressedProposalId : null,
    onView: (proposal: ReceivedProposal) => {
      setPressedProposalId(proposal.sendId)
      setSelectedProposalId(proposal.sendId)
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
      {
        sendId: proposal.sendId,
        action: kind,
        snapshotId: proposal.snapshotId,
      },
      {
        onSuccess: () => {
          notify.success(
            kind === "accept" ? "제안을 수락했어요" : "제안을 거절했어요",
            { message: `${proposal.brandName}에 알렸어요` }
          )
          setDocProposal(null)
        },
        onError: error => {
          if (isProposalChanged(error)) setChangedSendId(proposal.sendId)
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
        message: "사전 검수가 있는 성립된 계약만 공구 종료까지 보낼 수 있어요",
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
  // 이력의 「정산 생성」 — 조정 응답에는 없고 정산 상세에 있다
  const { data: issueSettlement } = useGetSettlementDetail(settlementId ?? NaN)
  const deadlineNotice = messages.find(
    message =>
      message.card?.cardType === "SETTLEMENT_ADJUSTMENT_DEADLINE_NOTICE"
  )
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
                <NameTag tone="neutral">운영</NameTag>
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
                  ? // 시안 13 rev.3 ③ S8 — 정지 중에도 운영팀 채널 머리는 평소와 같다
                    OPERATOR_CHANNEL_STATUS_TEXT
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
                        setSelectedProposalId(allProposals[0].sendId)
                      }
                      setPressedProposalId(null)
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
          isOperatorChannel={thread.operatorChannel}
          isIssue={isIssue}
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
          onCancelAttachment={cancelAttachment}
          onClickImage={(images, index, senderLabel) =>
            setLightbox({ images, index, senderLabel })
          }
          onPlayVideo={setPlayingVideo}
          issueView={isIssue ? (issueView ?? null) : null}
          renderMessage={(message, grouped) => {
            const card = message.card
            // S14 — 수락한 연결 요청 첫 카드(붙어 온 제안서 · 첨부)
            if (
              card?.cardType === "CONNECTION_REQUEST_ACCEPTED" &&
              card.connectionRequest
            ) {
              const request = card.connectionRequest
              return (
                <RequestFirstCard
                  card={{
                    requestedAt: request.requestedAt,
                    connectedAt: request.acceptedAt,
                    message: request.message,
                    proposal: card.proposal
                      ? findProposal(card.proposal.sendId)
                      : null,
                    files: (request.attachments ?? []).map(toProposalFile),
                  }}
                  {...proposalActions}
                />
              )
            }
            // S14 아래 · S15a — 대화로 받은 제안서 카드(상세를 아직 못 읽었으면 제목 한 줄)
            if (card?.cardType === "PROPOSAL_SENT" && card.proposal) {
              const proposal = findProposal(card.proposal.sendId)
              return proposal ? (
                <ThreadProposalCard
                  proposal={proposal}
                  grouped={grouped}
                  {...proposalActions}
                />
              ) : (
                <SysLine>{card.proposal.name ?? card.title}</SysLine>
              )
            }
            // S14a — 답하기 전에 브랜드가 제안서를 수정함
            if (card?.cardType === PROPOSAL_UPDATED_CARD) {
              return <SysLine>브랜드가 제안서를 수정했어요</SysLine>
            }
            // S18 · S18a — 수락 · 거절 · 거둬들임 회색 한 줄
            if (card?.proposal) {
              const line = proposalLineText(
                card.cardType,
                card.proposal,
                message.createdAt
              )
              if (line) return <SysLine>{line}</SysLine>
            }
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
            selectedId={selectedProposalId ?? allProposals[0].sendId}
            onSelect={sendId => {
              setPressedProposalId(null)
              setSelectedProposalId(sendId)
            }}
            onClose={() => setProposalPanelOpen(false)}
            onOpenDocument={setDocProposal}
            onReject={proposalActions.onReject}
            onAccept={proposalActions.onAccept}
            isSuspended={isSuspended}
          />
        )}

        <MessageInput
          request={operatorRequest}
          initialText={initialText}
          onRequestClear={onRequestClear}
          onSend={(content, files) => {
            send(
              operatorRequest
                ? withRequestLine(operatorRequest, content)
                : content,
              files
            )
            if (operatorRequest) onRequestClear?.()
          }}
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
          settlementCreatedAt={issueSettlement?.timeline.createdAt ?? null}
          deadlineNoticedAt={deadlineNotice?.createdAt ?? null}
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
              proposal => proposal.sendId === docProposal.sendId
            ) ?? docProposal
          }
          isSuspended={isSuspended}
          onReject={() =>
            setProposalConfirm({
              kind: "reject",
              proposal: findProposal(docProposal.sendId) ?? docProposal,
            })
          }
          onAccept={() =>
            setProposalConfirm({
              kind: "accept",
              proposal: findProposal(docProposal.sendId) ?? docProposal,
            })
          }
          onClose={() => setDocProposal(null)}
        />
      )}
      {changedSendId !== null && (
        <ProposalChangedModal
          isLoading={isReloading}
          onClose={() => {
            setChangedSendId(null)
            void reloadProposals()
          }}
          onView={() => void viewChangedProposal(changedSendId)}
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
