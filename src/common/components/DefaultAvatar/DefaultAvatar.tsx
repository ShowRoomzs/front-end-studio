import { cn } from "@/lib/utils"

/**
 * 기본 프로필 그림 — 회색 원 + 사람 모양(1220 Z-1 · 시안 11 rev.3 · DS v1.4 탑바 `.pf .av`).
 * 소비자 앱 `profile-default.png`와 같은 모양이다. 쇼룸(인플루언서) 이미지가 없을 때 어디서나 이걸 쓴다.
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
      className={cn("shrink-0 rounded-full bg-sz-n-200", className)}
    >
      <circle cx="14" cy="11" r="5" fill="#B8BBC4" />
      <path d="M4 26c1.5-5 5.5-7.5 10-7.5S22.5 21 24 26" fill="#B8BBC4" />
    </svg>
  )
}
