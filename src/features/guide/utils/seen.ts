/**
 * 사용 가이드(ui-studio-15)를 봤는지 — 지금은 **이 브라우저에만** 남긴다.
 *
 * 시안 「확인 필요 ①」 계정에 저장할지는 미정이고 서버 API가 없다. 정해지면 여기만 바꾼다.
 * 건너뛰기 · 시작하기 · 확인 · 알겠어요 · ✕가 「본 것」으로 기록하고, 기록된 가이드는 다시 자동으로 뜨지 않는다.
 */
export type GuideKey =
  | "tour-start"
  | "tour-todo"
  | "card-contracts"
  | "card-groupbuy"
  | "card-posts"
  | "card-settlement"

const STORAGE_KEY = "sz-studio-guide-seen"

function read(): Partial<Record<GuideKey, true>> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as Partial<Record<GuideKey, true>>) : {}
  } catch {
    return {}
  }
}

export function isGuideSeen(key: GuideKey) {
  return read()[key] === true
}

export function markGuideSeen(key: GuideKey) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...read(), [key]: true })
    )
  } catch {
    // 저장소를 못 쓰는 브라우저 — 이번 방문에서만 닫힌다
  }
}
