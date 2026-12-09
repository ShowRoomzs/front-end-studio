import { parseServerDateTime } from "@/common/utils/formatDate"

/**
 * 첨부 제한 — 개수·용량은 **서로 독립적인 두 축**이고 둘 다 통과해야 전송된다(§13-7).
 * 개수는 통과했는데 용량이 초과인 경우(대용량 영상 2개 등)도 전송 불가다.
 * 서버가 전송 시 다시 검증하므로 여기 값은 즉시 피드백용이다.
 */
export const ATTACHMENT_COUNT_MAX = 20
export const ATTACHMENT_TOTAL_SIZE_MAX = 500 * 1024 * 1024

/** 서버 AllowedAttachmentExtensions와 같은 목록 — 목록에 없으면 거부(default-deny) */
export const ALLOWED_IMAGE_EXTENSIONS = [
  "jpg",
  "jpeg",
  "png",
  "gif",
  "webp",
  "bmp",
  "svg",
  "heic",
  "heif",
]
export const ALLOWED_VIDEO_EXTENSIONS = [
  "mp4",
  "mov",
  "avi",
  "wmv",
  "mkv",
  "webm",
  "m4v",
]
/** 압축 파일도 문서로 취급한다 — file-chip UI가 같다(§13-8) */
export const ALLOWED_DOCUMENT_EXTENSIONS = [
  "pdf",
  "doc",
  "docx",
  "hwp",
  "hwpx",
  "xls",
  "xlsx",
  "ppt",
  "pptx",
  "txt",
  "csv",
  "rtf",
  "zip",
  "rar",
  "7z",
]

export const ALLOWED_EXTENSIONS = [
  ...ALLOWED_IMAGE_EXTENSIONS,
  ...ALLOWED_VIDEO_EXTENSIONS,
  ...ALLOWED_DOCUMENT_EXTENSIONS,
]

export const THREAD_PAGE_SIZE = 50
export const MESSAGE_PAGE_SIZE = 30
export const REQUEST_PAGE_SIZE = 50

/**
 * 폴링 간격(ms) — 이 화면은 게시판형이고 실시간이 아니다(§13-1).
 * SSE·WebSocket을 붙이지 않고 재조회로만 갱신한다.
 */
export const SUMMARY_POLL_INTERVAL = 30_000
export const THREAD_LIST_POLL_INTERVAL = 15_000
export const MESSAGE_POLL_INTERVAL = 8_000

export const OPERATOR_CHANNEL_STATUS_TEXT = "공지·문의 채널"
/** 시안 13 S8 — 계정 이용 정지 중 운영팀 채널 머리(소명은 정지 카드 아래 답글로) */
export const OPERATOR_CHANNEL_SUSPENDED_STATUS_TEXT =
  "운영팀 채널 · 계정 이용 정지 소명 진행 중"
/** 연결일을 모를 때(배포본 — 서버에 연결일 필드가 없다)의 머리 둘째 줄 */
export const CONNECTED_THREAD_STATUS_TEXT = "연결됨"
/** 시안 04 S1 「07.30 연결」 */
export const CONNECTED_THREAD_DATE_TEXT = (connectedAt: string) =>
  `${parseServerDateTime(connectedAt).format("MM.DD")} 연결`

/** 대화 맨 위 회색 한 줄(시안 04 A1 ⑤ — 회색 고지 바를 대신한다) */
export const OPERATOR_NOTICE_TEXT =
  "이 대화는 분쟁이 생기면 운영팀이 확인할 수 있어요"

/*
  이슈 스레드(정산 조정 협의 · ui-studio-11) — 고지 · 입력 잠금 문구는 시안 그대로다.
  금액은 양측 합의로만 바뀌고 운영팀은 열람만 한다(§42-4). 스튜디오 시안은 종결 뒤에도 같은 고지를 둔다.
*/
/** 이슈 스레드 대화 맨 위 회색 한 줄(시안 05 rev.4) */
export const ISSUE_NOTICE_TEXT =
  "금액은 양측 합의로만 바뀌어요 · 운영팀은 열람만 해요 · 대화는 분쟁 기록으로 보관돼요"
/** 종결된 이슈의 입력창 자리(시안 05 T3 `.th-lock`) — 뒤에 1:1 대화 링크가 붙는다 */
export const ISSUE_CLOSED_INPUT_TEXT = "종결된 이슈에는 메시지를 보낼 수 없어요"

/** 이 화면을 보는 쪽 — 카드의 「누가」를 내 쪽 · 상대 쪽으로 나눌 때 쓴다 */
export const VIEWER_PARTY = "CREATOR" as const

/** 당사자 호칭 — 「브랜드 요청」 · 「인플루언서 제안」 */
export const PARTY_LABEL = {
  SELLER: "브랜드",
  CREATOR: "인플루언서",
} as const
