import {
  TabCount,
  UnreadBadge,
} from "@/common/components/CountBadge/CountBadge"
import { Input } from "@/components/ui/input"
import BrandAvatar from "@/features/connections/components/BrandAvatar/BrandAvatar"
import { issueListPreview } from "@/features/connections/components/IssueThread/issueView"
import type { ConnectionRequestItem } from "@/features/connections/services/connectionService"
import type { ThreadListItem } from "@/features/connections/services/threadService"
import { formatListTime } from "@/features/connections/utils/format"
import { cn } from "@/lib/utils"
import type { ReactNode } from "react"

export type ConnectionTab = "connected" | "requests"

interface ThreadListPanelProps {
  activeTab: ConnectionTab
  onChangeTab: (tab: ConnectionTab) => void
  /** "요청함" 탭 배지 — 0이면 숨긴다(§14-3) */
  pendingRequestCount: number

  keyword: string
  onKeywordChange: (keyword: string) => void
  isLoading: boolean

  threads: Array<ThreadListItem>
  selectedThreadId: number | null
  onSelectThread: (threadId: number) => void

  /** 아직 처리하지 않은 요청 */
  pendingRequests: Array<ConnectionRequestItem>
  /** 이미 수락·거절한 요청 — 「처리함」 구역에 회색 이력으로만 보여준다 */
  resolvedRequests: Array<ConnectionRequestItem>
  /** 오른쪽에 열린 요청(시안 04 S12 · 요청함에 들어오면 가장 최근 대기 요청이 골라진다) */
  selectedRequestId: number | null
  onSelectRequest: (requestId: number) => void
}

/** 이름 앞 작은 태그 — 운영팀 「운영」(회색) · 정산 조정 이슈 「이슈」(노랑) · 시안 04 `.optg` */
function NameTag(props: { tone: "neutral" | "warning"; children: string }) {
  return (
    <span
      className={cn(
        "mr-1.5 inline-flex h-[18px] items-center rounded-[4px] px-1.5 align-[1px] text-[10px] font-semibold",
        props.tone === "warning"
          ? "bg-sz-warning-bg text-sz-warning-text"
          : "bg-sz-n-100 text-sz-n-600"
      )}
    >
      {props.children}
    </span>
  )
}

/** 구역 제목 — 「브랜드 N」 · 「대기 N」 · 「처리함」(시안 `.cs-sl`) */
function SectionLabel(props: { children: ReactNode }) {
  return (
    <div className="px-3.5 pt-2.5 pb-1 text-[11px] font-semibold text-sz-n-500">
      {props.children}
    </div>
  )
}

interface RowProps {
  /** 브랜드 프로필 이미지 32px — 운영팀 채널은 「운영」 태그라 없다 */
  avatar?: ReactNode
  name: ReactNode
  time: string
  preview: ReactNode
  previewClassName?: string
  unread?: number
  isActive?: boolean
  onClick?: () => void
}

/** 목록 한 줄(시안 `.cs-item`) — 브랜드 이미지 · 이름 · 시각 / 미리보기 · 안 읽음 */
function Row(props: RowProps) {
  const {
    avatar,
    name,
    time,
    preview,
    previewClassName,
    unread = 0,
    isActive = false,
    onClick,
  } = props
  const content = (
    <div className="min-w-0 flex-1">
      <div className="flex items-center justify-between gap-1.5">
        <span className="truncate text-[13px] font-semibold text-sz-n-900">
          {name}
        </span>
        <span className="shrink-0 text-[11px] text-sz-n-400">{time}</span>
      </div>
      <div className="mt-[3px] flex items-center justify-between gap-2">
        <span
          className={cn(
            "min-w-0 flex-1 truncate text-[12px] text-sz-n-500",
            previewClassName
          )}
        >
          {preview}
        </span>
        <UnreadBadge count={unread} />
      </div>
    </div>
  )

  if (!onClick) {
    return (
      <div className="flex items-center gap-2.5 px-3.5 py-2.5">
        {avatar}
        {content}
      </div>
    )
  }
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={isActive || undefined}
      className={cn(
        "flex w-full cursor-pointer items-center gap-2.5 px-3.5 py-2.5 text-left",
        isActive ? "bg-sz-accent-50" : "hover:bg-sz-n-50"
      )}
    >
      {avatar}
      {content}
    </button>
  )
}

/** 요청 줄 미리보기 — 대기 줄은 붙은 제안서 제목(없으면 「연결 요청이 왔어요」), 처리함은 결과 */
const REQUEST_STATUS_TEXT: Record<ConnectionRequestItem["status"], string> = {
  PENDING: "연결 요청이 왔어요",
  ACCEPTED: "수락함",
  REJECTED: "거절함",
  EXPIRED: "기한 지남",
  CANCELED: "취소됨",
}

const requestPreview = (request: ConnectionRequestItem) =>
  request.status === "PENDING" && request.proposalTitle
    ? request.proposalTitle
    : REQUEST_STATUS_TEXT[request.status]

/**
 * 좌측 목록 (시안 04 A1 `.cs-list`).
 *
 * 파트너센터와 달리 **연결 요청 발신 버튼이 없다** — 연결은 항상 브랜드가 발신하고 인플루언서는 수락/거절만 한다(§14-2).
 * 세그먼트 탭(연결됨 · 요청함 + 파란 숫자) · 운영팀 「운영」 맨 위 · 「브랜드 N」 구역 · 선택 행은 옅은 인디고 바탕만(왼쪽 막대 없음).
 * 브랜드 줄은 프로필 이미지 32px(12.15 추가 · 없으면 기본 그림). 시각은 알림 규칙(오늘 「N분 전 · N시간 전」 · 「어제」 · 「MM.DD」 · 1220 §2).
 */
export default function ThreadListPanel(props: ThreadListPanelProps) {
  const {
    activeTab,
    onChangeTab,
    pendingRequestCount,
    keyword,
    onKeywordChange,
    isLoading,
    threads,
    selectedThreadId,
    onSelectThread,
    pendingRequests,
    resolvedRequests,
    selectedRequestId,
    onSelectRequest,
  } = props

  const isConnected = activeTab === "connected"
  const operatorThreads = threads.filter(thread => thread.operatorChannel)
  const brandThreads = threads.filter(thread => !thread.operatorChannel)
  const brandCount = new Set(
    brandThreads
      .filter(thread => thread.kind === "CONNECTION")
      .map(thread => thread.counterpartName)
  ).size
  const hasRequests = pendingRequests.length + resolvedRequests.length > 0

  const renderThread = (thread: ThreadListItem) => {
    const isIssue = thread.kind === "SETTLEMENT_ADJUSTMENT"
    return (
      <Row
        key={thread.threadId}
        avatar={
          thread.operatorChannel ? undefined : (
            <BrandAvatar
              imageUrl={thread.counterpartImageUrl}
              name={thread.counterpartName}
            />
          )
        }
        name={
          <>
            {thread.operatorChannel && <NameTag tone="neutral">운영</NameTag>}
            {isIssue && <NameTag tone="warning">이슈</NameTag>}
            {thread.counterpartName}
          </>
        }
        time={formatListTime(thread.lastMessageAt)}
        preview={
          isIssue
            ? issueListPreview(thread.adjustment)
            : (thread.lastMessagePreview ?? "")
        }
        unread={thread.unreadCount}
        isActive={thread.threadId === selectedThreadId}
        onClick={() => onSelectThread(thread.threadId)}
      />
    )
  }

  const renderRequest = (request: ConnectionRequestItem) => (
    <Row
      key={request.requestId}
      avatar={
        <BrandAvatar
          imageUrl={request.brand.logoUrl}
          name={request.brand.name}
        />
      }
      name={request.brand.name}
      time={formatListTime(request.requestedAt)}
      preview={requestPreview(request)}
      previewClassName={
        request.status === "ACCEPTED" ? "text-sz-success-text" : undefined
      }
      isActive={request.requestId === selectedRequestId}
      onClick={() => onSelectRequest(request.requestId)}
    />
  )

  return (
    <div className="flex w-[320px] shrink-0 flex-col border-r border-sz-n-200 bg-white">
      <div className="shrink-0 border-b border-sz-n-100 p-3.5">
        <Input
          value={keyword}
          onChange={event => onKeywordChange(event.target.value)}
          placeholder="브랜드명 검색"
        />

        {/* 세그먼트 탭(시안 04 A1 ② `.cs-tabs`) — 요청함 옆은 파란 숫자만(③) */}
        <div
          role="tablist"
          className="mt-2.5 flex rounded-[6px] bg-sz-n-100 p-[3px]"
        >
          {(
            [
              { value: "connected", label: "연결됨", count: 0 },
              {
                value: "requests",
                label: "요청함",
                count: pendingRequestCount,
              },
            ] as const
          ).map(tab => {
            const isOn = tab.value === activeTab

            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={isOn}
                onClick={() => onChangeTab(tab.value)}
                className={cn(
                  "flex-1 cursor-pointer rounded-[4px] px-1 py-[5px] text-center text-[12px] font-medium",
                  isOn
                    ? "bg-white text-sz-n-900 shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                    : "text-sz-n-600 hover:text-sz-n-900"
                )}
              >
                <span className="relative">
                  {tab.label}
                  <TabCount count={tab.count} />
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {isLoading && (
          <div className="px-4 py-8 text-center text-[12px] text-sz-n-500">
            불러오는 중…
          </div>
        )}

        {!isLoading && isConnected && (
          <>
            {operatorThreads.map(renderThread)}
            {brandThreads.length > 0 ? (
              <>
                <SectionLabel>브랜드 {brandCount}</SectionLabel>
                {brandThreads.map(renderThread)}
              </>
            ) : (
              <div className="mt-1.5 border-t border-sz-n-100 p-3.5 text-center text-[12px] leading-[1.7] text-sz-n-400">
                {keyword.trim() ? (
                  "검색한 브랜드가 없어요"
                ) : (
                  <>
                    연결된 브랜드가 없어요
                    <br />
                    브랜드가 요청하면 요청함에 표시돼요
                  </>
                )}
              </div>
            )}
          </>
        )}

        {/* 요청함 — 대기 · 처리함 구역. 처리한 요청을 고르면 오른쪽에 같은 상세를 읽기만(S12) */}
        {!isLoading && !isConnected && hasRequests && (
          <>
            {pendingRequests.length > 0 && (
              <>
                <SectionLabel>대기 {pendingRequests.length}</SectionLabel>
                {pendingRequests.map(renderRequest)}
              </>
            )}
            {resolvedRequests.length > 0 && (
              <>
                <SectionLabel>처리함</SectionLabel>
                {resolvedRequests.map(renderRequest)}
              </>
            )}
          </>
        )}

        {!isLoading && !isConnected && !hasRequests && (
          <div className="px-5 py-10 text-center text-[12px] text-sz-n-400">
            받은 요청이 없어요
          </div>
        )}
      </div>
    </div>
  )
}
