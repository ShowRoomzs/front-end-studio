import StatusBadge from "@/common/components/StatusBadge/StatusBadge"
import { FORM_SELECT_CHEVRON_STYLE } from "@/features/contracts/constants/params"
import { toneToVariant } from "@/features/contracts/utils/statusBadge"
import type { GroupBuyTone } from "@/features/groupBuy/types"
import { cn } from "@/lib/utils"
import { X } from "lucide-react"
import {
  useCallback,
  useEffect,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react"

/*
  시안 ui-studio-07 공구 관리의 원자 조각 — 배지 · 모달(C1~C7 · 정산 조정 요청 모달도 쓴다).
  상세 카드 · 패널은 공용 K3(DetailLayout)를 쓰고, 공구에만 있는 표 · 체크 목록은 StudioCards에 둔다.
*/

/** 시안 본문 강조 `<b>` — 600(preflight의 bolder가 아니다) */
export function B(props: { children: ReactNode; className?: string }) {
  return (
    <b className={cn("font-semibold", props.className)}>{props.children}</b>
  )
}

export function GbBadge(props: { tone: GroupBuyTone; children: ReactNode }) {
  return (
    <StatusBadge variant={toneToVariant(props.tone)}>
      {props.children}
    </StatusBadge>
  )
}

// ── 모달(.modal) ─────────────────────────────────────

/**
 * 시안 `.modal` 셸 — 헤더 14px/20px · 본문 20px · 푸터 12px/20px.
 * 공용 ModalShell은 22px 규격(계약 작성 폼 기준)이라 이 화면의 모달과 어긋난다.
 */
export function GbModal(props: {
  title: string
  /** 제목 크기 — 기본 13px(07) · `lg` 16px(10 C1) */
  titleSize?: "md" | "lg"
  width?: number
  onClose: () => void
  footer: ReactNode
  children: ReactNode
}) {
  const {
    title,
    titleSize = "md",
    width = 480,
    onClose,
    footer,
    children,
  } = props

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault()
        onClose()
      }
    },
    [onClose]
  )

  useEffect(() => {
    document.addEventListener("keydown", handleKeyDown)
    document.body.style.overflow = "hidden"
    return () => {
      document.removeEventListener("keydown", handleKeyDown)
      document.body.style.overflow = "unset"
    }
  }, [handleKeyDown])

  return (
    // 바깥 클릭으로 닫지 않는다 — 입력한 사유가 빗나간 클릭 한 번에 날아가면 안 된다
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(26,27,31,0.45)]">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="flex max-h-[90vh] flex-col overflow-hidden rounded-[12px] bg-white shadow-[0_8px_24px_rgba(26,27,31,0.12),0_2px_6px_rgba(26,27,31,0.08)]"
        style={{ width }}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-sz-n-200 px-5 py-3.5">
          <h2
            className={cn(
              "font-semibold text-sz-n-900",
              titleSize === "lg" ? "text-[16px]" : "text-[13px]"
            )}
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="text-sz-n-400 hover:text-sz-n-600"
          >
            <X className="size-3.5" aria-hidden />
          </button>
        </div>
        <div className="min-h-0 overflow-y-auto p-5 text-[12px] leading-[1.7] text-sz-n-700">
          {children}
        </div>
        <div className="flex shrink-0 justify-end gap-2 border-t border-sz-n-200 px-5 py-3">
          {footer}
        </div>
      </div>
    </div>
  )
}

/** 시안 `.msum` — 모달 상단 요약 */
export function MSum(props: { children: ReactNode }) {
  return (
    <div className="mb-4 rounded-[6px] border border-sz-n-200 bg-sz-n-50 px-3 py-[2px]">
      {props.children}
    </div>
  )
}

export function MSumRow(props: { label: string; children: ReactNode }) {
  return (
    <div className="flex gap-[14px] border-b border-sz-n-200 py-2 text-[12px] last:border-b-0">
      <div className="w-[96px] shrink-0 text-sz-n-500">{props.label}</div>
      <div className="flex-1 leading-[1.6] text-sz-n-700 tabular-nums">
        {props.children}
      </div>
    </div>
  )
}

/** 시안 `.mlabel` — 첫 필드는 위 여백 없음 */
export function MLabel(props: {
  children: ReactNode
  required?: boolean
  optional?: boolean
  first?: boolean
}) {
  const { children, required = false, optional = false, first = false } = props
  return (
    <label
      className={cn(
        "mb-1 block text-[12px] font-medium text-sz-n-600",
        first ? "mt-0" : "mt-4"
      )}
    >
      {children}
      {required && <span className="ml-0.5 text-sz-danger-text">*</span>}
      {optional && <span className="ml-1 font-normal text-sz-n-400">선택</span>}
    </label>
  )
}

export function MHint(props: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("mt-1.5 text-[11px] text-sz-n-500", props.className)}>
      {props.children}
    </div>
  )
}

/** 시안 `.mwarn` — 기본은 무채색 고지, danger는 미이행 제출(C7) 전용 붉은 테두리 */
export function MWarn(props: { children: ReactNode; danger?: boolean }) {
  return (
    <div
      className={cn(
        "mt-4 flex gap-2 rounded-[6px] border px-[13px] py-[11px] text-[11px] leading-[1.7] text-sz-n-700",
        props.danger
          ? "border-sz-danger-text bg-[#FFFAFA]"
          : "border-sz-n-200 bg-sz-n-50"
      )}
    >
      <div>{props.children}</div>
    </div>
  )
}

const MFIELD_BASE =
  "w-full rounded-[6px] border border-sz-n-300 bg-white px-2.5 py-1.5 text-[13px] text-sz-n-900 outline-none placeholder:text-sz-n-400 focus:border-sz-accent-500 focus:ring-[3px] focus:ring-sz-accent-50"

/** 디자인 시스템 셀렉트 — 32px */
export function MSelect(props: SelectHTMLAttributes<HTMLSelectElement>) {
  const { className, style, ...rest } = props
  return (
    <select
      {...rest}
      style={{ ...FORM_SELECT_CHEVRON_STYLE, ...style }}
      className={cn(
        MFIELD_BASE,
        "h-8 cursor-pointer appearance-none pr-8",
        className
      )}
    />
  )
}

/** 시안 `.mta` — 76px */
export function MTextarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const { className, ...rest } = props
  return (
    <textarea
      {...rest}
      className={cn(
        MFIELD_BASE,
        "block min-h-[76px] resize-y leading-[1.6]",
        className
      )}
    />
  )
}
