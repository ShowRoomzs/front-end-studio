import type {
  ThreadEvent,
  ThreadEventLinkType,
} from "@/features/connections/services/threadService"
import { formatMessageTime } from "@/features/connections/utils/format"
import { HOME_PATHS } from "@/features/home/constants/params"
import { cn } from "@/lib/utils"
import { Link } from "react-router-dom"

/** 계약명 · 공구명은 20자에서 말줄임(시안 04b W4 「긴 이름」) */
const NAME_MAX = 20

const DEFAULT_LINK_LABEL: Record<ThreadEventLinkType, string> = {
  CONTRACT: "계약 보기",
  GROUP_BUY: "공구 보기",
  POST: "게시물 보기",
  SETTLEMENT: "정산 보기",
  ISSUE_THREAD: "이슈 스레드 열기",
  ACCOUNT: "기본정보 보기",
  SUSPENSION: "이용 정지 보기",
}

/** [보기]가 여는 곳 — 계약 06 · 공구 07 · 게시물 08 · 정산 10 · 이슈 05 · 기본정보 12 · 이용 정지(홈 배너) */
function linkPath(event: ThreadEvent): string | null {
  const { linkType, linkId } = event
  switch (linkType) {
    case "CONTRACT":
      return linkId !== null ? HOME_PATHS.contract(linkId) : "/contracts"
    case "GROUP_BUY":
      return linkId !== null ? HOME_PATHS.groupBuy(linkId) : "/group-buy"
    case "POST":
      return linkId !== null ? HOME_PATHS.post(linkId) : HOME_PATHS.POST_LIST
    case "SETTLEMENT":
      return linkId !== null
        ? HOME_PATHS.settlement(linkId)
        : HOME_PATHS.SETTLEMENT_LIST
    case "ISSUE_THREAD":
      return linkId !== null ? HOME_PATHS.thread(linkId) : null
    case "ACCOUNT":
      return HOME_PATHS.basicInfo("settlement")
    case "SUSPENSION":
      return "/"
    default:
      return null
  }
}

function ellipsis(name: string) {
  return name.length > NAME_MAX ? `${name.slice(0, NAME_MAX)}…` : name
}

/**
 * 자동 안내 카드(시안 04b W4 `.ev`) — 스레드 가운데 · 최대 460 · 회색 바탕. 답장 · 삭제 불가.
 * 할 일 있는 안내(`actionable`)는 연한 인디고 바탕 + 테두리(`.ev.todo`).
 *
 * 담는 것은 「일 이름 + 대상 + 시각 + [보기]」뿐 — 아이콘 · 이모지 · 색 막대 · 상태 배지 · 금액 · 계좌 · 세금은 쓰지 않는다.
 * 대상 이름(계약명 · 공구명 · 브랜드명)만 500 굵기 · 20자 말줄임 · 문장은 2줄까지.
 */
export default function EventCard(props: {
  event: ThreadEvent
  createdAt: string
  className?: string
}) {
  const { event, createdAt, className } = props
  const path = linkPath(event)
  const label =
    event.linkLabel ??
    (event.linkType ? DEFAULT_LINK_LABEL[event.linkType] : null)

  // 문장 앞부분이 대상 이름이면 그 부분만 굵게 · 말줄임
  const name = event.targetName
  const hasName = !!name && event.text.startsWith(name)
  const rest = hasName ? event.text.slice(name.length) : event.text

  return (
    <div
      className={cn(
        "line-clamp-2 max-w-[460px] self-center rounded-[6px] border px-3 py-[7px] text-center text-[12px] leading-[1.55] text-sz-n-700",
        event.actionable
          ? "border-sz-accent-100 bg-sz-accent-50"
          : "border-transparent bg-sz-n-100",
        className
      )}
    >
      {hasName && (
        <b className="font-medium text-sz-n-900" title={name}>
          {ellipsis(name)}
        </b>
      )}
      {rest}
      <span className="ml-1.5 whitespace-nowrap text-[11px] text-sz-n-600">
        {formatMessageTime(createdAt)}
      </span>
      {path && label && (
        <Link
          to={path}
          className="ml-2 whitespace-nowrap font-medium text-sz-accent-600 hover:underline"
        >
          {label}
        </Link>
      )}
    </div>
  )
}
