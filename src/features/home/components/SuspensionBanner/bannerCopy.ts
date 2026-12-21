/*
  계정 이용 정지 한 줄 배너 문구(1220 · 시안 03 rev.7 H5 · 13 rev.4 S1 · 파트너센터 15와 같은 마크업).
  13 이용 정지 묶음이 나머지 정지 문구(`common/constants/suspension.ts` — 툴팁 · 빈 화면 · S8 카드)를 해요체로
  옮길 때 이 파일과 합친다. 기-01 · 02 · 03 【잠정】 — 바뀌면 여기만 고친다.
*/

export const SUSPENSION_BANNER_COPY = {
  title: "계정 이용이 정지됐어요",
  reasonLabel: "사유",
  untilReleased: "해제 시까지",
  expand: "자세히",
  collapse: "접기",
  appeal: "운영팀에 소명하기",
  /** [자세히] 펼침(S1) 줄 이름 */
  rows: {
    suspendedAt: "정지 일시",
    autoRelease: "자동 해제",
    appeal: "이의 신청",
    operatorNote: "운영팀 안내",
    blocked: "못 하는 일",
    continued: "그대로 되는 일",
  },
  autoReleaseSuffix: "기간이 끝나면 자동으로 풀려요",
  /** 기간 없는 정지 — 시안에 없는 경우라 새로 썼다 */
  noAutoRelease: "운영팀이 해제하면 풀려요",
  appealSuffix: "운영팀 채널에서 받아요",
  /** 인플루언서 정지 차단 목록(서버 `memberType = CREATOR` · 시안 13 S1) */
  blocked:
    "새 연결 수락 · 새 게시물 작성 · 공구 게시물 등록 · 공구 기간 연장 수락 · 오픈 전 공구의 오픈 · 계약 체결 · 쇼룸명 변경",
  continued:
    "진행 중 공구 판매 · 기존 게시물 수정 · 삭제 · 공구 중단 요청 · 대화방 · 정산 조회 · 조정 요청 · 기본정보 수정 · 탈퇴 신청",
} as const
