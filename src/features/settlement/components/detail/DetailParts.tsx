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

export type MRowKind = "base" | "sub" | "rate" | "mid" | "tot"

/**
 * 디자인 시스템 v1.3(파트너센터) `.calc` 계산 명세표의 색 · 선 — 세 웹 앱 공통(11-21).
 * 칸 여백은 시안 `.mtab`(10px 12px)을 따른다(표 여백은 시안 우선 · 11-21 사용자 결정).
 * 바깥 테두리 없음 · 아래 선 n-100 · 라벨 n-600 · 값 n-900 오른쪽 정렬.
 * sub = 하위 행(10px 더 들여쓰기 · 11px n-500) · tot = 합계(위 1.5px n-300 · 16px/600).
 * mid(소계)는 `.calc`에 없어 기본 행에 600만 더한다. rate는 기본 행과 같다.
 */
const MCELL = "border-b border-sz-n-100 px-3 py-2.5"

const MLABEL_CLASS: Record<MRowKind, string> = {
  base: "text-sz-n-600",
  sub: "pl-[22px] text-[11px] text-sz-n-500",
  rate: "text-sz-n-600",
  mid: "font-semibold text-sz-n-900",
  tot: "border-b-0 border-t-[1.5px] border-t-sz-n-300 pt-2.5 text-[16px] font-semibold text-sz-n-900",
}

const MAMOUNT_CLASS: Record<MRowKind, string> = {
  base: "text-sz-n-900",
  sub: "text-[11px] text-sz-n-500",
  rate: "text-sz-n-900",
  mid: "font-semibold text-sz-n-900",
  tot: "border-b-0 border-t-[1.5px] border-t-sz-n-300 pt-2.5 text-[16px] font-semibold text-sz-n-900",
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
