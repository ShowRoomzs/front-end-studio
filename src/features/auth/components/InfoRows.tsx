import { cn } from "@/lib/utils"

/** 시안 01b `.info` · `.kv-r` — 연회색 상자 안 이름 · 값 줄(본인 인증으로 확인하는 것 · 신청 완료) */
export function InfoRows({
  rows,
  className,
}: {
  rows: Array<{ label: string; value: string }>
  className?: string
}) {
  return (
    <div
      className={cn(
        "rounded-[8px] bg-sz-n-50 px-[18px] py-1.5 text-left",
        className
      )}
    >
      {rows.map(row => (
        <div
          key={row.label}
          className="flex justify-between gap-3 border-b border-sz-n-200 py-[13px] text-[14px] last:border-b-0"
        >
          <span className="shrink-0 text-sz-n-600">{row.label}</span>
          <span className="min-w-0 text-right font-medium break-all text-sz-n-900">
            {row.value}
          </span>
        </div>
      ))}
    </div>
  )
}
