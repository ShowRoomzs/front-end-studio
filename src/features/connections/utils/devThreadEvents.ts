import { mockScenario } from "@/common/utils/devMock"
import { parseServerDateTime } from "@/common/utils/formatDate"
import type {
  MessageItem,
  MessageListResponse,
} from "@/features/connections/services/threadService"

/*
  04b 자동 안내 — 지급 뒤 현금영수증 요청 카드(시안 04b rev.4 W2 · 요청서 S-2 · S-4 ①).
  「{공구명} 현금영수증을 09.07까지 올려 주세요」 · [현금영수증 올리기] · 할 일 카드(연한 인디고).

  서버(back-end main 835c5a2e `ThreadEventCode`)에는 이 카드가 아직 없다 — 지급 완료(PAYOUT_COMPLETED)만 남고,
  자동 안내에는 지급일 · 증빙 유형이 없어 화면이 기한을 셀 수 없다. 서버가 날짜를 넣은 문장을 주면 그대로 그린다.
  그 전에는 **개발 서버에서 `?mock=w2`일 때만** 첫 페이지의 지급 완료 안내 바로 뒤에 목업 카드를 끼운다
  (지급 완료 안내가 없으면 맨 아래에 지금 시각으로 하나). 배포본은 `mockScenario()`가 늘 null이라 응답 그대로다.
*/

/** 현금영수증 제출 기한 — 입금된 날부터 5일(달력 · settlement/utils/cashReceiptDue.ts와 같은 규칙) */
const SUBMIT_DAYS = 5

function requestCard(
  base: Pick<MessageItem, "createdAt">,
  linkId: number | null,
  linkNumber: string | null,
  seq: number
): MessageItem {
  const due = parseServerDateTime(base.createdAt)
    .add(SUBMIT_DAYS, "day")
    .format("MM.DD")
  return {
    messageId: -900000 - seq,
    // 자동 안내는 말풍선이 아니라 senderType을 그리지 않는다
    senderType: "ADMIN",
    mine: false,
    content: null,
    attachments: [],
    createdAt: base.createdAt,
    messageType: "SYSTEM",
    card: {
      cardType: "THREAD_EVENT",
      title: "",
      tone: "NEUTRAL",
      contractId: null,
      contractNumber: null,
      groupBuyTitle: null,
      detail: null,
      action: null,
      event: {
        eventCode: "CASH_RECEIPT_REQUIRED",
        eventNumber: null,
        actionable: true,
        text: `현금영수증을 ${due}까지 올려 주세요`,
        linkType: "SETTLEMENT",
        linkId,
        linkNumber,
      },
    },
  }
}

export function withDevThreadEvents(
  data: MessageListResponse,
  isFirstPage: boolean
): MessageListResponse {
  if (!import.meta.env.DEV || !isFirstPage || mockScenario() !== "w2") {
    return data
  }
  // 응답은 최신순 — 지급 완료 안내 「앞」(= 더 최신 자리)에 넣는다
  const content: Array<MessageItem> = []
  let seq = 0
  for (const message of data.content) {
    const event = message.card?.event
    if (event?.eventCode === "PAYOUT_COMPLETED") {
      seq += 1
      content.push(requestCard(message, event.linkId, event.linkNumber, seq))
    }
    content.push(message)
  }
  if (seq === 0) {
    content.unshift(
      requestCard({ createdAt: new Date().toISOString() }, null, null, 0)
    )
  }
  return { ...data, content }
}
