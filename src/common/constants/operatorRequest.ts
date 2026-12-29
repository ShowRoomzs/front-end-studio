/**
 * 운영팀 채널로 보내는 요청의 이름(시안 04b rev.5 맨 위 표 · AK-50) — 사람이 고르지 않고 들어온 자리가 정한다.
 * 이름은 화면에 그대로 보이고, 보낸 글의 첫 줄에도 들어간다.
 */
export const OPERATOR_REQUEST_LABEL = {
  PHONE_CHANGE: "휴대폰 번호 변경 요청",
  NAME_CHANGE: "이름 변경 요청",
  BUSINESS_INFO_CHANGE: "사업자 정보 변경 요청",
  POST_HIDDEN: "노출 중지 문의",
  GROUP_BUY_SUSPENSION: "공구 중단 의견",
  SANCTION_APPEAL: "이용 정지 이의 신청",
  ERROR: "오류 문의",
} as const

export type OperatorRequestKey = keyof typeof OPERATOR_REQUEST_LABEL
