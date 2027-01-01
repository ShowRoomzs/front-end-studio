import { cn } from "@/lib/utils"

type StepperProps = {
  steps: string[]
  /** 현재 진행 중 단계(0-based). 이보다 앞 단계는 done. */
  current: number
}

/** 시안 01b `.steps` — 막대 + 아래 단계 이름. 지난 단계와 지금 단계의 막대가 인디고다. */
export function Stepper({ steps, current }: StepperProps) {
  return (
    <ol className="mb-8 grid auto-cols-fr grid-flow-col gap-1.5 text-[12px] group-data-mobile/auth:mt-1 group-data-mobile/auth:mb-3.5 group-data-mobile/auth:text-[11px]">
      {steps.map((label, i) => (
        <li
          key={label}
          aria-current={i === current ? "step" : undefined}
          className={cn(
            // 01m은 지난 단계와 지금 단계의 이름이 같은 검정이다
            i <= current &&
              "group-data-mobile/auth:font-semibold group-data-mobile/auth:text-sz-n-900",
            i < current && "text-sz-n-600",
            i === current && "font-semibold text-sz-accent-500",
            i > current && "text-sz-n-500"
          )}
        >
          <span
            aria-hidden
            className={cn(
              "mb-2 block h-1 rounded-[2px] group-data-mobile/auth:mb-1.5 group-data-mobile/auth:h-[3px]",
              i <= current ? "bg-sz-accent-500" : "bg-sz-n-200"
            )}
          />
          {label}
        </li>
      ))}
    </ol>
  )
}
