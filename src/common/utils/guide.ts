import { notify } from "@/common/lib/notify"
import { useEffect } from "react"

/**
 * 사용 가이드(ui-studio-15) 다시 열기 — 프로필 메뉴 「사용 가이드」가 부른다.
 *
 * 가이드 화면은 다른 기능 폴더가 그리므로 셸은 이벤트만 보낸다. 가이드를 그리는 쪽이
 * `useGuideOpener(open)`로 받는다. 받는 쪽이 아직 없으면 「준비 중」 안내만 띄운다.
 */
const GUIDE_EVENT = "studio:open-guide"

let listenerCount = 0

export function openGuide() {
  if (listenerCount === 0) {
    notify.info("사용 가이드는 준비 중이에요")
    return
  }
  window.dispatchEvent(new Event(GUIDE_EVENT))
}

/** 가이드를 그리는 컴포넌트에서 — 프로필 메뉴 「사용 가이드」를 누르면 `open`이 불린다 */
export function useGuideOpener(open: () => void) {
  useEffect(() => {
    listenerCount += 1
    window.addEventListener(GUIDE_EVENT, open)
    return () => {
      listenerCount -= 1
      window.removeEventListener(GUIDE_EVENT, open)
    }
  }, [open])
}
