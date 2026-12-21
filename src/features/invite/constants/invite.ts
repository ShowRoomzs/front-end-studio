/**
 * 로그인 없는 초대 API가 서버에 생기면 true로 바꾸고 `inviteService`의 실제 호출을 채운다.
 *
 * 그 전까지 배포본은 `/invite/:code`에서 서버를 부르지 않고 「준비 중」 화면만 보인다 —
 * 없는 주소를 부르면 QR로 들어온 사람에게 오류만 남기 때문이다. 개발 서버(`pnpm dev`)는 목업으로 I1 ~ I7을 그린다.
 */
export const INVITE_API_READY = false

/** 개발 서버는 목업으로, 배포본은 서버가 준비됐을 때만 초대 화면을 연다 */
export const INVITE_SCREEN_ENABLED = INVITE_API_READY || import.meta.env.DEV

/** I7 · 준비 중 [쇼룸 스튜디오 알아보기] — SHOWROOMZ 소개 페이지(인플루언서용, 12.20 대표 결정) */
export const INFLUENCER_LANDING_URL = "https://www.showroomz.co.kr/influencer"
