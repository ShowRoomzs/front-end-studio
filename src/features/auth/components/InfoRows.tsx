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
        // 01m — 테두리 카드 · 이름 92px + 값
        "group-data-mobile/auth:rounded-[12px] group-data-mobile/auth:border group-data-mobile/auth:border-sz-n-200 group-data-mobile/auth:bg-white group-data-mobile/auth:px-4 group-data-mobile/auth:py-1.5",
        className
      )}
    >
      {rows.map(row => (
        <div
          key={row.label}
          className="flex justify-between gap-3 border-b border-sz-n-200 py-[13px] text-[14px] last:border-b-0 group-data-mobile/auth:justify-start group-data-mobile/auth:gap-2.5 group-data-mobile/auth:border-0 group-data-mobile/auth:py-[5.5px] group-data-mobile/auth:text-[13px]"
        >
          <span className="shrink-0 text-sz-n-600 group-data-mobile/auth:w-[92px] group-data-mobile/auth:text-sz-n-500">
            {row.label}
          </span>
          <span className="min-w-0 text-right font-medium break-all text-sz-n-900 group-data-mobile/auth:text-left">
            {row.value}
          </span>
        </div>
      ))}
    </div>
  )
}
