import { cn } from "@/lib/utils"

/** 이름 앞 작은 태그 — 운영팀 「운영」(회색) · 정산 조정 이슈 「이슈」(노랑) · 시안 04 `.optg` */
export default function NameTag(props: {
  tone: "neutral" | "warning"
  children: string
}) {
  return (
    <span
      className={cn(
        "mr-1.5 inline-flex h-[18px] items-center rounded-[4px] px-1.5 align-[1px] text-[10px] font-semibold",
        props.tone === "warning"
          ? "bg-sz-warning-bg text-sz-warning-text"
          : "bg-sz-n-100 text-sz-n-600"
      )}
    >
      {props.children}
    </span>
  )
}
