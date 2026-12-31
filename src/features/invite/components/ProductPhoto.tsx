import { useState } from "react"

import { cn } from "@/lib/utils"

/** 상품 사진 — 없거나 못 불러오면 회색 칸 */
export function ProductPhoto(props: {
  url: string | null
  alt?: string
  className?: string
}) {
  const { url, alt = "", className } = props
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  if (!url || failedUrl === url) {
    return <span aria-hidden className={cn("block bg-sz-n-200", className)} />
  }
  return (
    <img
      src={url}
      alt={alt}
      onError={() => setFailedUrl(url)}
      className={cn("object-cover", className)}
    />
  )
}
