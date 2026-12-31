import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"
import { Loader2 } from "lucide-react"

const buttonVariants = cva(
  "inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-[6px] text-[12px] font-medium transition-all disabled:pointer-events-none disabled:border disabled:border-sz-n-200 disabled:bg-sz-n-100 disabled:text-sz-n-400 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 aria-invalid:border-destructive",
  {
    variants: {
      variant: {
        /*
          디자인시스템 `.btn-primary` / `.btn-secondary` / `.btn-danger-solid`.
          shadcn 기본 토큰(--accent/--border/--destructive)은 --sz-*와 별개
          (회색 oklch·다른 빨강)라 실제 색이 어긋난다. 제네릭 토큰으로 되돌리지 말 것.
          크기도 디자인시스템 `button`(12px/500 · 모서리 6px · 패딩 7/14 ≒ 32px)에 맞춘다.
          lg는 좌우만 넓다 — 쓰는 곳에서 className으로 덮어쓰지 않는다.
        */
        default: "bg-sz-accent-500 text-white hover:bg-sz-accent-600",
        destructive: "bg-sz-danger-text text-white hover:bg-[#8f2828]",
        outline:
          "border border-sz-n-300 bg-white text-sz-n-900 hover:bg-sz-n-100",
        // 시안 08 `.btn-quiet` — 흰 바탕 + 빨간 글자(카드 안 [삭제]). 확인 창의 마지막 버튼만 destructive
        quiet:
          "border border-sz-n-300 bg-white text-sz-danger-text hover:bg-sz-danger-bg",
        ghost: "bg-transparent text-sz-n-600 hover:bg-sz-n-100",
        link: "text-sz-accent-600 underline-offset-4 hover:underline",
      },
      size: {
        default: "h-8 px-3.5 has-[>svg]:px-3",
        sm: "h-8 px-3.5 has-[>svg]:px-3",
        lg: "h-8 px-5 has-[>svg]:px-4",
        icon: "size-9",
        "icon-sm": "size-8",
        "icon-lg": "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  isLoading = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
    isLoading?: boolean
  }) {
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      disabled={isLoading || props.disabled}
      {...props}
    >
      {isLoading && <Loader2 className="animate-spin" />}
      {props.children}
    </Comp>
  )
}

export { Button }
