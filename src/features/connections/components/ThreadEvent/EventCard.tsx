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

/**
 * 기획 표 번호(시안 04b W4 · 05b E1 ~ E16) — 서버 `eventNumber`는 표가 서버 저장소에 없어 늘 null이라 코드로 채운다
 * (back-end `ThreadEventCode` · 1220 개발전달 61 표). 운영팀 채널 안내(과세유형 · 사업자 여부)는 표에 없다.
 */
const EVENT_NUMBER: Partial<Record<ThreadEventCode, string>> = {
  CONTRACT_SIGNED: "E3",
  GROUP_BUY_STARTED: "E7",
  SETTLEMENT_CONFIRMED: "E12",
  CASH_RECEIPT_SUBMITTED: "E13",
  CASH_RECEIPT_CONFIRMED: "E13",
  CASH_RECEIPT_REJECTED: "E13",
  PAYOUT_COMPLETED: "E14",
  // E14 다음 카드(지급 뒤 현금영수증 요청) — 표에서 E14 줄에 붙어 있다
  CASH_RECEIPT_REQUIRED: "E14",
}

const eventNumberOf = (event: ThreadEvent): string | null =>
  event.eventNumber ?? EVENT_NUMBER[event.eventCode as ThreadEventCode] ?? null

/**
 * 보는 사람 기준 할 일(05b 「할 일 있는 것만」) — 서버 `actionable`은 보는 쪽을 가리지 않는다(`ThreadEventCode`에
 * 고정값). 현금영수증 제출(E13)은 브랜드가 확인할 차례라 제출한 나(인플루언서)에게는 할 일이 아니다 —
 * 카드 색만 일반으로 덮는다(안 읽음 수는 서버가 센다).
 */
const NOT_MY_TODO: ReadonlySet<string> = new Set<ThreadEventCode>([
  "CASH_RECEIPT_SUBMITTED",
])

const isMyTodo = (event: ThreadEvent) =>
  event.actionable && !NOT_MY_TODO.has(event.eventCode)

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
 * 내 할 일이 남은 안내(`actionable` · 보는 사람 기준으로 덮음)는 연한 인디고 바탕 + 테두리(`.ev.todo`).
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
        isMyTodo(event)
          ? "border-sz-accent-100 bg-sz-accent-50"
          : "border-transparent bg-sz-n-100",
        className
      )}
      data-event-number={eventNumberOf(event) ?? undefined}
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
