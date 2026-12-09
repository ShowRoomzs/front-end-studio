import { notify } from "@/common/lib/notify"
import { cn } from "@/lib/utils"
import type { ReactNode } from "react"

/*
  정산 상세(시안 ui-studio-10 rev.5 S1) 왼쪽 카드 · 패널 안의 조각 — 카드 틀 · 패널 틀은 공용 DetailLayout
  (K3Card · PanelCard …)이 맡고, 여기는 이 화면 시안에만 있는 표 · 행 모양만 둔다.
  값은 시안 <style>의 `.wf` · `.tb` · `.inf` · `.sub` · `.cpy` · `.ro` · `.upz` · `.fld` · `.ck-dd.info`.
*/

// ── 금액 분해 표(.wf) ────────────────────────────────

export type WfKind = "base" | "minus" | "sub" | "tot"

/** 시안 `.wf` — 13px · 행 9px 0 · 아래 선 n-100 */
export function WfTable(props: { children: ReactNode }) {
  return (
    <table className="w-full border-collapse text-[13px]">
      <tbody>{props.children}</tbody>
    </table>
  )
}

/**
 * `.wf` 한 줄 — minus = 빼는 행(값 n-600) · sub = 소계(600 · 위 선 n-200) ·
 * tot = 합계(700 · 16px · 위 2px n-900 · 아래 선 없음). `note`는 라벨 아래 12px 회색 한 줄(`small`).
 */
export function WfRow(props: {
  kind?: WfKind
  label: ReactNode
  note?: ReactNode
  children: ReactNode
}) {
  const { kind = "base", label, note, children } = props
  const cell = cn(
    "border-b border-sz-n-100 py-[9px]",
    kind === "sub" && "border-t border-t-sz-n-200 font-semibold",
    kind === "tot" &&
      "border-b-0 border-t-2 border-t-sz-n-900 pt-3 text-[16px] font-bold"
  )
  return (
    <tr>
      <td
        className={cn(
          cell,
          kind === "sub" || kind === "tot" ? "text-sz-n-900" : "text-sz-n-700"
        )}
      >
        {label}
        {note && (
          <small className="mt-0.5 block text-[12px] font-normal text-sz-n-500">
            {note}
          </small>
        )}
      </td>
      <td
        className={cn(
          cell,
          "whitespace-nowrap text-right tabular-nums",
          kind === "base" && "font-medium text-sz-n-900",
          kind === "minus" && "font-medium text-sz-n-600",
          kind === "sub" && "text-sz-n-900",
          kind === "tot" && "text-sz-n-900"
        )}
      >
        {children}
      </td>
    </tr>
  )
}

// ── 목록 표(.tb) ─────────────────────────────────────

/** 시안 `.tb th` — 12px/500 n-500 · 8px 0 · 아래 선 n-200 */
export const TB_HEAD =
  "border-b border-sz-n-200 py-2 text-left text-[12px] font-medium text-sz-n-500"
/** 시안 `.tb td` — 10px 0 · 아래 선 n-100 · 마지막 행은 선 없음 */
export const TB_CELL =
  "border-b border-sz-n-100 py-2.5 text-sz-n-900 [tr:last-child>&]:border-b-0"
export const TB_NUM = "text-right tabular-nums"

/** 시안 `.tb` — 13px */
export function TbTable(props: { children: ReactNode; className?: string }) {
  return (
    <table
      className={cn("w-full border-collapse text-[13px]", props.className)}
    >
      {props.children}
    </table>
  )
}

/** 시안 `.tb td .ex` — 셀 아래 12px 회색 한 줄 */
export function TbEx(props: { children: ReactNode }) {
  return (
    <span className="mt-0.5 block text-[12px] text-sz-n-500">
      {props.children}
    </span>
  )
}

// ── 라벨 · 값 격자(.inf) ─────────────────────────────

/** 시안 `.inf` — 110px | 값 · 간격 8/12 · 13px */
export function InfGrid(props: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-x-3 gap-y-2 text-[13px]">
      {props.children}
    </div>
  )
}

export function InfRow(props: { label: ReactNode; children: ReactNode }) {
  return (
    <>
      <span className="text-sz-n-600">{props.label}</span>
      <b className="min-w-0 break-words font-medium tabular-nums text-sz-n-900">
        {props.children}
      </b>
    </>
  )
}

/** 시안 `.sub` — 카드 안 소제목(공급받는자 · 거래 내역) */
export function SubHead(props: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "mb-1 mt-1.5 text-[12px] font-semibold text-sz-n-600",
        props.className
      )}
    >
      {props.children}
    </div>
  )
}

// ── 값 복사(.cvw · .cpy) ─────────────────────────────

/** 시안 `.cpy` 아이콘(14px) */
function CopyIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <rect
        x="5"
        y="5"
        width="8"
        height="9"
        rx="1.5"
        stroke="currentColor"
        strokeWidth="1.5"
        fill="none"
      />
      <path
        d="M3 11V3.5A1.5 1.5 0 0 1 4.5 2H10"
        stroke="currentColor"
        strokeWidth="1.5"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  )
}

/** 값 하나만 클립보드로 — 결과는 표준 토스트(14) 「복사했어요」 */
async function copyValue(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    notify.info("복사했어요")
  } catch {
    notify.warning("복사하지 못했어요", {
      message:
        "브라우저가 클립보드 사용을 막았어요. 직접 선택해 복사해 주세요.",
    })
  }
}

/**
 * 값 + ⧉(시안 `.cvw` · `.cpy`) — ⧉는 그 값만 복사한다. `copyText`가 없으면(값이 비었으면) 버튼을 두지 않는다.
 */
export function CopyValue(props: {
  children: ReactNode
  copyText: string | null
  label: string
}) {
  const { children, copyText, label } = props
  return (
    <span className="inline-flex items-center gap-1.5">
      {children}
      {copyText && (
        <button
          type="button"
          aria-label={`${label} 복사`}
          title="복사"
          onClick={() => copyValue(copyText)}
          className="inline-flex size-[22px] shrink-0 cursor-pointer items-center justify-center rounded-[6px] text-sz-n-400 hover:bg-sz-n-100 hover:text-sz-n-700"
        >
          <CopyIcon />
        </button>
      )}
    </span>
  )
}

// ── 패널 조각 ────────────────────────────────────────

/**
 * 정산 확인 기간 D-N — 시안 `.ck-dd.info`(정산 확인 중 = 정보색). 공용 `DueBadge`에 정보 톤이 없어
 * 같은 모양으로 둔다(공용에 `tone="info"`가 생기면 그것으로 바꾼다).
 */
export function InfoDueBadge(props: { children: ReactNode }) {
  return (
    <span className="inline-flex h-7 min-w-11 shrink-0 items-center justify-center rounded-[6px] bg-sz-info-bg px-2 text-[12px] font-bold tabular-nums text-sz-info-text">
      {props.children}
    </span>
  )
}

/** 시안 `.ro` — 읽기 전용 결과 상자(제출한 파일 · 승인). `ok`는 성공 바탕 */
export function ReadBox(props: {
  label: ReactNode
  value: ReactNode
  meta?: ReactNode
  ok?: boolean
}) {
  return (
    <div
      className={cn(
        "mt-3.5 flex flex-col gap-0.5 rounded-[6px] px-3 py-2.5",
        props.ok ? "bg-sz-success-bg" : "bg-sz-n-50"
      )}
    >
      <span className="text-[11px] text-sz-n-500">{props.label}</span>
      <b className="break-all text-[12px] font-semibold tracking-[.2px] tabular-nums text-sz-n-900">
        {props.value}
      </b>
      {props.meta && (
        <span className="text-[11px] text-sz-n-500">{props.meta}</span>
      )}
    </div>
  )
}

/** 카드 아래 글자 링크(시안 `.foot a` — accent-600) */
export function FootLink(props: {
  children: ReactNode
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      disabled={props.disabled}
      className="cursor-pointer text-sz-accent-600 hover:underline disabled:cursor-default disabled:text-sz-n-400 disabled:no-underline"
    >
      {props.children}
    </button>
  )
}

/** 시안 다운로드 아이콘(14px · `.dl svg`) */
export function DownloadIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M8 2v8m0 0 3-3m-3 3L5 7M3 13h10"
        stroke="currentColor"
        strokeWidth="1.6"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** 시안 `.upz` 아이콘(22px) */
export function UploadIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"
        stroke="currentColor"
        strokeWidth="1.6"
        fill="none"
        strokeLinejoin="round"
      />
      <path
        d="M14 3v5h5M12 17v-6m0 0-2.5 2.5M12 11l2.5 2.5"
        stroke="currentColor"
        strokeWidth="1.6"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
