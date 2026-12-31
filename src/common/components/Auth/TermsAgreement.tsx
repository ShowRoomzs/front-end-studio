import { Checkbox } from "@/components/ui/checkbox"
import { cn } from "@/lib/utils"

export type Term = {
  key: string
  label: string
  /** false면 `(선택)` 회색 표기. 기본 true. */
  required?: boolean
  /** "보기" 클릭 시 약관 원문 모달을 연다 */
  onView?: () => void
}

/** 동의 항목이 아니라 고지(보기)만 하는 행 — 개인정보처리방침이 여기 해당한다. */
export type TermNotice = {
  key: string
  label: string
  onView?: () => void
}

type TermsAgreementProps = {
  terms: Term[]
  /** 체크박스 없는 고지 행  */
  notices?: TermNotice[]
  /** 「전체 동의」 줄을 두지 않는다(01m I6) */
  hideAll?: boolean
  checked: Record<string, boolean>
  onChange: (next: Record<string, boolean>) => void
}

/**
 * 시안 01b `.tl` — 전체 동의(연회색 줄) + 약관 줄(필수/선택) + 고지 줄.
 *
 * 필수 약관 미동의 시 **에러 문구를 노출하지 않는다** — 버튼 비활성만으로 표현하는 것이
 * 확정 원칙이다(기능요구사항 §8-3, 파트너센터 §4-5와 동일).
 */
export function TermsAgreement({
  terms,
  notices,
  hideAll = false,
  checked,
  onChange,
}: TermsAgreementProps) {
  const allChecked = terms.length > 0 && terms.every(t => checked[t.key])

  const toggleAll = () => {
    const next: Record<string, boolean> = {}
    terms.forEach(t => {
      next[t.key] = !allChecked
    })
    onChange(next)
  }
  const toggleOne = (key: string) =>
    onChange({ ...checked, [key]: !checked[key] })

  return (
    <div className="mt-1 text-[14px] text-sz-n-900 group-data-mobile/auth:mt-3 group-data-mobile/auth:text-[13.5px] group-data-mobile/auth:[&_[data-slot=checkbox]]:size-5 group-data-mobile/auth:[&_[data-slot=checkbox]_svg]:size-[14px]">
      {!hideAll && (
        <label className="mb-1.5 flex min-h-12 cursor-pointer items-center gap-2.5 rounded-[8px] bg-sz-n-50 px-3.5 font-semibold group-data-mobile/auth:mb-0 group-data-mobile/auth:min-h-[46px] group-data-mobile/auth:rounded-none group-data-mobile/auth:border-b group-data-mobile/auth:border-sz-n-200 group-data-mobile/auth:bg-transparent group-data-mobile/auth:px-0 group-data-mobile/auth:text-[14px]">
          <Checkbox checked={allChecked} onCheckedChange={toggleAll} />
          전체 동의
        </label>
      )}

      {terms.map(t => {
        const required = t.required !== false
        return (
          <div
            key={t.key}
            className="flex min-h-10 items-center gap-2.5 px-3.5 py-1 group-data-mobile/auth:min-h-[42px] group-data-mobile/auth:px-0"
          >
            <label className="flex min-w-0 cursor-pointer items-center gap-2.5 break-keep">
              <Checkbox
                checked={!!checked[t.key]}
                onCheckedChange={() => toggleOne(t.key)}
              />
              <span>
                {t.label}
                <small
                  className={cn(
                    "ml-1 text-[12px]",
                    required ? "text-sz-accent-500" : "text-sz-n-500"
                  )}
                >
                  {required ? "(필수)" : "(선택)"}
                </small>
              </span>
            </label>
            {t.onView && <ViewButton label={t.label} onClick={t.onView} />}
          </div>
        )
      })}

      {notices?.map(n => (
        <div
          key={n.key}
          className="flex min-h-10 items-center gap-2.5 px-3.5 py-1 group-data-mobile/auth:min-h-[42px] group-data-mobile/auth:px-0"
        >
          <span>{n.label}</span>
          {n.onView && <ViewButton label={n.label} onClick={n.onView} />}
        </div>
      ))}
    </div>
  )
}

function ViewButton(props: { label: string; onClick: () => void }) {
  const { label, onClick } = props
  return (
    <button
      type="button"
      aria-label={`${label} 보기`}
      onClick={onClick}
      className="ml-auto shrink-0 text-[12px] whitespace-nowrap text-sz-n-500 underline underline-offset-[3px] hover:text-sz-n-700"
    >
      보기
    </button>
  )
}
