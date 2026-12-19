import { cn } from "@/lib/utils"

/**
 * 지표 (i) 툴팁(시안 11 R4 · 06 · 07과 같은 디자인) — 마우스를 올리거나 포커스하면 아이콘 아래
 * 검정 말풍선(폭 220px · 11px · 흰 글씨). 스크린리더는 aria-label로 같은 문장을 읽는다.
 */
export default function InfoTip(props: { text: string; className?: string }) {
  const { text, className } = props

  return (
    <span
      tabIndex={0}
      role="img"
      aria-label={text}
      className={cn(
        "group relative ml-1 inline-flex size-4 cursor-help items-center justify-center rounded-full border border-sz-n-300 align-[1px] text-[10px] font-semibold text-sz-n-500 outline-none hover:border-sz-n-500 hover:text-sz-n-700 focus:border-sz-n-500 focus:text-sz-n-700",
        className
      )}
    >
      i
      <span
        aria-hidden
        className="pointer-events-none absolute top-[22px] left-1/2 z-[5] hidden w-[220px] -translate-x-1/2 rounded-[6px] bg-sz-n-900 px-2.5 py-2 text-left text-[11px] leading-[1.5] font-normal tracking-normal whitespace-normal text-white group-hover:block group-focus:block"
      >
        {text}
      </span>
    </span>
  )
}
