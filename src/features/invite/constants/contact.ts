/**
 * 공구 전용 링크 제안의 연락처 화면(01m I6) 잠금 — 기본은 꺼짐.
 *
 * 새 개인정보 처리방침이 적용되고 대표 확인을 받은 뒤에만 `true`로 바꿔 배포한다.
 * 꺼져 있으면 서버가 공구 전용 링크 제안(EXTERNAL_LINK)을 줘도 이름 · 전화번호를 적거나 보낼 수 없다.
 */
export const CONTACT_FORM_ENABLED: boolean = false
