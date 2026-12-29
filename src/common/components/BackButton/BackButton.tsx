import { cn } from "@/lib/utils"

/**
 * 제목 왼쪽 뒤로가기(←) — DS v1.4 「돌아가기」(결정 7-64). 상세 · 작성 · 수정 화면이 모두 같은 모양으로 쓴다.
 *
 * 그 메뉴의 **목록**으로 간다(브라우저 뒤로가기가 아니다). 오른쪽 위 [목록] 버튼은 쓰지 않는다.
 * 값은 시안 `.bk` — 36px 네모 · 모서리 8 · 제목과 14px.
 */
export default function BackButton(props: {
  /** 화면 낭독기 이름 겸 툴팁 — 「계약 목록으로」 */
  label: string
  onClick: () => void
  className?: string
}) {
  const { label, onClick, className } = props
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn(
        "mr-3.5 grid size-9 shrink-0 place-items-center self-center rounded-[8px] border border-sz-n-300 bg-white p-0 text-sz-n-700 hover:border-sz-n-400 hover:bg-sz-n-100 hover:text-sz-n-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sz-accent-500",
        className
      )}
    >
      <svg
        viewBox="0 0 18 18"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="block size-[18px]"
      >
        <path d="M14.5 9h-11M8 4.5 3.5 9 8 13.5" />
      </svg>
    </button>
  )
}
