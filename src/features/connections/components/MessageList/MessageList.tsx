import { requestText, splitRequestLine } from "@/common/utils/operatorRequest"
import UploadingChip from "@/features/connections/components/Attachment/UploadingChip"
import BroadcastCard from "@/features/connections/components/IssueThread/BroadcastCard"
import SystemCard from "@/features/connections/components/IssueThread/SystemCard"
import EventCard from "@/features/connections/components/ThreadEvent/EventCard"
import MessageBubble from "@/features/connections/components/MessageBubble/MessageBubble"
import type { AdjustmentView } from "@/features/connections/services/adjustmentService"
import type {
  AttachmentSummary,
  MessageItem,
} from "@/features/connections/services/threadService"
import type { OutgoingMessage } from "@/features/connections/types"
import {
  formatDayMark,
  formatMessageTime,
} from "@/features/connections/utils/format"
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from "react"

/** 메시지 사이에 시각 순서로 끼우는 항목 — 대화방의 받은 제안서 카드(S14) 등 */
export interface TimelineItem {
  key: string
  /** 이 시각보다 늦은 첫 메시지 앞에 놓인다 */
  at: string
  node: ReactNode
}

interface MessageListProps {
  messages: Array<MessageItem>
  outgoing: Array<OutgoingMessage>
  counterpartName: string
  /** 운영팀 채널 — 내 글 첫 줄의 요청 이름을 글 위로 올려 보여 준다 */
  isOperatorChannel?: boolean
  /** 정산 조정 이슈 스레드 — 첨부 묶음에 [전체 다운로드]가 없다(시안 05) */
  isIssue?: boolean
  /** 대화 맨 위 회색 한 줄(시안 04 A1 ⑤ `.th-sys`) — 운영팀 채널은 없다 */
  notice?: string | null
  hasOlderMessages: boolean
  isFetchingOlder: boolean
  onLoadOlder: () => void
  onRetry: (clientMessageId: string) => void
  onCancel: (clientMessageId: string) => void
  onCancelAttachment: (clientMessageId: string, localId: string) => void
  /** `senderLabel`은 라이트박스 상단의 "보낸 사람 · 시각" 표기다 */
  onClickImage: (
    images: Array<AttachmentSummary>,
    index: number,
    senderLabel: string
  ) => void
  onPlayVideo: (attachment: AttachmentSummary) => void
  /** 이슈 스레드의 조정 상태 — 시스템 한 줄의 이름 · 금액을 보탠다(1:1 스레드면 null) */
  issueView?: AdjustmentView | null
  /** 안내 한 줄 아래 · 메시지 위 — 수락한 연결 요청 첫 카드(S14) */
  leading?: ReactNode
  /** 메시지 사이에 시각 순서로 끼우는 카드 */
  timeline?: Array<TimelineItem>
  /**
   * 메시지 하나를 다른 모양으로 그린다(초안 카드 S21 ~ S23a) — null이면 기본 말풍선.
   * `grouped`는 상대가 같은 시각에 이어 보낸 것이라 이름을 다시 쓰지 않는다는 뜻이다
   */
  renderMessage?: (message: MessageItem, grouped: boolean) => ReactNode | null
  /** 이 메시지로 스크롤하고 강조한다(계약 상세 「초안 승인 기록」에서 넘어올 때) — 불러온 범위에 없으면 무시 */
  highlightMessageId?: number | null
}

function splitTimeline(
  timeline: Array<TimelineItem>,
  messages: Array<MessageItem>
) {
  const sorted = [...timeline].sort((a, b) => a.at.localeCompare(b.at))
  let cursor = 0
  const timelineBefore = messages.map(message => {
    const start = cursor
    while (cursor < sorted.length && sorted[cursor].at <= message.createdAt) {
      cursor += 1
    }
    return sorted.slice(start, cursor)
  })
  return { timelineBefore, timelineRest: sorted.slice(cursor) }
}

const isProposalCard = (message: MessageItem | undefined) =>
  message?.card?.cardType === "PROPOSAL_SENT"

/** 상대가 같은 시각(분)에 이어 보낸 두 번째 것부터 — 이름을 한 번만 쓴다(시안 04 S14 · 05 T1a) */
function continuesPrevious(
  message: MessageItem,
  previous: MessageItem | null | undefined
) {
  const fromCounterpart = (item: MessageItem) =>
    !item.mine && (item.messageType !== "SYSTEM" || isProposalCard(item))
  return (
    !!previous &&
    fromCounterpart(message) &&
    fromCounterpart(previous) &&
    formatDayMark(previous.createdAt) === formatDayMark(message.createdAt) &&
    formatMessageTime(previous.createdAt) ===
      formatMessageTime(message.createdAt)
  )
}

/** 수락한 연결 요청 첫 카드의 날짜 줄은 대화가 열린 날이 아니라 요청받은 날이다(시안 04 S14) */
function requestDayMark(
  message: MessageItem,
  previous: MessageItem | null
): string | null {
  const requestedAt = message.card?.connectionRequest?.requestedAt
  if (
    message.card?.cardType !== "CONNECTION_REQUEST_ACCEPTED" ||
    !requestedAt
  ) {
    return null
  }
  // 이전 대화가 남아 있으면 날짜가 거꾸로 가지 않게 한다
  const requestDay = formatDayMark(requestedAt)
  return previous && requestDay <= formatDayMark(previous.createdAt)
    ? null
    : requestDay
}

/** 운영팀 채널의 글 위 이름 — 답변이면 「{요청}에 답변」, 서버가 요청으로 받은 글이면 요청 이름 · 대상 */
function serverLabel(message: MessageItem) {
  if (message.replyTo) return `${message.replyTo.label}에 답변`
  const request = message.request
  return request
    ? requestText({ label: request.label, target: request.targetName })
    : undefined
}

/** 말풍선 글 — 요청으로 보낸 글이면 첫 줄의 요청 이름을 뗀다 */
function bubbleText(content: string | null, canHaveRequest: boolean) {
  if (!canHaveRequest) return { content }
  const split = splitRequestLine(content)
  return {
    content: split.content,
    requestLabel: split.request ? requestText(split.request) : undefined,
  }
}

/** 기본 모양 — 자동 안내(04b) · 시스템 카드 · 말풍선 */
function DefaultMessage(props: {
  message: MessageItem
  stacked: boolean
  grouped: boolean
  /** 바로 아래 제안서 카드가 시각을 대신 보인다 */
  hideTime: boolean
  counterpartName: string
  isOperatorChannel: boolean
  isIssue: boolean
  issueView: AdjustmentView | null
  onClickImage: MessageListProps["onClickImage"]
  onPlayVideo: MessageListProps["onPlayVideo"]
}) {
  const {
    message,
    stacked,
    grouped,
    hideTime,
    counterpartName,
    isOperatorChannel,
    isIssue,
    issueView,
    onClickImage,
    onPlayVideo,
  } = props
  const event = message.card?.event ?? null
  if (event) {
    return (
      <EventCard
        event={event}
        createdAt={message.createdAt}
        className={stacked ? "-mt-3" : undefined}
      />
    )
  }
  const handleClickImage = (images: Array<AttachmentSummary>, index: number) =>
    onClickImage(
      images,
      index,
      `${message.mine ? "나" : counterpartName} · ${formatMessageTime(message.createdAt)}`
    )
  if (message.card?.cardType === "OPERATOR_BROADCAST") {
    return (
      <BroadcastCard
        message={message}
        card={message.card}
        senderName={counterpartName}
        onClickImage={handleClickImage}
        onPlayVideo={onPlayVideo}
      />
    )
  }
  if (message.messageType === "SYSTEM") {
    return <SystemCard message={message} view={issueView} />
  }
  const bubble = bubbleText(message.content, isOperatorChannel && message.mine)
  return (
    <MessageBubble
      isMine={message.mine}
      senderName={grouped ? undefined : counterpartName}
      content={bubble.content}
      requestLabel={serverLabel(message) ?? bubble.requestLabel}
      attachments={message.attachments}
      timestamp={hideTime ? "" : formatMessageTime(message.createdAt)}
      onClickImage={handleClickImage}
      onPlayVideo={onPlayVideo}
      allowBulkDownload={!isIssue}
    />
  )
}

/** 맨 아래에서 이만큼(px) 안쪽이면 「맨 아래를 보는 중」으로 친다 */
const STICK_TO_BOTTOM_THRESHOLD = 120

/**
 * 스레드 본문 (시안 `.th-body`).
 *
 * 스레드를 열면 가장 최근 메시지(맨 아래)부터 보인다. 맨 아래를 보는 동안에는 메시지 도착 · 이미지 로드 ·
 * 고정 카드 표시로 높이가 바뀌어도 맨 아래에 붙어 있고, 위로 올려 읽는 중이면 끌어내리지 않는다.
 *
 * 오래된 메시지는 위로 스크롤할 때 이어서 불러온다. 그때 스크롤이 튀지 않도록
 * 불러오기 전후의 `scrollHeight` 차이만큼 위치를 보정한다 — 보정하지 않으면
 * 새로 붙은 높이만큼 읽던 자리가 아래로 밀려난다.
 */
export default function MessageList(props: MessageListProps) {
  const {
    messages,
    outgoing,
    counterpartName,
    isOperatorChannel = false,
    isIssue = false,
    notice = null,
    hasOlderMessages,
    isFetchingOlder,
    onLoadOlder,
    onRetry,
    onCancel,
    onCancelAttachment,
    onClickImage,
    onPlayVideo,
    issueView = null,
    leading = null,
    timeline = [],
    renderMessage,
    highlightMessageId = null,
  } = props

  // 메시지마다 그 앞에 끼울 카드 — 메시지 시각보다 이르거나 같은 것. 남은 것은 맨 끝
  const { timelineBefore, timelineRest } = splitTimeline(timeline, messages)
  const renderTimeline = (items: Array<TimelineItem>) =>
    items.map(item => (
      <div key={item.key} className="contents">
        {item.node}
      </div>
    ))

  const scrollRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const previousScrollHeight = useRef<number | null>(null)
  /**
   * 맨 아래에 붙어 있을지 — 처음에는 붙어 있다(스레드는 최근 메시지부터 연다). 사용자가 위로 올리면 떨어지고,
   * 다시 맨 아래 근처로 내리거나 내가 메시지를 보내면 다시 붙는다.
   *
   * 예전에는 첫 렌더(메시지를 아직 못 받은 빈 목록)에서 「맨 아래로 내렸다」고 기록해 버려서, 메시지가 도착했을 때
   * 맨 위(scrollTop 0)에서 거리를 재고 따라가지 않았다 — 스레드가 맨 위부터 열리던 원인이다.
   */
  const stickToBottom = useRef(true)
  const lastMessageId = messages.at(-1)?.messageId ?? null
  const outgoingCount = outgoing.length
  const previousOutgoingCount = useRef(outgoingCount)

  const scrollToBottomIfStuck = useCallback(() => {
    const element = scrollRef.current
    if (
      !element ||
      !stickToBottom.current ||
      previousScrollHeight.current !== null
    ) {
      return
    }
    element.scrollTop = element.scrollHeight
  }, [])

  /*
    새 메시지가 오면 맨 아래로 따라간다. 단 **이미 맨 아래를 보고 있을 때만** —
    과거 대화를 읽는 중에 폴링으로 새 메시지가 들어왔다고 화면을 끌어내리면
    읽던 자리를 잃는다. 내가 보낸 메시지가 생기면(보내기 · 재시도) 읽던 자리와 상관없이 맨 아래로 간다.
  */
  useLayoutEffect(() => {
    if (outgoingCount > previousOutgoingCount.current) {
      stickToBottom.current = true
    }
    previousOutgoingCount.current = outgoingCount
    scrollToBottomIfStuck()
  }, [lastMessageId, outgoingCount, scrollToBottomIfStuck])

  /*
    렌더 뒤에 높이가 바뀌는 경우 — 이미지 · 동영상 썸네일 로드, 위의 고정 카드(정산 조정)가 늦게 떠서 보이는 칸이
    줄어드는 경우 — 에도 맨 아래에 붙어 있게 한다.
  */
  useEffect(() => {
    const element = scrollRef.current
    const content = contentRef.current
    if (!element || !content || typeof ResizeObserver === "undefined") {
      return
    }
    const observer = new ResizeObserver(() => scrollToBottomIfStuck())
    observer.observe(element)
    observer.observe(content)
    return () => observer.disconnect()
  }, [scrollToBottomIfStuck])

  // 이전 메시지를 붙인 직후 읽던 위치를 그대로 유지
  useEffect(() => {
    const element = scrollRef.current
    if (!element || previousScrollHeight.current === null || isFetchingOlder) {
      return
    }
    element.scrollTop = element.scrollHeight - previousScrollHeight.current
    previousScrollHeight.current = null
  }, [isFetchingOlder, messages.length])

  // 넘어온 메시지로 한 번만 스크롤 — 그 뒤로는 맨 아래에 붙지 않는다
  const highlightRef = useRef<HTMLDivElement>(null)
  const highlightedId = useRef<number | null>(null)
  useEffect(() => {
    if (
      highlightMessageId === null ||
      highlightedId.current === highlightMessageId ||
      !highlightRef.current
    ) {
      return
    }
    highlightedId.current = highlightMessageId
    stickToBottom.current = false
    highlightRef.current.scrollIntoView({ block: "center" })
  }, [highlightMessageId, messages.length])

  const handleScroll = useCallback(() => {
    const element = scrollRef.current
    if (!element) {
      return
    }
    // 이전 메시지를 붙이는 중의 스크롤(위치 보정)은 사용자가 움직인 것이 아니다
    if (previousScrollHeight.current === null) {
      const distanceFromBottom =
        element.scrollHeight - element.scrollTop - element.clientHeight
      stickToBottom.current = distanceFromBottom < STICK_TO_BOTTOM_THRESHOLD
    }
    if (!hasOlderMessages || isFetchingOlder) {
      return
    }
    if (element.scrollTop < 80) {
      previousScrollHeight.current = element.scrollHeight
      onLoadOlder()
    }
  }, [hasOlderMessages, isFetchingOlder, onLoadOlder])

  return (
    <div
      ref={scrollRef}
      onScroll={handleScroll}
      className="flex flex-1 flex-col overflow-y-auto"
    >
      <div ref={contentRef} className="flex flex-col items-start gap-4 p-5">
        {notice && (
          <div className="self-center text-center text-[11px] text-sz-n-500">
            {notice}
          </div>
        )}

        {isFetchingOlder && (
          <div className="self-center text-[11px] text-sz-n-400">
            이전 메시지를 불러오는 중…
          </div>
        )}

        {leading}

        {messages.map((message, index) => {
          const dayMark = formatDayMark(message.createdAt)
          const previous = index > 0 ? messages[index - 1] : null
          const showDayMark =
            !previous || dayMark !== formatDayMark(previous.createdAt)
          // 자동 안내(04b) — 시스템 카드 THREAD_EVENT의 `card.event`
          const event = message.card?.event ?? null
          // 같은 시각 자동 안내 여러 개는 붙여 쌓는다(시안 04b W4 「간격」 — gap 16 → 4)
          const stacked =
            !showDayMark &&
            !!event &&
            !!previous?.card?.event &&
            formatMessageTime(previous.createdAt) ===
              formatMessageTime(message.createdAt)

          const grouped =
            timelineBefore[index].length === 0 &&
            continuesPrevious(message, previous)
          const next = messages[index + 1]
          const hideTime =
            isProposalCard(next) && continuesPrevious(next, message)

          const custom = renderMessage?.(message, grouped) ?? null
          const isHighlighted = message.messageId === highlightMessageId
          const body = custom ?? (
            <DefaultMessage
              message={message}
              stacked={stacked}
              grouped={grouped}
              hideTime={hideTime}
              counterpartName={counterpartName}
              isOperatorChannel={isOperatorChannel}
              isIssue={isIssue}
              issueView={issueView}
              onClickImage={onClickImage}
              onPlayVideo={onPlayVideo}
            />
          )

          return (
            <div key={message.messageId} className="contents">
              {renderTimeline(timelineBefore[index])}
              {showDayMark && (
                <div className="self-center text-center text-[11px] text-sz-n-400">
                  {requestDayMark(message, previous) ?? dayMark}
                </div>
              )}
              {isHighlighted ? (
                <div
                  ref={highlightRef}
                  className="-mx-2 flex w-[calc(100%+16px)] flex-col items-start rounded-[8px] bg-sz-accent-50 p-2"
                >
                  {body}
                </div>
              ) : (
                body
              )}
            </div>
          )
        })}

        {renderTimeline(timelineRest)}

        {outgoing.map(message => (
          <MessageBubble
            key={message.clientMessageId}
            isMine
            {...bubbleText(message.content, isOperatorChannel)}
            timestamp={message.status === "failed" ? "" : "전송 중…"}
            isFailed={message.status === "failed"}
            failureReason={message.error}
            onRetry={() => onRetry(message.clientMessageId)}
            onCancel={() => onCancel(message.clientMessageId)}
          >
            {message.attachments.map(attachment => (
              <UploadingChip
                key={attachment.localId}
                attachment={attachment}
                isMine
                onCancel={
                  message.status === "sending" && !attachment.summary
                    ? () =>
                        onCancelAttachment(
                          message.clientMessageId,
                          attachment.localId
                        )
                    : undefined
                }
              />
            ))}
          </MessageBubble>
        ))}
      </div>
    </div>
  )
}
