import { ChevronRight } from "lucide-react"

import { INFLUENCER_LANDING_URL } from "@/common/constants/links"
import { cn } from "@/lib/utils"

/**
 * 「쇼룸 스튜디오 알아보기 ›」(01 A · 01m I2 · AK-100) — 로그인 버튼과 헷갈리지 않게 버튼이 아닌 글자로 두고,
 * 하던 화면이 그대로 남도록 소개 페이지를 새 탭으로 연다.
 */
export function StudioIntroLink({ className }: { className?: string }) {
  return (
    <a
      href={INFLUENCER_LANDING_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "mx-auto flex h-11 w-max items-center justify-center gap-0.5 px-3 text-[14px] font-semibold text-sz-n-900 hover:underline",
        className
      )}
    >
      쇼룸 스튜디오 알아보기
      <ChevronRight className="size-4" aria-hidden />
    </a>
  )
}
