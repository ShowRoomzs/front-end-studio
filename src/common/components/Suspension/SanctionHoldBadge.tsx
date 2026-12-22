import { cn } from "@/lib/utils"

/** 서버 `SanctionHoldView` 중 칩이 읽는 두 칸 — 계약 · 공구 타입이 같은 꼴이다 */
export interface SanctionHoldLike {
  label: string
  /** WARNING(내 정지) · NEUTRAL(상대 브랜드 사정) */
  tone: string
}

/**
 * 시안 13 `.szb` — 목록 이름 옆 작은 칩(점 없음 · 20px · 13 rev.4 ③ · 파트너센터 15 S3과 같음).
 *
 * 상태 칩은 하나 그대로 두고 이름 칸에 사정만 덧붙인다(행 높이를 늘리지 않는다). 칩 글자는 서버 문구의 앞 단계만
 * 쓴다 — 「승인 보류 · 계정 이용 정지」 → 「승인 보류」 · 「오픈 보류 · 상대 브랜드 사정」 → 「오픈 보류」.
 * 전체 문구는 마우스를 올리면 나온다(`title` — 넘기지 않으면 서버 문구 그대로). 상세 화면은 이 칩 대신
 * 오른쪽 패널 상태 카드가 말한다(13 rev.4 ②).
 */
export default function SanctionHoldBadge(props: {
  hold: SanctionHoldLike | null | undefined
  /** 마우스를 올리면 나오는 말 */
  title?: string
  className?: string
}) {
  const { hold, title, className } = props

  if (!hold) {
    return null
  }

  return (
    <span
      title={title ?? hold.label}
      className={cn(
        "inline-flex h-5 shrink-0 items-center whitespace-nowrap rounded-[6px] px-[7px] text-[11px] font-medium",
        hold.tone === "NEUTRAL"
          ? "bg-sz-n-100 text-sz-n-600"
          : "bg-sz-warning-bg text-sz-warning-text",
        className
      )}
    >
      {hold.label.split(" · ")[0]}
    </span>
  )
}
