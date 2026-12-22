/*
  계정 이용 정지(ui-studio-13-suspension rev.4 · 1220 Z-9) — 화면 곳곳에 흩어지는 고정 문구를 한 곳에 모은다.
  시스템 문구라 모두 해요체다(1220 공통 규칙 · 운영팀이 쓴 상세 사유는 쓴 그대로).
  한 줄 배너 문구는 `features/home/components/SuspensionBanner/bannerCopy.ts`에 있다.
  기-01 · 02 · 03 은 【잠정】(변호사 확인 뒤 바뀔 수 있다) — 바뀌면 여기만 고친다.
*/

/** 막힌 버튼의 툴팁(시안 `.sztip` · 1220 공통 「막힌 버튼」) */
export const SUSPENDED_TOOLTIP = "계정 이용 정지 중에는 이용할 수 없어요"

/** URL 직접 진입 빈 상태 제목(시안 13 S5 「계정 이용 정지 중에는 게시물 작성을 이용할 수 없어요」) */
export function suspendedFeatureTitle(feature: string) {
  return `계정 이용 정지 중에는 ${feature}을 이용할 수 없어요`
}

/** S8 운영팀 채널 카드 — 차단 목록(인플루언서 · 서버 `memberType = CREATOR` 고정 문구) */
export const SUSPENSION_CARD_BLOCKED =
  "새 연결 수락 · 새 게시물 작성 · 공구 게시물 등록 · 공구 기간 연장 수락 · 오픈 전 공구의 오픈 · 계약 체결 · 쇼룸명 변경"

/** S8 계속 이용 목록 — 마지막 「탈퇴 요청」(기-03 【잠정】)은 굵게 · 조건 안내를 붙인다 */
export const SUSPENSION_CARD_CONTINUED =
  "진행 중 공구 판매 · 기존 게시물 수정 · 삭제 · 공구 중단 요청 · 대화방 · 정산 조회 · 조정 요청 · 기본정보 수정 · "
export const SUSPENSION_CARD_WITHDRAWAL = "탈퇴 요청"
export const SUSPENSION_CARD_WITHDRAWAL_NOTE =
  "탈퇴 조건(끝나지 않은 공구 · 체결 전 계약 · 미정산)은 그대로라 정산이 남아 있으면 신청할 수 없어요"

/** S8 정산 줄 — 지급 정지 사유(정산 정보 불일치)면 지급이 멈춘다는 말, 아니면 시안 문구 */
export const SUSPENSION_PAYOUT_HELD_TEXT =
  "확정까지 진행되고, 내 리워드는 정지가 풀린 다음 영업일에 지급돼요."
export const SUSPENSION_PAYOUT_KEPT_TEXT =
  "이번 사유는 지급에 영향이 없어요. 정산은 평소대로 확정 · 지급돼요."

/** S4 공구 목록 「승인 보류」 칩에 마우스를 올리면 나오는 말(파트너센터 15 S3과 같음) */
export const GROUP_BUY_APPROVAL_HOLD_TITLE =
  "계정 이용 정지 중에는 오픈 승인이 멈춰요 · 풀리면 이어서 진행돼요"

/**
 * 상세 오른쪽 패널 상태 카드(13 rev.4 ② — 머리 보조 배지 대신).
 * 내 정지 = 경고 「보류」, 상대 브랜드 사정 = 회색 「보류」(정지 사실 · 사유는 말하지 않는다).
 */
export const SANCTION_HOLD_STATUS = {
  dueLabel: "보류",
  /** S3 — 서명 진행중 · 내 정지 */
  contractMine: {
    title: "체결이 보류됐어요",
    sub: (remainingDays: number | null) =>
      remainingDays !== null
        ? `서명 기한이 멈춰 있어요 · 정지가 풀리면 남은 ${remainingDays}일부터 다시 세요`
        : "서명 기한이 멈춰 있어요 · 정지가 풀리면 남은 기한부터 다시 세요",
  },
  /** R1 — 서명 진행중 · 상대 브랜드 정지 */
  contractCounterparty: {
    title: "체결이 잠시 보류됐어요",
    sub: "상대 계정 사정이에요 · 서명 기한은 멈춰 있어요",
  },
  /** 공구 생성 대기(서버 「공구 생성 보류」) — 시안에 없는 경우라 S3 · R1 말투로 새로 썼다 */
  creationMine: {
    title: "공구 생성이 보류됐어요",
    sub: "계약은 성립했어요 · 정지가 풀리면 이어서 공구가 만들어져요",
  },
  creationCounterparty: {
    title: "공구 생성이 잠시 보류됐어요",
    sub: "상대 계정 사정이에요 · 풀리면 알림으로 알려 드려요",
  },
  /** 내 서명 칸(S3 · R1) */
  mySignPaused: "서명 대기 · 기한 멈춤",
  /** 오픈 전 공구 · 내 정지 — 시안에 상세가 없어 S4 칩 말풍선을 그대로 쓴다 */
  groupBuyMine: {
    title: "오픈 승인이 보류됐어요",
    sub: GROUP_BUY_APPROVAL_HOLD_TITLE,
  },
  /** R2 — 오픈 전 공구 · 상대 브랜드 정지 */
  groupBuyCounterparty: {
    title: "오픈이 잠시 보류됐어요",
    sub: "상대 계정 사정이에요 · 풀리면 알림으로 알려 드려요",
  },
} as const

/** S6 정산 상세 — 지급 정지 사유면 상태는 「지급 예정」 그대로 + 패널 「지급이 멈춰 있어요」 */
export const PAYOUT_SANCTION_HOLD = {
  title: "지급이 멈춰 있어요",
  sub: (amount: string) =>
    `정지가 풀린 다음 영업일에 ${amount}이 들어와요 · 정산 확정은 그대로 진행돼요`,
  /** 진행 단계 「지급 예정」 자리 */
  stepMeta: "정지 해제 뒤",
  /** 지급 경로 표 내 행 상태 */
  rowStatus: "정지 해제 뒤 지급",
  /** 「지급 정보」 카드 머리 오른쪽 */
  aside: "지급 멈춤",
  /** 「지급 정보」 지급 예정일 */
  dueDate: "정지가 풀린 다음 영업일",
} as const

/** S7 기본정보 정산 정보 맨 위 회색 한 줄 — 정산 정보 불일치 사유일 때만 */
export const SETTLEMENT_MISMATCH_NOTICE =
  "정산 계좌 예금주가 본인 이름과 달라 지급이 멈춰 있어요. [계좌 변경]으로 계좌를 바로잡아 주세요. 정지 중에도 바꿀 수 있어요."

/** 정산 정보 불일치 — S7 상단 안내 · S8 바로가기가 이 사유에서만 갈린다(서버 `CreatorSuspensionReason`) */
export const SETTLEMENT_MISMATCH_REASON = "SETTLEMENT_INFO_MISMATCH"

/** 게시물 표현 사유 — S8 바로가기 [게시물 수정하기] */
export const POST_FIX_REASONS = [
  "AD_DISCLOSURE_OMITTED_REPEATED",
  "AD_LAW_VIOLATION_REPEATED",
]
