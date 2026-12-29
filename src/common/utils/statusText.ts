/*
  서버가 내려 주는 짧은 상태 · 사유 이름을 새 말로 바꾼다(12.29 용어 표 · AK-51).
  서버 쪽 이름은 AJ-66에서 바뀐다 — 그때까지 화면 안에서 탭 · 배지가 다른 말을 쓰지 않게 한다.
  똑같은 이름일 때만 바꾸고(문장은 건드리지 않는다), 모르는 값 · 이미 바뀐 값은 그대로 둔다.
*/
const STATUS_TEXT: Record<string, string> = {
  준비중: "준비 중",
  준비완료: "준비 완료",
  진행중: "판매 중",
  정산완료: "정산 완료",
  작성중: "작성 중",
  승인대기: "오픈 승인 대기",
  노출중: "게시 중",
  게시중: "게시 중",
  "서명 진행중": "서명 대기",
  체결완료: "계약 성립",
  "조건 재협의 필요": "조건 다시 협의",
  "종료 후 주문 종결 대기": "종료 후 주문 완료 대기",
}

export function statusText<T extends string | null | undefined>(label: T): T {
  return (label && STATUS_TEXT[label] ? STATUS_TEXT[label] : label) as T
}
