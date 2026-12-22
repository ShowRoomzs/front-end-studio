import { cn } from "@/lib/utils"
import { useState } from "react"

/**
 * 브랜드 프로필 이미지 32px 원(DS v1.4 「이미지 자리」 · 12.15 브랜드 프로필 추가) — 연결·소통 목록 · 대화 머리 · 요청 상세 머리.
 * 이미지가 없거나 못 읽으면 회색 원 + 가게 모양 선 그림(1220 §1 기본 프로필 그림 · 파트너센터 기본정보 4-P2와 같은 모양).
 * 운영팀 채널은 아바타 대신 「운영」 태그라 여기서 다루지 않는다.
 */
export default function BrandAvatar(props: {
  imageUrl: string | null | undefined
  name: string
  className?: string
}) {
  const { imageUrl, name, className } = props
  const [failed, setFailed] = useState(false)
  const showImage = Boolean(imageUrl) && !failed

  return (
    <span
      className={cn(
        "flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-sz-n-100 text-sz-n-400",
        className
      )}
    >
      {showImage ? (
        <img
          src={imageUrl!}
          alt={`${name} 프로필`}
          className="size-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <svg
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4 9.5 5.2 5h13.6L20 9.5" />
          <path d="M4 9.5a2.67 2.67 0 0 0 5.33 0 2.67 2.67 0 0 0 5.34 0 2.67 2.67 0 0 0 5.33 0" />
          <path d="M5.5 11.8V19h13v-7.2" />
          <path d="M10 19v-4h4v4" />
        </svg>
      )}
    </span>
  )
}
