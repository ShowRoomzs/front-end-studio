import { notify, type ToastAction } from "@/common/lib/notify"

/**
 * 클립보드 복사 + 표준 토스트(시안 14) — 프로필 메뉴 · 연결 요청함 빈 상태가 같이 쓴다.
 * 브라우저가 클립보드를 막으면 직접 복사하라고 경고 토스트를 띄운다.
 */
export async function copyText(
  text: string,
  done: string,
  options?: { message?: string; actions?: ToastAction[] }
): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    notify.info(done, options)
    return true
  } catch {
    notify.warning("복사하지 못했어요", {
      message:
        "브라우저가 클립보드 사용을 막았어요. 직접 선택해 복사해 주세요.",
    })
    return false
  }
}

/**
 * 내 쇼룸 링크 복사(시안 14) — 프로필 메뉴 · 홈 시작 안내 · 쇼룸 관리가 같은 토스트를 쓴다.
 * [쇼룸 미리보기](새 탭)는 쇼룸 관리에서만 붙는다(14 S1 · 16 P4에는 없다)
 */
export function copyShowroomLink(
  url: string,
  options?: { withPreview?: boolean }
) {
  return copyText(url, "쇼룸 링크를 복사했어요", {
    message: "인스타그램 프로필에 붙여 넣으면 바로 연결돼요.",
    actions: options?.withPreview
      ? [
          {
            label: "쇼룸 미리보기",
            onClick: () => window.open(url, "_blank", "noopener"),
          },
        ]
      : undefined,
  })
}
