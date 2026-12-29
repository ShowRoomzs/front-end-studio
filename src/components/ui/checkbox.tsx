import * as React from "react"
import * as CheckboxPrimitive from "@radix-ui/react-checkbox"
import { CheckIcon } from "lucide-react"

import { cn } from "@/lib/utils"

/** 신청 화면 체크 칸 — 시안 01b `.cb`(18px · radius 5px · border 1.5px n-300 · 체크 = 인디고) */
function Checkbox({
  className,
  ...props
}: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        "peer size-[18px] shrink-0 rounded-[5px] border-[1.5px] border-sz-n-300 bg-white",
        "data-[state=checked]:border-sz-auth-action data-[state=checked]:bg-sz-auth-action data-[state=checked]:text-white",
        "outline-none transition-all focus-visible:ring-[3px] focus-visible:ring-sz-accent-50",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="grid place-content-center text-current transition-none"
      >
        <CheckIcon className="size-[11px]" strokeWidth={3} />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }
