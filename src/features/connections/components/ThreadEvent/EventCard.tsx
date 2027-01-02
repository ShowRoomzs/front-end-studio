import { SysLine } from "@/features/connections/components/IssueThread/SystemCard"
import type {
  ThreadEvent,
  ThreadEventCode,
  ThreadEventLinkType,
} from "@/features/connections/services/threadService"
import {
  formatMessageTime,
  formatMonthDay,
} from "@/features/connections/utils/format"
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

/** 할 일 동사로 바꾸는 링크 문구(시안 04b W4 표 [보기] 칸 · W2 「현금영수증 올리기」 · W3 「이유 보기」) */
const EVENT_LINK_LABEL: Partial<Record<ThreadEventCode, string>> = {
  CONTRACT_ARRIVED: "계약서 보기",
  POST_REJECTED: "다시 올리기",
  CASH_RECEIPT_REQUESTED: "현금영수증 올리기",
  CASH_RECEIPT_REJECTED: "현금영수증 올리기",
  TAX_TYPE_CHANGE_APPROVED: "기본정보 보기",
  TAX_TYPE_CHANGE_REJECTED: "사유 보기",
  BUSINESS_TYPE_CHANGE_APPROVED: "기본정보 보기",
  BUSINESS_TYPE_CHANGE_REJECTED: "사유 보기",
  ACCOUNT_CHANGE_APPROVED: "기본정보 보기",
  ACCOUNT_CHANGE_REJECTED: "사유 보기",
  WITHDRAWAL_REJECTED: "사유 보기",
}

/** [보기]가 없는 안내 — 현금영수증 제출(시안 04b W2 · 확인은 브랜드 몫이라 내가 열어 볼 것이 없다) */
const NO_LINK_EVENTS: ReadonlyArray<string> = ["CASH_RECEIPT_SUBMITTED"]

/** 문장 안의 날짜까지 굵은 안내 — 오픈 일시 · 정산 확인 기한(시안 04b W1). 나머지는 대상 이름만 굵다(W2 · W4) */
const BOLD_DATE_EVENTS: ReadonlyArray<string> = [
  "GROUP_BUY_SCHEDULED",
  "SETTLEMENT_CREATED",
]

/** 운영팀 채널 안내 중 [보기]가 붙는 것(승인 · 반려) — 서버는 `linkType = null`이고 [보기]는 12 기본정보다. 접수 안내는 링크 없음 */
const isAccountEvent = (eventCode: string) =>
  /^(TAX_TYPE|BUSINESS_TYPE|ACCOUNT)_CHANGE_(APPROVED|REJECTED)$/.test(
    eventCode
  )

/** 콘텐츠 초안 회신(E16) — 카드가 아니라 그날 대화의 회색 한 줄(04 S18 제안서 답과 같은 모양 · 초안 카드가 [계약에서 보기]를 맡는다) */
const isDraftReply = (event: ThreadEvent) =>
  event.eventNumber === "E16" || event.eventCode.startsWith("DRAFT_")

/** [보기]가 여는 곳 — 이슈가 열린 안내는 05 · 계약 06 · 공구 07 · 정산 10 · 운영팀 채널 안내는 12 기본정보 */
function linkPath(event: ThreadEvent): string | null {
  const { linkType, linkId, issueThreadId } = event
  if (issueThreadId != null) return HOME_PATHS.thread(issueThreadId)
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
      if (linkType !== null) return null
      // 탈퇴 반려 사유는 계정 탭의 탈퇴 칸에 있다
      if (event.eventCode === "WITHDRAWAL_REJECTED") {
        return HOME_PATHS.basicInfo("account")
      }
      return isAccountEvent(event.eventCode)
        ? HOME_PATHS.basicInfo("settlement")
        : null
  }
}

function linkLabel(event: ThreadEvent): string | null {
  if (event.issueThreadId != null) return "이슈 열기"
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
 * 문장 앞의 대상 이름(시안 `<b>신제품 세럼 공구</b> 계약서가 도착했어요`) — 서버가 준 `targetName`으로 나눈다.
 * 그 값이 없는 옛 응답은 문장에서 찾는다 — 서버 문장은 대상 이름으로 시작한다(계약 · 공구 · 정산
 * 안내의 `%s` = 공구 이름 · 「…공구」로 끝나게 맞춰 내린다 · `ThreadEventPublisher.groupBuyName`). 이름 뒤 조사(가 · 이)는 굵게 하지 않는다.
 * 링크 대상이 없는 안내(운영팀 채널 · 정산 조정 요청)는 문장 그대로다.
 */
function splitTarget(event: ThreadEvent): { target: string; rest: string } {
  const { targetName, text } = event
  if (targetName && text.startsWith(targetName)) {
    return { target: targetName, rest: text.slice(targetName.length) }
  }
  if (event.linkType === null) return { target: "", rest: event.text }
  const match = event.text.match(/^(.+공구)((?:가|이)?\s[\s\S]*)$/)
  return match
    ? { target: match[1], rest: match[2] }
    : { target: "", rest: event.text }
}

/** 문장 안의 날짜 · 기한(「08.24(월) 10:00」 · 「09.03까지」)만 굵게(시안 04b W1) */
function boldDates(text: string) {
  return text
    .split(
      /(\d{2}\.\d{2}(?:\s?\([일월화수목금토]\))?(?:\s\d{2}:\d{2})?(?:까지)?)/
    )
    .map((part, index) =>
      index % 2 === 1 ? (
        <b key={index} className="font-medium text-sz-n-900">
          {part}
        </b>
      ) : (
        part
      )
    )
}

/**
 * 자동 안내 카드(시안 04b W4 `.ev`) — 스레드 가운데 · 최대 460 · 회색 바탕. 답장 · 삭제 불가.
 * 내 할 일이 남은 안내(서버 `actionable` · 보는 쪽 기준)는 연한 인디고 바탕 + 테두리(`.ev.todo`).
 *
 * 담는 것은 「대상 이름 + 일 + 시각 + [보기]」뿐 — 아이콘 · 이모지 · 색 막대 · 상태 배지 · 금액 · 계좌 · 세금은 쓰지 않는다.
 * 대상 이름(500 굵기 · 20자 말줄임)은 서버 문장 앞부분이다. 문장은 2줄까지.
 */
export default function EventCard(props: {
  event: ThreadEvent
  createdAt: string
  className?: string
}) {
  const { event, createdAt, className } = props

  if (isDraftReply(event)) {
    return (
      <SysLine>
        {formatMonthDay(createdAt)} {event.text}
      </SysLine>
    )
  }

  const path = NO_LINK_EVENTS.includes(event.eventCode) ? null : linkPath(event)
  const label = linkLabel(event)
  const { target, rest } = splitTarget(event)

  return (
    <div
      className={cn(
        "line-clamp-2 max-w-[460px] self-center rounded-[6px] border px-3 py-[7px] text-center text-[12px] leading-[1.55] text-sz-n-700",
        event.actionable
          ? "border-sz-accent-100 bg-sz-accent-50"
          : "border-transparent bg-sz-n-100",
        className
      )}
      data-event-number={event.eventNumber ?? undefined}
    >
      {target && (
        <b className="font-medium text-sz-n-900" title={target}>
          {ellipsis(target)}
        </b>
      )}
      {BOLD_DATE_EVENTS.includes(event.eventCode) ? boldDates(rest) : rest}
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
