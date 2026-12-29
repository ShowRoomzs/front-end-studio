import { Checkbox } from "@/components/ui/checkbox"

/**
 * 시안 01b `.ck` — 클릭 가능한 단일 확인 체크박스.
 *
 * §7-1: 정적 이미지가 아니다. 체크하면 즉시 [다음] 버튼이 활성화돼야 한다.
 * 미체크 상태에서 에러 문구는 띄우지 않는다 — 버튼 비활성만으로 표현(§8-1).
 */
export function ConfirmCheckRow({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
}) {
  return (
    <div
      role="checkbox"
      aria-checked={checked}
      tabIndex={0}
      onClick={() => onChange(!checked)}
      onKeyDown={e => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault()
          onChange(!checked)
        }
      }}
      className="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-[8px] bg-sz-n-50 px-3.5 py-2"
    >
      <Checkbox checked={checked} tabIndex={-1} aria-hidden />
      <span className="text-[14px] leading-[1.5] font-medium break-keep text-sz-n-900">
        {label}
      </span>
    </div>
  )
}
