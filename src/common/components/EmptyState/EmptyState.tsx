import { cn } from "@/lib/utils"
import type { ReactNode } from "react"

/**
 * 빈 상태 — DS v1.4 「4. 목록 · 기한 · 빈 상태」(시안 `.empty`).
 *
 * 이모지 · 큰 아이콘 없이 제목 한 줄 + 설명 + 할 수 있는 행동 하나.
 * 내가 만들 수 없는 데이터(상대가 보내야 생기는 것)는 행동 대신 기다림을 설명한다.
 *
 * ```tsx
 * <EmptyState
 *   title="받은 연결 요청이 없어요"
 *   description="브랜드에 내 쇼룸 아이디를 알려 주면 연결 요청을 보낼 수 있어요."
 *   action={<Button variant="outline" onClick={copy}>@showroom 복사</Button>}
 * />
 * ```
 *
 * 목록 영역을 꽉 채워 가운데 두려면 `fill`을 주고 부모를 flex 세로로 둔다.
 */
export default function EmptyState(props: {
  title: ReactNode
  description?: ReactNode
  /** 행동은 하나만 */
  action?: ReactNode
  /** 부모 높이를 채우고 세로 가운데 정렬 */
  fill?: boolean
  className?: string
}) {
  const { title, description, action, fill = false, className } = props
  return (
    <div
      className={cn(
        "px-6 py-[72px] text-center",
        fill && "flex flex-1 flex-col items-center justify-center",
        className
      )}
    >
      <div className="mb-1 text-[13px] font-semibold text-sz-n-700">
        {title}
      </div>
      {description && (
        <div className="text-[12px] leading-[1.6] text-sz-n-500">
          {description}
        </div>
      )}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  )
}
