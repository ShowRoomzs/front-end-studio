import UploadingChip from "@/features/connections/components/Attachment/UploadingChip"
import { SysBar } from "@/features/connections/components/IssueThread/cardParts"
import SystemCard, {
  type AdjustmentResponse,
} from "@/features/connections/components/IssueThread/SystemCard"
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
import { useCallback, useEffect, useLayoutEffect, useRef } from "react"

interface MessageListProps {
  messages: Array<MessageItem>
  outgoing: Array<OutgoingMessage>
  counterpartName: string
  /** 대화 맨 위 회색 한 줄(시안 04 A1 ⑤ `.th-sys`) — 운영팀 채널은 없다 */
  notice?: string | null
  hasOlderMessages: boolean
  isFetchingOlder: boolean
  onLoadOlder: () => void
  onRetry: (clientMessageId: string) => void
  onCancel: (clientMessageId: string) => void
  /** `senderLabel`은 라이트박스 상단의 "보낸 사람 · 시각" 표기다 */
  onClickImage: (
    images: Array<AttachmentSummary>,
    index: number,
    senderLabel: string
  ) => void
  onPlayVideo: (attachment: AttachmentSummary) => void
  /** 이슈 스레드의 고정 카드 — 정산 조정 카드의 버튼 · 이름을 여기서 읽는다(1:1 스레드면 null) */
  issueView?: AdjustmentView | null
  /** 응답 요청이 나가는 중 — 카드 버튼을 잠근다 */
  isResponding?: boolean
  onRespond?: (response: AdjustmentResponse, proposalId: number) => void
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
    notice = null,
    hasOlderMessages,
    isFetchingOlder,
    onLoadOlder,
    onRetry,
    onCancel,
    onClickImage,
    onPlayVideo,
    issueView = null,
    isResponding = false,
    onRespond,
  } = props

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

        {messages.map((message, index) => {
          const dayMark = formatDayMark(message.createdAt)
          const showDayMark =
            index === 0 ||
            dayMark !== formatDayMark(messages[index - 1].createdAt)

          return (
            <div key={message.messageId} className="contents">
              {showDayMark && (
                <div className="self-center text-center text-[11px] text-sz-n-400">
                  {dayMark}
                </div>
              )}
              {message.messageType === "SYSTEM" ? (
                <SystemCard
                  message={message}
                  view={issueView}
                  pendingResponse={isResponding}
                  onRespond={(response, proposalId) =>
                    onRespond?.(response, proposalId)
                  }
                />
              ) : (
                <MessageBubble
                  isMine={message.mine}
                  senderName={counterpartName}
                  content={message.content}
                  attachments={message.attachments}
                  timestamp={formatMessageTime(message.createdAt)}
                  onClickImage={(images, imageIndex) =>
                    onClickImage(
                      images,
                      imageIndex,
                      `${message.mine ? "나" : counterpartName} · ${formatMessageTime(
                        message.createdAt
                      )}`
                    )
                  }
                  onPlayVideo={onPlayVideo}
                />
              )}
            </div>
          )
        })}

        {/*
        시안 T3 — 합의로 닫힌 이슈는 끝에 종결 안내를 남긴다(같은 사안 재요청 불가).
        철회도 C4가 「같은 사안으로 다시 조정을 요청할 수 없습니다」라 같은 안내를 둔다(기한 만료 T4에는 없다)
      */}
        {(issueView?.status === "AGREED" ||
          issueView?.status === "WITHDRAWN") && (
          <SysBar>
            <b>종결된 이슈입니다.</b> 같은 사안으로 다시 요청할 수 없습니다 ·
            일반 대화는 1:1 스레드에서 계속할 수 있습니다
          </SysBar>
        )}

        {outgoing.map(message => (
          <MessageBubble
            key={message.clientMessageId}
            isMine
            content={message.content}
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
              />
            ))}
          </MessageBubble>
        ))}
      </div>
    </div>
  )
}
