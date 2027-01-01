import { cn } from "@/lib/utils"
import type { ReactNode } from "react"

/*
  정산 화면 안에서만 쓰는 작은 조각 — 본문 강조 · 조정 요청 모달의 계산 표(.mtab) · 정지 보조 배지.
  상세 카드 · 패널 조각은 K3Parts.tsx.
*/

/** 시안 본문 강조 `<b>` — 600(preflight의 bolder가 아니다) */
export function B(props: { children: ReactNode; className?: string }) {
  return (
    <b className={cn("font-semibold", props.className)}>{props.children}</b>
  )
}

/** 시안 `.mnote` — 셀 안 보조 줄. `inline`은 금액 옆 증감(시안 `style="display:inline"`) */
export function MNote(props: { children: ReactNode; inline?: boolean }) {
  return (
    <span
      className={cn(
        "break-keep text-[11px] font-normal normal-nums text-sz-n-500",
        props.inline ? "inline" : "mt-0.5 block"
      )}
    >
      {props.children}
    </span>
  )
}

// ── 금액 분해 표(.mtab) ──────────────────────────────

export type MRowKind = "base" | "tot"

/**
 * 시안 10 C1 `.mtab` — 12px · 칸 7px 0 · 아래 선 n-100 · 라벨 n-700 · 값 n-900 오른쪽 정렬.
 * tot(요청 시 실지급액) = 옅은 바탕 · 위 1px n-400 · 13px/700.
 */
const MCELL = "border-b border-sz-n-100 py-[7px]"

const MTOT =
  "border-b-0 border-t border-t-sz-n-400 bg-sz-n-50 text-[13px] font-bold"

const MLABEL_CLASS: Record<MRowKind, string> = {
  base: "text-sz-n-700",
  tot: cn(MTOT, "text-sz-n-900"),
}

const MAMOUNT_CLASS: Record<MRowKind, string> = {
  base: "text-sz-n-900",
  tot: cn(MTOT, "text-sz-n-900"),
}

/** `.calc` — 표 하나. 바깥 테두리 · 머리가 없다 */
export function MTable(props: { children: ReactNode; className?: string }) {
  return (
    <table
      className={cn("w-full border-collapse text-[12px]", props.className)}
    >
      <tbody>{props.children}</tbody>
    </table>
  )
}

/**
 * `.calc` 한 줄 — 금액 칸은 우측 정렬 · tabular-nums.
 * `textValue`는 금액이 아닌 값(요청자 · 시각)이라 좌측 정렬로 둔다(조정 내역).
 */
export function MRow(props: {
  kind?: MRowKind
  label: ReactNode
  note?: ReactNode
  children: ReactNode
  textValue?: boolean
  valueClassName?: string
}) {
  const {
    kind = "base",
    label,
    note,
    children,
    textValue = false,
    valueClassName,
  } = props
  return (
    <tr>
      <td className={cn(MCELL, MLABEL_CLASS[kind])}>
        {label}
        {note && <MNote>{note}</MNote>}
      </td>
      <td
        className={cn(
          MCELL,
          textValue ? "text-left" : "text-right tabular-nums",
          MAMOUNT_CLASS[kind],
          valueClassName
        )}
      >
        {children}
      </td>
    </tr>
  )
}

/**
 * 시안 13 `.szb` — 상태 배지 옆 보조 배지(경고 · 점 없음 · 20px). 상태 라벨을 바꾸지 않고 사정만 덧붙인다
 * (S6 「계정 이용 정지 · 지급 정지」).
 */
export function SubBadge(props: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center whitespace-nowrap rounded-[6px] bg-sz-warning-bg px-[7px] text-[11px] font-medium text-sz-warning-text",
        props.className
      )}
    >
      {props.children}
    </span>
  )
}
