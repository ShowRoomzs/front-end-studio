import { formatDateOnly, parseServerDateTime } from "@/common/utils/formatDate"
import type { BrandHistory } from "@/features/connections/services/brandInfoService"
import type { ThreadHeaderResponse } from "@/features/connections/services/threadService"
import { cn } from "@/lib/utils"
import { useEffect, useRef, useState, type ReactNode } from "react"

interface BrandMenuProps {
  brandName: string
  /** 대화 헤더 API의 브랜드 정보 — 아직 못 읽었거나 실패하면 null */
  brand: NonNullable<ThreadHeaderResponse["brand"]> | null
  isBrandLoading: boolean
  /** 브랜드 활동 이력 — 서버 API가 없어 배포본은 null(「준비 중」) */
  history: BrandHistory | null
  isHistoryLoading: boolean
}

function countText(count: number, unit = "건") {
  return count > 0 ? `${count}${unit}` : "없음"
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2.5 border-b border-sz-n-100 py-[7px] text-[12px] last:border-b-0">
      <span className="text-sz-n-600">{label}</span>
      <b className="font-medium text-sz-n-900">{value}</b>
    </div>
  )
}

function Placeholder({ children }: { children: ReactNode }) {
  return (
    <p className="py-[7px] text-[12px] leading-relaxed text-sz-n-500">
      {children}
    </p>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h4 className="mb-1.5 text-[11px] font-semibold text-sz-n-500">
        {title}
      </h4>
      {children}
    </div>
  )
}

/**
 * 대화 헤더 브랜드명 ▾ + 드롭다운(시안 04 S1 `.bn` · S1a `.bdd`).
 *
 * 브랜드 정보(상호 · 연결일)와 브랜드 활동 이력 6개 지표만 — 금액은 보이지 않는다. 연결 해제 · 계약 전체 링크는
 * 개편에서 뺐다(개편정리 4장). 바깥 클릭 · Esc로 닫힌다. 브랜드 정보는 대화 헤더 API에서 오고,
 * 활동 이력은 서버 API가 없어(공개 근거 확인 전) 배포본은 「준비 중」 한 줄이다.
 */
export default function BrandMenu(props: BrandMenuProps) {
  const { brandName, brand, isBrandLoading, history, isHistoryLoading } = props
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return

    const handlePointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      setOpen(false)
      triggerRef.current?.focus()
    }
    document.addEventListener("pointerdown", handlePointer)
    document.addEventListener("keydown", handleKey)
    return () => {
      document.removeEventListener("pointerdown", handlePointer)
      document.removeEventListener("keydown", handleKey)
    }
  }, [open])

  return (
    <div ref={rootRef} className="min-w-0">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(current => !current)}
        className={cn(
          "-ml-1.5 inline-flex max-w-full cursor-pointer items-center gap-1.5 rounded-[6px] px-1.5 py-[3px] text-sz-n-500 hover:bg-sz-n-100",
          open && "bg-sz-n-100"
        )}
      >
        <span className="truncate text-[13px] font-semibold text-sz-n-900">
          {brandName}
        </span>
        <svg
          width="12"
          height="12"
          viewBox="0 0 16 16"
          aria-hidden="true"
          className="shrink-0"
        >
          <path
            d="M4 6l4 4 4-4"
            stroke="currentColor"
            strokeWidth="1.6"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={`${brandName} 정보`}
          className="absolute top-[58px] left-3.5 z-10 flex w-[320px] flex-col gap-3 rounded-lg border border-sz-n-200 bg-white px-4 py-3.5 shadow-[0_8px_24px_rgba(26,27,31,0.12)]"
        >
          <Section title="브랜드 정보">
            {brand ? (
              <>
                <Row label="상호" value={brand.companyName} />
                <Row
                  label="연결일"
                  value={
                    brand.connectedAt ? formatDateOnly(brand.connectedAt) : "-"
                  }
                />
              </>
            ) : (
              <Placeholder>
                {isBrandLoading
                  ? "불러오는 중…"
                  : "브랜드 정보를 불러오지 못했어요"}
              </Placeholder>
            )}
          </Section>
          <Section title="브랜드 활동 이력">
            {history ? (
              <>
                <Row
                  label="입점"
                  value={parseServerDateTime(history.joinedAt).format(
                    "YYYY.MM"
                  )}
                />
                <Row label="진행한 공구" value={`${history.groupBuyCount}건`} />
                <Row
                  label="정산 지급 지연"
                  value={countText(history.payoutDelayCount)}
                />
                <Row
                  label="정산 조정 협의"
                  value={
                    history.adjustment.count > 0
                      ? [
                          `${history.adjustment.count}건`,
                          history.adjustment.lastResult,
                        ]
                          .filter(Boolean)
                          .join(" · ")
                      : "없음"
                  }
                />
                <Row
                  label="운영팀 중재 이슈"
                  value={countText(history.mediationCount)}
                />
                <Row
                  label="공구 중단 이력"
                  value={countText(history.suspensionCount)}
                />
              </>
            ) : (
              <Placeholder>
                {isHistoryLoading ? "불러오는 중…" : "준비 중이에요"}
              </Placeholder>
            )}
          </Section>
        </div>
      )}
    </div>
  )
}
