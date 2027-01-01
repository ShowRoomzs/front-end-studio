import { cn } from "@/lib/utils"
import { createContext, useContext, type ReactNode } from "react"

/*
  K3 상세 레이아웃 — DS v1.4 「3. 상세 화면 — 왼쪽 카드 + 오른쪽 고정 패널」.
  적용: 06 계약 · 07 공구 · 09 성과 · 10 정산 상세 · 05 이슈 스레드(오른쪽 패널만).

  - 오른쪽 패널(320 · 이슈 300): 상태 문장(D-N 배지) → (할 일 입력) → 핵심 금액 → 진행 단계 → 버튼 → 이력
  - **행동 버튼은 패널에만** — 같은 행동을 왼쪽 카드에 두지 않는다
  - 왼쪽 카드: 제목 14/600 · 결론 문장 15/600(핵심 값만 인디고) · 표 · 카드 아래 회색 한 줄(긴 문단 금지)
  - 헤더: 제목 + 상태 배지 하나(목록과 같은 말) · 세부 상태는 패널에서

  값은 시안 ui-studio-06 `.ck-*` · 07 `.v3*`.

  ```tsx
  <DetailLayout
    panel={
      <>
        <PanelCard>
          <PanelStatus due={<DueBadge>D-8</DueBadge>} title="양측 서명을 기다려요" sub="내 서명 기한 08.21 (금) 23:55" />
          <PanelSteps steps={[{ label: "운영자 검토", meta: "08.13", state: "done" }, …]} />
          <PanelActions>
            <Button className="w-full">서명 안내 다시 받기</Button>
          </PanelActions>
          <PanelFine>서명은 메일 · 문자로 받은 링크에서 해요</PanelFine>
        </PanelCard>
        <PanelHistory items={[{ label: "서명 요청 도착", at: "08.13 16:40" }]} />
      </>
    }
  >
    <K3Card title="계약 조건" conclusion={<>판매 리워드 <Em>15%</Em></>}>
      <K3Group title="금액">
        <K3Row label="원고료(고정 지급)" sub="브랜드가 직접 지급">1,200,000원</K3Row>
      </K3Group>
      <K3Foot>조건은 브랜드가 작성해 이 화면에서 고칠 수 없어요</K3Foot>
    </K3Card>
  </DetailLayout>
  ```
*/

/** 라벨 · 값 행 크기 — 06 계약은 12px(sm) · 07 공구는 13px(md) */
const RowSizeContext = createContext<"sm" | "md">("sm")

/** 왼쪽 카드 열 + 오른쪽 고정 패널(320 · 이슈 300) · 간격 16 */
export function DetailLayout(props: {
  children: ReactNode
  panel: ReactNode
  /** 이슈 스레드는 300 */
  panelWidth?: 320 | 300
  /** 왼쪽 카드 라벨 · 값 행 크기 — 기본 12px(06) · `md` 13px(07 `.ck-r`) */
  rowSize?: "sm" | "md"
  className?: string
}) {
  const { children, panel, panelWidth = 320, rowSize = "sm", className } = props
  return (
    <div
      className={cn(
        "grid items-start gap-4",
        panelWidth === 300
          ? "grid-cols-[minmax(0,1fr)_300px]"
          : "grid-cols-[minmax(0,1fr)_320px]",
        className
      )}
    >
      <RowSizeContext value={rowSize}>
        <div className="flex min-w-0 flex-col gap-3">{children}</div>
      </RowSizeContext>
      {/* 시안 `.ck-side` — 본문이 스크롤돼도 패널은 위에 붙어 있다 */}
      <aside className="sticky top-4 flex min-w-0 flex-col gap-3">
        {panel}
      </aside>
    </div>
  )
}

/* ─────────────── 왼쪽 카드 ─────────────── */

/** 결론 문장 안 핵심 값 — 인디고. 한 문장에 핵심 값만 */
export function Em({ children }: { children: ReactNode }) {
  return <b className="font-semibold text-sz-accent-600">{children}</b>
}

/**
 * 왼쪽 카드(시안 `.v3c`) — 제목 14/600 · 오른쪽 보조(상태 글자 · 메타) · 결론 문장 15/600.
 * 본문은 `children`. 표 · 행 묶음(K3Group)을 넣는다.
 */
export function K3Card(props: {
  title?: ReactNode
  /** 제목 줄 오른쪽 — 짧은 상태 글자나 기준 시각 */
  aside?: ReactNode
  /** 결론 문장(15/600) — 핵심 값만 `<Em>`으로 */
  conclusion?: ReactNode
  children?: ReactNode
  /** 본문 여백 — 기본(12 20 16) · `flush`는 행 묶음(K3Group)처럼 자체 여백이 있는 내용 */
  body?: "padded" | "flush"
  className?: string
}) {
  const {
    title,
    aside,
    conclusion,
    children,
    body = "padded",
    className,
  } = props
  return (
    <section
      className={cn("rounded-[8px] border border-sz-n-200 bg-white", className)}
    >
      {(title !== undefined || aside !== undefined) && (
        <div className="flex items-center justify-between gap-3 px-5 pt-3.5">
          <h3 className="m-0 text-[14px] font-semibold text-sz-n-900">
            {title}
          </h3>
          {aside !== undefined && (
            <span className="shrink-0 text-[12px] text-sz-n-500">{aside}</span>
          )}
        </div>
      )}
      {conclusion !== undefined && (
        <p className="m-0 px-5 pt-3 text-[15px] font-semibold leading-[1.45] text-sz-n-900">
          {conclusion}
        </p>
      )}
      {children !== undefined &&
        (body === "flush" ? (
          <div className="pt-1">{children}</div>
        ) : (
          <div className="px-5 pb-4 pt-3">{children}</div>
        ))}
    </section>
  )
}

/** 카드 아래 회색 한 줄 설명 — 긴 문단 금지 */
export function K3Note({ children }: { children: ReactNode }) {
  return (
    <p className="m-0 mt-2.5 text-[12px] leading-[1.6] text-sz-n-500">
      {children}
    </p>
  )
}

/** 카드 맨 아래 구분선 + 회색 안내(시안 `.ck-tfoot`) */
export function K3Foot({ children }: { children: ReactNode }) {
  return (
    <div className="border-t border-sz-n-100 px-[18px] pb-3.5 pt-2.5 text-[11px] leading-[1.6] text-sz-n-500">
      {children}
    </div>
  )
}

/** 라벨 · 값 행 묶음(시안 `.ck-g` · `.ck-gt`) — 묶음 제목은 11/600 회색 */
export function K3Group(props: { title?: ReactNode; children: ReactNode }) {
  const md = useContext(RowSizeContext) === "md"
  return (
    <div
      className={cn(
        "border-t border-sz-n-100",
        // 07 — 카드 제목과 행 사이에도 가는 줄이 있다
        md ? "pb-2 pt-1" : "py-2 first:border-t-0"
      )}
    >
      {props.title !== undefined && (
        <div className="px-[18px] pb-0.5 pt-2.5 text-[11px] font-semibold tracking-[.2px] text-sz-n-500">
          {props.title}
        </div>
      )}
      {props.children}
    </div>
  )
}

/**
 * 라벨 · 값 한 행(시안 `.ck-r`) — 라벨 140 · 값 500 · 아래 회색 보조 한 줄 · 오른쪽 ⓘ 툴팁.
 */
export function K3Row(props: {
  label: ReactNode
  children: ReactNode
  /** 값 아래 회색 한 줄 */
  sub?: ReactNode
  /** ⓘ에 올리면 보이는 설명 */
  tip?: string
}) {
  const { label, children, sub, tip } = props
  const md = useContext(RowSizeContext) === "md"
  return (
    <div
      className={cn(
        "grid grid-cols-[140px_minmax(0,1fr)_20px] items-start gap-3 py-[9px]",
        md ? "px-5 text-[13px]" : "px-[18px] text-[12px]"
      )}
    >
      <span className={md ? "text-sz-n-600" : "text-sz-n-500"}>{label}</span>
      <span className="font-medium tabular-nums text-sz-n-900">
        {children}
        {sub !== undefined && (
          <span className="mt-[3px] block text-[11px] font-normal leading-[1.5] text-sz-n-500">
            {sub}
          </span>
        )}
      </span>
      {tip ? <InfoTip text={tip} /> : <span />}
    </div>
  )
}

/** ⓘ 툴팁(시안 `.ck-r .i`) — 키보드 포커스로도 열린다 */
export function InfoTip(props: { text: string }) {
  return (
    <span
      tabIndex={0}
      role="img"
      aria-label={props.text}
      className="group/tip relative mt-0.5 flex size-4 cursor-help items-center justify-center rounded-full border border-sz-n-300 text-[10px] font-semibold text-sz-n-500 outline-none"
    >
      i
      <span className="pointer-events-none absolute right-0 top-[22px] z-10 hidden w-60 rounded-[6px] bg-sz-n-900 px-2.5 py-2 text-left text-[11px] font-normal leading-[1.5] text-white group-hover/tip:block group-focus/tip:block">
        {props.text}
      </span>
    </span>
  )
}

/* ─────────────── 오른쪽 패널 ─────────────── */

/** 패널 카드(시안 `.ck-card.pad`) — 흰 바탕 · 16/18 여백 */
export function PanelCard(props: { children: ReactNode; className?: string }) {
  return (
    <section
      className={cn(
        "rounded-[8px] border border-sz-n-200 bg-white px-[18px] py-4",
        props.className
      )}
    >
      {props.children}
    </section>
  )
}

/**
 * 기한 배지(시안 `.ck-dd`) — 상세 패널의 D-N은 유지한다(목록은 글자 표기).
 * 기본 경고색 · 지난 기한 · 마지막 날은 `danger`. 상대 차례는 `info`, 끝난 건은 `success`(완료) · `neutral`(종결) — 05 이슈 패널.
 * `muted`는 시안 13 `.ck-dd.n` — 상대 계정 사정의 회색 「보류」(R1 · R2 · 굵기는 기본 그대로).
 */
export function DueBadge(props: {
  children: ReactNode
  tone?: "warning" | "danger" | "info" | "success" | "neutral" | "muted"
}) {
  const { children, tone = "warning" } = props
  return (
    <span
      className={cn(
        "inline-flex h-7 min-w-11 shrink-0 items-center justify-center rounded-[6px] px-2 text-[12px] font-bold tabular-nums",
        tone === "warning" && "bg-sz-warning-bg text-sz-warning-text",
        tone === "danger" && "bg-sz-danger-bg text-sz-danger-text",
        tone === "info" && "bg-sz-info-bg text-sz-info-text",
        tone === "success" && "bg-sz-success-bg text-sz-success-text",
        tone === "neutral" && "bg-sz-n-100 font-medium text-sz-n-500",
        tone === "muted" && "bg-sz-n-100 text-sz-n-600"
      )}
    >
      {children}
    </span>
  )
}

/**
 * 상태 문장(시안 `.ck-st`) — (D-N 배지) · 문장 16/600 · 보조 12 회색.
 * `size="sm"`는 09 성과 `.rp .st`(13/600 · 배지 없음).
 */
export function PanelStatus(props: {
  title: ReactNode
  sub?: ReactNode
  due?: ReactNode
  size?: "md" | "sm"
}) {
  const { title, sub, due, size = "md" } = props
  if (size === "sm") {
    return (
      <div className="text-[12px] leading-[1.5] text-sz-n-600">
        <b className="mb-0.5 block text-[13px] font-semibold leading-[1.6] text-sz-n-900">
          {title}
        </b>
        {sub}
      </div>
    )
  }
  return (
    <div className="flex flex-col items-start gap-1">
      {due}
      <b className="mt-1 text-[16px] font-semibold leading-[1.45] text-sz-n-900">
        {title}
      </b>
      {sub !== undefined && (
        <span className="text-[12px] leading-[1.6] text-sz-n-600">{sub}</span>
      )}
    </div>
  )
}

/**
 * 핵심 금액(시안 10 `.amt` · 09 `.rp .big`) — 라벨 12 · 금액 24/700 검정 · 아래 내역 줄.
 * 10은 위에 가는 줄이 있고 09는 없다(`divider={false}`).
 */
export function PanelAmount(props: {
  label: ReactNode
  amount: ReactNode
  sub?: ReactNode
  divider?: boolean
}) {
  const { label, amount, sub, divider = true } = props
  return (
    <div className={divider ? "mt-3.5 border-t border-sz-n-100 pt-3" : "mt-3"}>
      <div className="text-[12px] text-sz-n-600">{label}</div>
      <div className="mb-1 mt-0.5 text-[24px] font-bold leading-[1.6] tabular-nums text-sz-n-900">
        {amount}
      </div>
      {sub !== undefined && (
        <div className="text-[12px] leading-[1.6] text-sz-n-600 [&_b]:text-sz-n-900">
          {sub}
        </div>
      )}
    </div>
  )
}

export type PanelStepState =
  "done" | "current" | "todo" | "stopped" | "skipped" | "failed" | "warning"

/**
 * 진행 단계(시안 `.ck-steps`) — 완료 초록 점 · 현재 인디고(굵게) · 미진행 빈 원 ·
 * 멈춤(종료된 흐름의 마지막) 회색 점 · 건너뜀 취소선 · 실패 위험색 점(정산 지급 실패 `li.x`) ·
 * 경고색 점(내가 할 일이 기한을 넘김 — 정산 현금영수증 미제출 `li.w`).
 */
export function PanelSteps(props: {
  steps: { label: ReactNode; meta?: ReactNode; state: PanelStepState }[]
}) {
  return (
    <ol className="m-0 mt-3.5 flex list-none flex-col gap-0.5 p-0">
      {props.steps.map((step, index) => (
        <li
          key={index}
          aria-current={step.state === "current" ? "step" : undefined}
          className={cn(
            "relative flex justify-between py-1 pl-5 text-[12px] text-sz-n-500",
            "before:absolute before:left-0.5 before:top-2.5 before:size-3 before:rounded-full before:border-[1.5px] before:border-sz-n-300 before:bg-white",
            step.state === "done" &&
              "text-sz-n-700 before:border-sz-success-text before:bg-sz-success-text",
            step.state === "current" &&
              "font-semibold text-sz-accent-600 before:border-sz-accent-500 before:bg-sz-accent-500",
            step.state === "stopped" &&
              "text-sz-n-700 before:border-sz-n-400 before:bg-sz-n-400",
            step.state === "skipped" && "text-sz-n-400 line-through",
            step.state === "failed" &&
              "font-semibold text-sz-danger-text before:border-sz-danger-text before:bg-sz-danger-text",
            step.state === "warning" &&
              "font-semibold text-sz-warning-text before:border-sz-warning-text before:bg-sz-warning-text"
          )}
        >
          {step.label}
          {step.meta !== undefined && (
            <span
              className={cn(
                "text-[11px]",
                step.state === "warning" || step.state === "current"
                  ? "font-semibold"
                  : "font-normal"
              )}
            >
              {step.meta}
            </span>
          )}
        </li>
      ))}
    </ol>
  )
}

/** 행동 버튼 묶음(시안 `.ck-sbtn`) — 세로 · 간격 8 · 버튼은 `w-full`로 */
export function PanelActions(props: { children: ReactNode }) {
  return <div className="mt-3.5 flex flex-col gap-2">{props.children}</div>
}

/**
 * 가운데 회색 글자 버튼(시안 `.ck-rej`) — 「이 계약 거절하기」처럼 되돌리기 어려운 보조 행동.
 * 올리면 위험색 밑줄.
 */
export function PanelQuietAction(props: {
  children: ReactNode
  onClick: () => void
  disabled?: boolean
  title?: string
}) {
  return (
    <div className="flex justify-center">
      <button
        type="button"
        onClick={props.onClick}
        disabled={props.disabled}
        title={props.title}
        className="cursor-pointer py-1 text-[12px] text-sz-n-500 hover:text-sz-danger-text hover:underline disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:text-sz-n-500 disabled:hover:no-underline"
      >
        {props.children}
      </button>
    </div>
  )
}

/** 패널 맨 아래 작은 안내(시안 `.ck-fine`) */
export function PanelFine({ children }: { children: ReactNode }) {
  return (
    <p className="m-0 mt-2.5 text-[11px] leading-[1.6] text-sz-n-500">
      {children}
    </p>
  )
}

/** 이력(시안 `.ck-hist`) — 별도 패널 카드 · 최신이 위 */
export function PanelHistory(props: {
  items: { label: ReactNode; at: ReactNode }[]
  title?: ReactNode
}) {
  const { items, title = "이력" } = props
  if (items.length === 0) {
    return null
  }
  return (
    <PanelCard>
      <div className="pb-2 text-[11px] font-semibold tracking-[.2px] text-sz-n-500">
        {title}
      </div>
      <ul className="mx-0 mb-0 mt-2 list-none p-0">
        {items.map((item, index) => (
          <li
            key={index}
            className="flex justify-between gap-3 border-b border-sz-n-100 py-1.5 text-[12px] last:border-b-0"
          >
            <b className="font-medium break-keep text-sz-n-900">{item.label}</b>
            <span className="shrink-0 whitespace-nowrap tabular-nums text-sz-n-500">
              {item.at}
            </span>
          </li>
        ))}
      </ul>
    </PanelCard>
  )
}
