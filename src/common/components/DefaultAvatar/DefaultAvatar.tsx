import { cn } from "@/lib/utils"

/**
 * 기본 프로필 그림 — 회색 원 + 사람 모양(AK-62 · 전달본 `기본_프로필/인플루언서_사람.svg`).
 * 쇼룸(인플루언서) 이미지가 없을 때 어디서나 이걸 쓴다.
 * 예외: 쇼룸 관리 편집 칸(AvatarUploader)은 눌러서 올리는 빈 원 그대로다.
 *
 * 크기는 `className`(size-7 · size-10 …)으로 준다 — 그림은 원에 맞춰 늘어난다.
 */
export default function DefaultAvatar(props: {
  className?: string
  label?: string
}) {
  const { className, label = "프로필 사진" } = props
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox="0 0 28 28"
      className={cn("shrink-0 rounded-full", className)}
    >
      <circle cx="14" cy="14" r="14" fill="#E4E5E9" />
      <circle cx="14" cy="11.2" r="4.6" fill="#A8ACB4" />
      <path
        d="M4.6 28c0-6.2 4.2-10 9.4-10s9.4 3.8 9.4 10z"
        fill="#A8ACB4"
        clipPath="circle(14px at 14px 14px)"
      />
    </svg>
  )
}
