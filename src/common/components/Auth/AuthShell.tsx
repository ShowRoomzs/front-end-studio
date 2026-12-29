import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import { Wordmark } from "@/common/components/Auth/Wordmark"

type AuthShellProps = {
  /**
   * auth = 로그인(01) — 흰 바탕 · 화면 가운데 · 400px · 카드 없음
   * form = 신청(01b) · 온보딩(02) — 연회색 바탕에 흰 카드 하나(520px · 모서리 12 · 여백 32)
   *
   * 휴대폰 폭(제안 초대 01m)에서는 카드 테두리 · 안쪽 여백 없이 흰 화면에 바로 놓는다.
   */
  variant: "auth" | "form"
  /** 워드마크 아래 서피스 캡션 (예: "쇼룸 스튜디오") */
  subtitle?: string
  children: ReactNode
}

export function AuthShell({ variant, subtitle, children }: AuthShellProps) {
  const isAuth = variant === "auth"

  return (
    <div
      className={cn(
        "flex min-h-screen w-full justify-center",
        isAuth
          ? "items-center bg-white px-4"
          : "items-start bg-white px-6 sm:bg-sz-n-50 sm:px-4"
      )}
    >
      <div
        className={cn(
          "w-full",
          isAuth ? "max-w-[400px] pt-6 pb-5" : "max-w-[520px] py-8 sm:py-16"
        )}
      >
        <div className={cn("text-center", isAuth ? "mb-6" : "mb-7")}>
          {isAuth ? (
            <Wordmark width={186.3} height={20} className="mx-auto" />
          ) : (
            <Wordmark width={150} height={16} className="mx-auto" />
          )}
          {subtitle && (
            <p className="mt-2 text-[12px] text-sz-n-500">{subtitle}</p>
          )}
        </div>
        {isAuth ? (
          children
        ) : (
          <div className="bg-white sm:rounded-[12px] sm:border sm:border-sz-n-200 sm:p-8">
            {children}
          </div>
        )}
      </div>
    </div>
  )
}

/** 시안 `.h` · `.lead` — 카드 안 제목(22px)과 설명(14px). 설명이 없으면 아래 간격이 24px */
export function AuthHeading(props: { title: ReactNode; lead?: ReactNode }) {
  const { title, lead } = props
  return (
    <>
      <h1
        className={cn(
          "text-[22px] leading-[1.35] font-bold tracking-[-0.3px] text-sz-n-900",
          lead ? "mb-2" : "mb-6"
        )}
      >
        {title}
      </h1>
      {lead && (
        <p className="mb-6 text-[14px] leading-[1.65] break-keep text-sz-n-600">
          {lead}
        </p>
      )}
    </>
  )
}

/** 시안 `.acts` — 카드 아래 버튼 줄. 보조 버튼은 112px, 주 버튼이 나머지를 채운다 */
export function AuthActions({ children }: { children: ReactNode }) {
  return <div className="mt-7 flex gap-2">{children}</div>
}
