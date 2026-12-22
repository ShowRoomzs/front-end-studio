import { Button } from "@/components/ui/button"
import type { GuideMenuKey } from "@/features/guide/constants/guideContent"
import { lazy, Suspense, useCallback, useState } from "react"

/** 문구 86장 · 사진 주소는 처음 누를 때 받는다 — 메뉴 화면 묶음에 싣지 않는다 */
const GuideModal = lazy(() => import("@/features/guide/components/GuideModal"))

/**
 * 제목 줄 오른쪽 끝 [사용 가이드] — 시안 ui-studio-15 U1 `.ug-open`(보조 버튼 32px · 좌우 12 · 책 아이콘 14).
 *
 * 메뉴 이름이 제목인 화면에만 둔다. 계약 · 공구 상세처럼 제목이 바뀌는 화면과 모달 안에는 두지 않는다.
 * 누르면 그 메뉴의 가이드 모달이 뜬다 — 자동으로 띄우지 않고 봤는지도 남기지 않는다.
 */
export default function GuideButton(props: { menu: GuideMenuKey }) {
  const [isOpen, setIsOpen] = useState(false)
  const close = useCallback(() => setIsOpen(false), [])

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setIsOpen(true)}
        className="flex-none"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
          className="size-3.5"
        >
          <path d="M4 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4z" />
          <path d="M20 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6z" />
        </svg>
        사용 가이드
      </Button>
      {isOpen && (
        <Suspense fallback={null}>
          <GuideModal menu={props.menu} onClose={close} />
        </Suspense>
      )}
    </>
  )
}
