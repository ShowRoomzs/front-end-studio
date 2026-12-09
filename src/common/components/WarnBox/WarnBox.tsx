import { cn } from "@/lib/utils"
import type { ReactNode } from "react"

/**
 * 경고 · 반려 상자 — DS v1.4 「2. 색 사용」.
 *
 * 노란 경고 바탕(warning-bg) · 테두리 없음 · 제목 한 줄(warning-text · 600) + 본문(n-700).
 * 반려 사유 · 주의가 필요한 결과에 쓴다. 분홍(danger-bg) 바탕은 쓰지 않는다 · 칩을 덧붙이지 않는다.
 *
 * ```tsx
 * <WarnBox title="반려 사유">이미지 비율이 맞지 않아요. 4:5로 다시 올려 주세요.</WarnBox>
 * ```
 */
export default function WarnBox(props: {
  title: ReactNode
  children?: ReactNode
  /** 제목 줄 오른쪽(날짜 · 처리자 등) */
  meta?: ReactNode
  className?: string
}) {
  const { title, children, meta, className } = props
  return (
    <div
      className={cn(
        "rounded-[6px] bg-sz-warning-bg px-[14px] py-3 text-[12px] leading-[1.6]",
        className
      )}
    >
      <div className="flex items-baseline justify-between gap-3">
        <b className="font-semibold text-sz-warning-text">{title}</b>
        {meta && (
          <span className="shrink-0 text-[11px] text-sz-n-600">{meta}</span>
        )}
      </div>
      {children && (
        <div className="mt-1 text-sz-n-700 [&_b]:font-semibold [&_b]:text-sz-n-900">
          {children}
        </div>
      )}
    </div>
  )
}
