import { notify } from "@/common/lib/notify"
import { PreviewModal } from "@/common/components/PreviewModal/PreviewModal"
import { Button } from "@/components/ui/button"
import BrandMenu from "@/features/connections/components/BrandMenu/BrandMenu"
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
import { useBrandInfo } from "@/features/connections/hooks/useBrandInfo"
import { useBrandShortcuts } from "@/features/connections/hooks/useBrandShortcuts"
import { useGetThreadMessages } from "@/features/connections/hooks/useGetThreadMessages"
import { useMarkThreadRead } from "@/features/connections/hooks/useMarkThreadRead"
import { useOutgoingMessages } from "@/features/connections/hooks/useOutgoingMessages"
import {
  useAdjustmentActions,
  useGetThreadAdjustment,
} from "@/features/connections/hooks/useThreadAdjustment"
import type {
  AttachmentSummary,
  ThreadListItem,
} from "@/features/connections/services/threadService"
import { withDevThreadEvents } from "@/features/connections/services/threadEventDevMock"
import { downloadAttachment } from "@/features/connections/utils/download"
import { useAccountStatus } from "@/features/home/hooks/useAccountStatus"
import { SETTLEMENT_LIST_PATH } from "@/features/settlement/constants/params"
import { useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"

interface ThreadPanelProps {
  thread: ThreadListItem
  /** 같은 브랜드와의 1:1 대화 — 종결된 이슈의 잠금 안내에서 넘어간다(시안 05 T3). 없으면 null */
  pairThread: ThreadListItem | null
  onOpenThread: (threadId: number) => void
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
  const { thread, pairThread, onOpenThread } = props
  const navigate = useNavigate()

  const { messages, hasNextPage, isFetchingNextPage, fetchNextPage } =
    useGetThreadMessages(thread.threadId)
  // 04b 자동 안내 — 서버 이벤트가 생기기 전엔 DEV에서만 목업을 섞는다(배포본은 그대로)
  const { operatorChannel, kind, counterpartName } = thread
  const shownMessages = useMemo(
    () =>
      withDevThreadEvents(messages, { operatorChannel, kind, counterpartName }),
    [messages, operatorChannel, kind, counterpartName]
  )
  const { outgoing, send, retry, cancel } = useOutgoingMessages(thread.threadId)
  useMarkThreadRead(thread.threadId, thread.unreadCount)

  const isIssue = thread.kind === "SETTLEMENT_ADJUSTMENT"
  // 브랜드와의 1:1 대화 — [계약 보기] · [공구 보기]가 붙는 줄(시안 04 S1)
  const isBrandChat = thread.kind === "CONNECTION" && !thread.operatorChannel
  const brandInfo = useBrandInfo(thread.threadId, !thread.operatorChannel)
  const shortcuts = useBrandShortcuts(thread.counterpartName, isBrandChat)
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
      <div className="flex min-w-0 flex-1 flex-col bg-sz-n-50">
        <div className="relative flex h-16 shrink-0 items-center gap-3 border-b border-sz-n-200 bg-white px-5">
          {/* 브랜드는 프로필 이미지가 없어 아바타 자리를 두지 않는다(DS v1.4 · 개편정리 4장) */}
          <div className="min-w-0 flex-1">
            {thread.operatorChannel ? (
              <div className="truncate text-[13px] font-semibold text-sz-n-900">
                {thread.counterpartName}
              </div>
            ) : (
              <BrandMenu
                brandName={thread.counterpartName}
                info={brandInfo.data ?? null}
                isLoading={brandInfo.isLoading}
              />
            )}
            <div className="mt-0.5 truncate text-[11px] text-sz-n-500">
              {isIssue
                ? [groupBuyTitle, "정산 조정"].filter(Boolean).join(" · ")
                : thread.operatorChannel
                  ? isSuspended
                    ? OPERATOR_CHANNEL_SUSPENDED_STATUS_TEXT
                    : OPERATOR_CHANNEL_STATUS_TEXT
                  : brandInfo.data
                    ? CONNECTED_THREAD_DATE_TEXT(brandInfo.data.connectedAt)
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
          {isBrandChat && (shortcuts.contract || shortcuts.groupBuy) && (
            <div className="ml-auto flex shrink-0 gap-1.5">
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
          messages={shownMessages}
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
        />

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
