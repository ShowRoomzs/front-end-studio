import { Button } from "@/components/ui/button"
import {
  GUIDE_CONTENT,
  type GuideMenuKey,
} from "@/features/guide/constants/guideContent"
import { cn } from "@/lib/utils"
import { useCallback, useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"

/** 사진은 해시 붙은 파일로 나간다 — 화면이 바뀌어 사진을 다시 찍으면 캐시가 알아서 갈린다 */
const IMAGE_URLS = import.meta.glob<string>("../assets/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
})

function imageUrl(file: string) {
  return IMAGE_URLS[`../assets/${file}`]
}

/**
 * 메뉴별 사용 가이드 모달 — 시안 ui-studio-15 rev.6 `.ug`(파트너센터 21과 같은 모양).
 *
 * 980 × 500 · 왼쪽 640 = 실제 화면 사진(설명하는 곳에 파란 테두리) / 오른쪽 = 「N / 전체」 · 제목 · 설명 ·
 * 아래 점 + [이전] [다음](마지막 장은 [닫기]). 사진과 글은 장 번호 하나로 함께 바뀌고 ← → 키 · 점으로도 옮긴다.
 * 장이 10개를 넘으면 점 사이를 4px로 좁힌다. 자동으로 띄우지 않고 봤는지도 남기지 않는다.
 *
 * 바깥 클릭으로는 닫지 않는다(ModalShell과 같은 관례) — ✕ · [닫기] · Esc로 닫는다.
 */
export default function GuideModal(props: {
  menu: GuideMenuKey
  onClose: () => void
}) {
  const { menu, onClose } = props
  const guide = GUIDE_CONTENT[menu]
  const total = guide.steps.length
  const [index, setIndex] = useState(0)
  const dialogRef = useRef<HTMLDivElement>(null)

  const go = useCallback(
    (next: number) => setIndex(Math.max(0, Math.min(total - 1, next))),
    [total]
  )
  const isLast = index === total - 1

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault()
        onClose()
      } else if (event.key === "ArrowRight") {
        setIndex(current => Math.min(total - 1, current + 1))
      } else if (event.key === "ArrowLeft") {
        setIndex(current => Math.max(0, current - 1))
      }
    }
    document.addEventListener("keydown", handleKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    dialogRef.current?.focus()
    return () => {
      document.removeEventListener("keydown", handleKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [onClose, total])

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(26,27,31,0.45)]">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={guide.title}
        tabIndex={-1}
        className="flex h-[500px] w-[980px] overflow-hidden rounded-[12px] bg-white text-left shadow-[0_16px_48px_rgba(26,27,31,0.22)] outline-none"
      >
        {/* 왼쪽 — 사진(비율 고정 780:546) */}
        <div className="flex w-[640px] flex-none items-center bg-sz-n-100 p-6">
          <div className="relative aspect-[780/546] w-full overflow-hidden rounded-[8px] border border-sz-n-200 bg-white">
            {guide.steps.map((step, i) => (
              <div
                key={step.image}
                aria-hidden={i !== index}
                className={cn(
                  "absolute inset-0 transition-opacity duration-[180ms]",
                  i === index ? "opacity-100" : "opacity-0"
                )}
              >
                <img
                  src={imageUrl(step.image)}
                  alt={`${guide.name} 화면 ${i + 1}`}
                  width={1184}
                  height={829}
                  decoding="async"
                  className="block size-full"
                />
                {step.boxes.map(([left, top, width, height]) => (
                  <i
                    key={`${left}-${top}`}
                    className="absolute rounded-[6px] border-2 border-sz-accent-500 shadow-[0_0_0_4px_rgba(59,91,219,0.16)]"
                    style={{
                      left: `${left}%`,
                      top: `${top}%`,
                      width: `${width}%`,
                      height: `${height}%`,
                    }}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* 오른쪽 — 머리 · 장 글 · 점 + 버튼 */}
        <div className="flex min-w-0 flex-1 flex-col px-6 py-5">
          <div className="flex items-center justify-between text-[12px] text-sz-n-500">
            <span>{guide.title}</span>
            <button
              type="button"
              aria-label="닫기"
              onClick={onClose}
              className="-m-1.5 flex cursor-pointer rounded-[6px] p-1.5 text-sz-n-500 hover:bg-sz-n-100 hover:text-sz-n-900"
            >
              <svg
                viewBox="0 0 24 24"
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden
              >
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>

          <div className="relative mt-14 flex-1" aria-live="polite">
            {guide.steps.map((step, i) => (
              <div
                key={step.image}
                aria-hidden={i !== index}
                className={cn(
                  "absolute inset-0 transition-opacity duration-[180ms]",
                  i === index
                    ? "pointer-events-auto opacity-100"
                    : "pointer-events-none opacity-0"
                )}
              >
                <div className="text-[12px] font-semibold text-sz-accent-600 tabular-nums">
                  {i + 1} / {total}
                </div>
                <div className="mt-2 text-[18px] leading-[1.4] font-semibold break-keep text-sz-n-900">
                  {step.title}
                </div>
                <div className="mt-2.5 text-[13px] leading-[1.7] break-keep text-sz-n-600">
                  {step.desc}
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className={cn("flex", total > 10 ? "gap-1" : "gap-1.5")}>
              {guide.steps.map((step, i) => (
                <button
                  key={step.image}
                  type="button"
                  aria-label={`${i + 1}번째 장`}
                  aria-current={i === index ? "step" : undefined}
                  onClick={() => go(i)}
                  className={cn(
                    "size-[7px] flex-none cursor-pointer rounded-full p-0",
                    i === index ? "bg-sz-accent-500" : "bg-sz-n-300"
                  )}
                />
              ))}
            </div>
            <div className="flex flex-none gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={index === 0}
                onClick={() => go(index - 1)}
                className="h-[34px] px-4 text-[13px]"
              >
                이전
              </Button>
              <Button
                type="button"
                onClick={isLast ? onClose : () => go(index + 1)}
                className="h-[34px] px-4 text-[13px]"
              >
                {isLast ? "닫기" : "다음"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
