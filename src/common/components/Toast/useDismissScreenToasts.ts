import { isScreenBound, toneOf } from "@/common/lib/notify"
import { useEffect, useRef } from "react"
import toast, { useToasterStore } from "react-hot-toast"
import { useLocation } from "react-router-dom"

/**
 * 화면을 옮기면 경고 · 위험 토스트를 닫는다(시안 14 「페이지 이동 시」) — 그 화면에서 생긴 문제라서다.
 * 성공 · 정보 · 진행 중은 다른 메뉴로 가도 남은 시간만큼 그대로 보인다. 셸(MainLayout)에서 한 번 부른다.
 */
export function useDismissScreenToasts() {
  const { pathname } = useLocation()
  const { toasts } = useToasterStore()
  const toastsRef = useRef(toasts)
  useEffect(() => {
    toastsRef.current = toasts
  })
  const previous = useRef(pathname)

  useEffect(() => {
    if (previous.current === pathname) {
      return
    }
    previous.current = pathname
    toastsRef.current
      .filter(t => t.visible && isScreenBound(toneOf(t.id, t.type)))
      .forEach(t => toast.dismiss(t.id))
  }, [pathname])
}
