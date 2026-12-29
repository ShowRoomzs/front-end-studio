import { CREATOR_MENU } from "@/common/constants/menu"
import {
  OPERATOR_REQUEST_LABEL,
  type OperatorRequestKey,
} from "@/common/constants/operatorRequest"
import dayjs from "dayjs"

/** 입력칸 위에 붙는 요청 — 이름과 대상(공구명 등) */
export interface OperatorRequest {
  label: string
  target: string | null
}

/** 운영팀 채널 주소의 쿼리 이름 — 보내거나 ✕를 누르면 `REQUEST_PARAMS`를 뺀다 */
export const OPERATOR_PARAM = "operator"
export const REQUEST_PARAMS = ["request", "target", "text"] as const

/** 운영팀 채널을 요청 이름이 붙은 채로 연다. `text`는 입력칸에 미리 적히고, 보내기는 사람이 누른다 */
export function operatorChannelPath(
  request?: OperatorRequestKey,
  options: { target?: string | null; text?: string } = {}
) {
  const params = new URLSearchParams({ [OPERATOR_PARAM]: "1" })
  if (request) params.set("request", request)
  if (options.target) params.set("target", options.target)
  if (options.text) params.set("text", options.text)
  return `/connections?${params}`
}

/** 주소의 요청 — 정해 둔 이름만 받는다 */
export function readOperatorRequest(
  params: URLSearchParams
): OperatorRequest | null {
  const key = params.get("request")
  if (!key || !Object.hasOwn(OPERATOR_REQUEST_LABEL, key)) return null
  return {
    label: OPERATOR_REQUEST_LABEL[key as OperatorRequestKey],
    target: params.get("target"),
  }
}

/**
 * 서버가 요청 종류를 아직 받지 않아(AJ-51) 보낸 글의 첫 줄에 「[요청 이름] 대상」으로 적는다 —
 * 운영팀도 이 줄을 보고 무엇에 대한 글인지 안다. 서버가 받으면 값으로 보내고 이 두 함수를 지운다.
 */
export function withRequestLine(
  request: OperatorRequest,
  content: string
): string {
  const line = [`[${request.label}]`, request.target].filter(Boolean).join(" ")
  return content ? `${line}\n${content}` : line
}

/** 내가 보낸 글에서 첫 줄의 요청 이름을 떼어 낸다 — 화면은 글 위에 이름으로 보여 준다(시안 W3b) */
export function splitRequestLine(content: string | null): {
  request: OperatorRequest | null
  content: string | null
} {
  if (!content) return { request: null, content }
  const [line, ...rest] = content.split("\n")
  const label = Object.values(OPERATOR_REQUEST_LABEL).find(
    name => line === `[${name}]` || line.startsWith(`[${name}] `)
  )
  if (!label) return { request: null, content }
  return {
    request: { label, target: line.slice(label.length + 3) || null },
    content: rest.join("\n") || null,
  }
}

export const requestText = (request: OperatorRequest) =>
  [request.label, request.target].filter(Boolean).join(" · ")

function currentMenuLabel(pathname: string) {
  const menu = CREATOR_MENU.groups.find(
    group =>
      group.path &&
      group.path !== "/" &&
      (pathname === group.path || pathname.startsWith(`${group.path}/`))
  )
  return menu?.label ?? (pathname === "/" ? "홈" : null)
}

/**
 * 저장 · 제출이 실패한 토스트의 [문의하기](시안 14 rev.7) — 「오류 문의」로 연다. 쓰던 내용이 사라지지 않게 새 탭이다.
 * 미리 적는 글 = 메뉴 · 토스트 제목 · 시각 · 오류 코드(없으면 뺀다)
 */
export function errorInquiryAction(title: string, code?: string | null) {
  const text = [
    currentMenuLabel(window.location.pathname),
    title,
    dayjs().format("MM.DD HH:mm"),
    code && `오류 코드 ${code}`,
  ]
    .filter(Boolean)
    .join(" · ")
  return {
    label: "문의하기",
    onClick: () => {
      window.open(operatorChannelPath("ERROR", { text }), "_blank", "noopener")
    },
  }
}
