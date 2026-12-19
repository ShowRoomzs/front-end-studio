import type {
  MessageItem,
  ThreadEvent,
  ThreadKind,
} from "@/features/connections/services/threadService"

/*
  04b 자동 안내 — 개발 서버(`pnpm dev`) 전용 목업. 서버에 시스템 메시지 이벤트(event_code · actionable)가 아직 없어
  (2026-12-19 back-end 49247d3e) 실제 메시지 사이에 시안 W1 · W2 · W3의 안내를 시간순으로 끼워 넣는다.
  배포본에서는 아무것도 넣지 않는다(빈 배열 · 번들에서 빠진다).
  링크 id는 없는 값이라 목록 화면으로 간다.
*/

const DEV = import.meta.env.DEV

interface MockEvent {
  /** 지금부터 몇 시간 전 */
  hoursAgo: number
  event: ThreadEvent
}

function ev(
  hoursAgo: number,
  event: Partial<ThreadEvent> & Pick<ThreadEvent, "eventCode" | "text">
): MockEvent {
  return {
    hoursAgo,
    event: {
      actionable: false,
      targetName: null,
      linkType: null,
      linkId: null,
      linkLabel: null,
      ...event,
    },
  }
}

/** 브랜드 1:1 스레드 — W1 계약 · 공구 흐름 + W2 정산 · 현금영수증 흐름 */
function brandEvents(brandName: string): Array<MockEvent> {
  const gb = "신제품 세럼 공구"
  return [
    ev(24 * 30, {
      eventCode: "E1",
      targetName: brandName,
      text: `${brandName}와 연결되었어요`,
    }),
    ev(24 * 28, {
      eventCode: "E2",
      actionable: true,
      targetName: gb,
      text: `${gb} 계약서가 도착했어요`,
      linkType: "CONTRACT",
      linkLabel: "계약서 보기",
    }),
    ev(24 * 27, {
      eventCode: "E3",
      targetName: gb,
      text: `${gb} 계약이 체결되었어요`,
      linkType: "CONTRACT",
    }),
    ev(24 * 20, {
      eventCode: "E6",
      targetName: gb,
      text: `${gb}가 08.24(월) 10:00에 열려요`,
      linkType: "GROUP_BUY",
    }),
    ev(24 * 6, {
      eventCode: "E10",
      targetName: gb,
      text: `${gb} 정산이 만들어졌어요 · 09.03까지 확인할 수 있어요`,
      linkType: "SETTLEMENT",
    }),
    ev(24 * 3, {
      eventCode: "E12",
      targetName: gb,
      text: `${gb} 정산이 확정되었어요`,
      linkType: "SETTLEMENT",
    }),
    // 같은 시각 안내 여러 개는 붙여 쌓는다(W4 「간격」)
    ev(24 * 3, {
      eventCode: "E12",
      actionable: true,
      targetName: gb,
      text: `${gb} 현금영수증을 올려 주세요 · 확인되면 지급돼요`,
      linkType: "SETTLEMENT",
      linkLabel: "현금영수증 올리기",
    }),
    ev(24 * 2, {
      eventCode: "E13",
      targetName: gb,
      text: `${gb} 현금영수증이 제출되었어요 · 브랜드가 2영업일 안에 확인해요`,
    }),
    ev(5, {
      eventCode: "E14",
      targetName: gb,
      text: `${gb} 리워드 지급이 완료되었어요`,
      linkType: "SETTLEMENT",
    }),
  ]
}

/** 운영팀 채널 — W3 내 정보 안내(경고색 없음 · [보기]는 12 기본정보) */
function operatorEvents(): Array<MockEvent> {
  return [
    ev(24 * 12, {
      eventCode: "ACCOUNT_CHANGE_REJECTED",
      text: "계좌 변경 요청이 반려되었어요",
      linkType: "ACCOUNT",
      linkLabel: "이유 보기",
    }),
    ev(24 * 10, {
      eventCode: "BUSINESS_TYPE_APPROVED",
      text: "개인사업자 변경이 승인되었어요",
      linkType: "ACCOUNT",
    }),
    ev(24 * 4, {
      eventCode: "TAX_TYPE_REQUESTED",
      text: "과세유형 변경 요청을 받았어요 · 영업일 3일 안에 확인해요",
    }),
    ev(6, {
      eventCode: "TAX_TYPE_APPROVED",
      text: "과세유형 변경이 승인되었어요 · 07.05 이후 확정되는 정산부터 현금영수증",
      linkType: "ACCOUNT",
    }),
  ]
}

/**
 * 실제 메시지(오래된 것부터)에 목업 안내를 시간순으로 섞는다 — DEV에서만.
 * 정산 조정 이슈 스레드에는 넣지 않는다(이슈 스레드는 자기 시스템 한 줄이 있다).
 */
export function withDevThreadEvents(
  messages: Array<MessageItem>,
  thread: {
    operatorChannel: boolean
    kind: ThreadKind
    counterpartName: string
  }
): Array<MessageItem> {
  if (!DEV || thread.kind !== "CONNECTION") {
    return messages
  }
  const now = Date.now()
  const mocks = (
    thread.operatorChannel
      ? operatorEvents()
      : brandEvents(thread.counterpartName)
  ).map<MessageItem>((mock, index) => ({
    messageId: -1000 - index,
    senderType: "ADMIN",
    mine: false,
    content: null,
    attachments: [],
    createdAt: new Date(now - mock.hoursAgo * 3_600_000).toISOString(),
    messageType: "SYSTEM",
    card: null,
    event: mock.event,
  }))
  // 안정 정렬 — 같은 시각이면 들어온 순서(실제 메시지 → 목업 순서) 그대로
  return [...messages, ...mocks].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  )
}
