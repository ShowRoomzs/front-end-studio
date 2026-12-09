import { notify } from "@/common/lib/notify"

/**
 * 클립보드 복사 + 표준 토스트(시안 14) — 프로필 메뉴 · 연결 요청함 빈 상태가 같이 쓴다.
 * 브라우저가 클립보드를 막으면 직접 복사하라고 경고 토스트를 띄운다.
 */
export async function copyText(text: string, done: string) {
  try {
    await navigator.clipboard.writeText(text)
    notify.info(done)
  } catch {
    notify.warning("복사하지 못했어요", {
      message:
        "브라우저가 클립보드 사용을 막았어요. 직접 선택해 복사해 주세요.",
    })
  }
}
