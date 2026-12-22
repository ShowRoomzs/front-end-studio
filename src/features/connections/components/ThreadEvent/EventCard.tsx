import type {
  ThreadEvent,
  ThreadEventCode,
  ThreadEventLinkType,
} from "@/features/connections/services/threadService"
import { formatMessageTime } from "@/features/connections/utils/format"
import { HOME_PATHS } from "@/features/home/constants/params"
import { cn } from "@/lib/utils"
import { Link } from "react-router-dom"

/** 대상 표기는 20자에서 말줄임(시안 04b W4 「긴 이름」) */
const NAME_MAX = 20

const DEFAULT_LINK_LABEL: Record<ThreadEventLinkType, string> = {
  CONTRACT: "계약 보기",
  GROUP_BUY: "공구 보기",
  SETTLEMENT: "정산 보기",
}

/** 할 일 동사로 바꾸는 링크 문구(시안 04b W2 「현금영수증 올리기」 · W3 「이유 보기」) */
const EVENT_LINK_LABEL: Partial<Record<ThreadEventCode, string>> = {
  CASH_RECEIPT_REQUIRED: "현금영수증 올리기",
  CASH_RECEIPT_REJECTED: "현금영수증 올리기",
  TAX_TYPE_CHANGE_APPROVED: "기본정보 보기",
  TAX_TYPE_CHANGE_REJECTED: "이유 보기",
  BUSINESS_TYPE_CHANGE_APPROVED: "기본정보 보기",
  BUSINESS_TYPE_CHANGE_REJECTED: "이유 보기",
}

/** 운영팀 채널 안내(과세유형 · 사업자 여부) — 서버는 `linkType = null`이고 [보기]는 12 기본정보다 */
const isAccountEvent = (eventCode: string) =>
  eventCode.startsWith("TAX_TYPE_CHANGE_") ||
  eventCode.startsWith("BUSINESS_TYPE_CHANGE_")

/** [보기]가 여는 곳 — 계약 06 · 공구 07 · 정산 10 · 운영팀 채널 안내는 12 기본정보 */
function linkPath(event: ThreadEvent): string | null {
  const { linkType, linkId } = event
  switch (linkType) {
    case "CONTRACT":
      return linkId !== null ? HOME_PATHS.contract(linkId) : "/contracts"
    case "GROUP_BUY":
      return linkId !== null ? HOME_PATHS.groupBuy(linkId) : "/group-buy"
    case "SETTLEMENT":
      return linkId !== null
        ? HOME_PATHS.settlement(linkId)
        : HOME_PATHS.SETTLEMENT_LIST
    default:
      return linkType === null && isAccountEvent(event.eventCode)
        ? HOME_PATHS.basicInfo("settlement")
        : null
  }
}

function linkLabel(event: ThreadEvent): string | null {
  const byCode = EVENT_LINK_LABEL[event.eventCode as ThreadEventCode]
  if (byCode) return byCode
  return event.linkType && event.linkType in DEFAULT_LINK_LABEL
    ? DEFAULT_LINK_LABEL[event.linkType as ThreadEventLinkType]
    : null
}

function ellipsis(name: string) {
  return name.length > NAME_MAX ? `${name.slice(0, NAME_MAX)}…` : name
}

/**
 * 자동 안내 카드(시안 04b W4 `.ev`) — 스레드 가운데 · 최대 460 · 회색 바탕. 답장 · 삭제 불가.
 * 할 일 있는 안내(`actionable`)는 연한 인디고 바탕 + 테두리(`.ev.todo`).
 *
 * 담는 것은 「일 이름 + 대상 + 시각 + [보기]」뿐 — 아이콘 · 이모지 · 색 막대 · 상태 배지 · 금액 · 계좌 · 세금은 쓰지 않는다.
 * 서버(`card.event`)는 대상 이름 대신 표기 번호(`linkNumber` — 계약번호 · 공구번호 · 정산번호)를 주므로 그것을
 * 대상 자리(500 굵기 · 20자 말줄임)에 그린다. 문장은 2줄까지.
 */
export default function EventCard(props: {
  event: ThreadEvent
  createdAt: string
  className?: string
}) {
  const { event, createdAt, className } = props
  const path = linkPath(event)
  const label = linkLabel(event)
  const target = event.linkNumber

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
      {target && (
        <>
          <b className="font-medium text-sz-n-900" title={target}>
            {ellipsis(target)}
          </b>{" "}
        </>
      )}
      {event.text}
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
