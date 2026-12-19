import { useEffect, useSyncExternalStore } from "react"

/**
 * 사용 가이드(ui-studio-15) 다시 열기 — 프로필 메뉴 「사용 가이드」가 부른다.
 *
 * 가이드 화면은 다른 기능 폴더가 그리므로 셸은 이벤트만 보낸다. 가이드를 그리는 쪽이
 * `useGuideOpener(open)`로 받는다. 받는 쪽이 없는 화면(연결·소통 · 성과 · 쇼룸 · 기본정보 등)에서는
 * 메뉴 항목을 숨긴다(시안 15 S표 「그 밖의 메뉴 = 버튼을 숨긴다」).
 */
const GUIDE_EVENT = "studio:open-guide"

let listenerCount = 0
const subscribers = new Set<() => void>()

function emit() {
  subscribers.forEach(fn => fn())
}

export function openGuide() {
  window.dispatchEvent(new Event(GUIDE_EVENT))
}

/** 가이드를 그리는 컴포넌트에서 — 프로필 메뉴 「사용 가이드」를 누르면 `open`이 불린다 */
export function useGuideOpener(open: () => void) {
  useEffect(() => {
    listenerCount += 1
    emit()
    window.addEventListener(GUIDE_EVENT, open)
    return () => {
      listenerCount -= 1
      emit()
      window.removeEventListener(GUIDE_EVENT, open)
    }
  }, [open])
}

/** 지금 화면에 다시 열 가이드가 있나 — 프로필 메뉴가 「사용 가이드」를 보일지 정한다 */
export function useHasGuide() {
  return useSyncExternalStore(
    fn => {
      subscribers.add(fn)
      return () => subscribers.delete(fn)
    },
    () => listenerCount > 0
  )
}
