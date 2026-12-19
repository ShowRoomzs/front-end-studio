import { cn } from "@/lib/utils"
import type { ReactNode } from "react"

/**
 * 반려 사유 상자(스튜디오 12.10 공통) — 10 D6b 현금영수증 · 12 T2c 계좌 변경 · T12a 과세유형 반려가 같은 상자.
 *
 * 색은 DS v1.4 「경고 · 반려 상자」 · 시안대로 **노랑**(warning-bg · 테두리 없음 · 제목 warning-text ·
 * 본문 n-700 · 칩 없음) — 12.19 대장 결정(1210 문서의 「회색」보다 DS · 시안 우선).
 * 구성: (제목) → 「반려 사유 · 주체 · 시각」 라벨 → 사유 본문 → (아래 한 줄) → (다시 요청 버튼).
 */
export default function RejectReasonBox(props: {
  /** 무엇이 반려됐는지 — 「과세유형 변경 요청이 반려되었어요」(없으면 라벨부터) */
  title?: ReactNode
  /** 라벨 뒤 주체 · 시각 — 「운영팀 · 2027.07.06 15:10」 */
  meta?: ReactNode
  /** 사유 본문(운영자 · 브랜드가 쓴 그대로) */
  children: ReactNode
  /** 사유 아래 한 줄 — 「정산은 지금 과세유형으로 계속돼요」 */
  footnote?: ReactNode
  /** 다시 요청 · 다시 올리기 버튼 — 오른쪽 정렬(w-full을 주면 꽉 찬다) */
  action?: ReactNode
  className?: string
}) {
  const { title, meta, children, footnote, action, className } = props

  return (
    <div
      className={cn(
        "rounded-[6px] bg-sz-warning-bg px-[14px] py-3 text-[12px] leading-[1.6] text-sz-n-700 [&_b]:font-semibold [&_b]:text-sz-n-900",
        className
      )}
    >
      {title && (
        <p className="mb-1.5 font-semibold text-sz-warning-text">{title}</p>
      )}
      <span
        className={cn(
          "mb-0.5 block text-[11px] font-medium",
          title ? "text-sz-n-600" : "font-semibold text-sz-warning-text"
        )}
      >
        반려 사유{meta && <> · {meta}</>}
      </span>
      {children}
      {footnote && (
        <p className="mt-1.5 text-[11px] leading-[1.7] text-sz-n-600">
          {footnote}
        </p>
      )}
      {action && <div className="mt-2.5 flex justify-end">{action}</div>}
    </div>
  )
}
