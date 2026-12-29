import { cn } from "@/lib/utils"
import { useState } from "react"

/**
 * 브랜드 프로필 이미지(원) — 사진이 없거나 못 불러오면 회색 원 + 가게 그림(AK-62 · 전달본 `기본_프로필/브랜드_가게.svg`).
 * 테두리와 글자는 없고 크기는 사진이 있을 때와 같다. 기본 32px, 다른 크기는 `className`(size-9 …)으로 준다.
 * 운영팀 채널은 아바타 대신 「운영」 태그라 여기서 다루지 않는다.
 */
export default function BrandAvatar(props: {
  imageUrl: string | null | undefined
  /** 이름이 바로 옆에 있어 읽어 줄 필요가 없으면 비운다 */
  name?: string
  className?: string
}) {
  const { imageUrl, name, className } = props
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const size = cn("size-8 shrink-0 rounded-full", className)

  if (imageUrl && failedUrl !== imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={name ? `${name} 프로필` : ""}
        className={cn(size, "object-cover")}
        onError={() => setFailedUrl(imageUrl)}
      />
    )
  }
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={size}>
      <circle cx="14" cy="14" r="14" fill="#E4E5E9" />
      <path
        fill="#A8ACB4"
        transform="translate(14 14) scale(.01692) translate(-480 487.5)"
        d="M179-120q-24 0-42-18t-18-42v-339q-28-24-37-59t2-70l43-135q8-27 28-42t46-15h553q28 0 49 15.5t29 41.5l44 135q11 35 1.5 70T840-519v339q0 24-18 42t-42 18H179Zm391-430q29 0 49-19t16-46l-25-165H510v165q0 26 17 45.5t43 19.5Zm-187 0q28 0 47.5-19t19.5-46v-165H350l-25 165q-4 26 14 45.5t44 19.5Zm-182 0q24 0 41.5-16.5T263-607l26-173H189l-46 146q-10 31 8 57.5t50 26.5Zm557 0q32 0 50.5-26t8.5-58l-46-146H671l26 173q3 24 20.5 40.5T758-550Z"
      />
    </svg>
  )
}
