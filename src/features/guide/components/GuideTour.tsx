import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react"
import { createPortal } from "react-dom"

export interface TourStep {
  /** 밝힐 요소의 `data-guide` 값 — 같은 값이 여러 개면 모두 감싸는 사각형을 밝힌다 */
  target: string
  /** 말풍선 자리 — 시안 `data-place` */
  place: "right" | "bottom"
  title: string
  body: ReactNode
}

interface Box {
  l: number
  t: number
  r: number
  b: number
}

/** 시안 `.tu-spot` 여백 · 말풍선 폭 */
const PAD = 8
const POP_W = 340
const EDGE = 16

function measure(target: string): Box | null {
  const nodes = document.querySelectorAll<HTMLElement>(
    `[data-guide="${target}"]`
  )
  let l = Infinity
  let t = Infinity
  let r = -Infinity
  let b = -Infinity
  nodes.forEach(node => {
    const q = node.getBoundingClientRect()
    if (!q.width && !q.height) return
    l = Math.min(l, q.left)
    t = Math.min(t, q.top)
    r = Math.max(r, q.right)
    b = Math.max(b, q.bottom)
  })
  // 없거나 화면 밖(접힌 사이드바)이면 그 단계는 건너뛴다
  if (r < l || r <= 0 || l >= window.innerWidth) return null
  return { l: l - PAD, t: t - PAD, r: r + PAD, b: b + PAD }
}

/** 시안 스크립트 `place()`를 화면 좌표로 옮긴 것 — 말풍선 위치 · 꼬리 위치 */
function placePopover(
  box: Box,
  place: TourStep["place"],
  popH: number
): { x: number; y: number; ax: number | null; ay: number } {
  const W = window.innerWidth
  const H = window.innerHeight
  if (place === "bottom") {
    const center = (box.l + box.r) / 2
    const x = Math.min(Math.max(center - POP_W + 60, EDGE), W - POP_W - EDGE)
    return { x, y: box.b + 14, ax: center - x - 6, ay: -6 }
  }
  let x = box.r + 18
  let ax: number | null = -6
  const anchorY = Math.max(box.t, EDGE)
  let y = anchorY
  if (x + POP_W > W - EDGE) {
    x = box.l - POP_W - 18
    ax = POP_W - 6
  }
  if (x < EDGE) {
    x = Math.min(box.r - POP_W - EDGE, W - POP_W - EDGE)
    y = box.t + EDGE
    ax = null
  }
  // 아래로 넘치면 화면 안으로 끌어올리고, 꼬리는 원래 가리키던 높이에 둔다
  y = Math.max(EDGE, Math.min(y, H - popH - EDGE))
  const ay = Math.max(10, Math.min(anchorY + 28 - y, popH - 20))
  return { x, y, ax, ay }
}

/**
 * 사용 가이드 투어(ui-studio-15 A · B) — 실제 화면 위에서 영역을 밝히고 말풍선을 띄운다.
 *
 * 밝힌 영역 밖은 눌리지 않는다 · 말풍선 = 단계 · 제목 · 설명 · 건너뛰기 · 이전 · 다음 · Esc = 건너뛰기.
 * 마지막 단계는 건너뛰기 대신 `finishLabel`(시작하기 · 확인). 끝나면 같은 화면에 그대로 남는다.
 * 밝힐 요소가 없는 단계(접힌 사이드바 · 할 일 없는 홈)는 빼고 센다.
 */
export default function GuideTour(props: {
  steps: TourStep[]
  finishLabel: string
  /** 건너뛰기 · Esc · 마지막 버튼 모두 — 「본 것」 기록은 부르는 쪽이 한다 */
  onClose: () => void
}) {
  const { steps, finishLabel, onClose } = props
  const [shown, setShown] = useState<TourStep[] | null>(null)
  const [index, setIndex] = useState(0)
  const [box, setBox] = useState<Box | null>(null)
  const [popH, setPopH] = useState(160)
  const popRef = useRef<HTMLDivElement>(null)
  const primaryRef = useRef<HTMLButtonElement>(null)

  // 처음 그려진 뒤 밝힐 요소가 있는 단계만 남긴다
  useLayoutEffect(() => {
    const present = steps.filter(step => measure(step.target) != null)
    if (present.length === 0) {
      onClose()
      return
    }
    setShown(present)
  }, [steps, onClose])

  const step = shown?.[index]

  const relayout = useCallback(() => {
    if (!step) return
    setBox(measure(step.target))
    if (popRef.current) setPopH(popRef.current.offsetHeight)
  }, [step])

  // 단계가 바뀌면 그 영역을 화면 안으로 스크롤하고 위치를 다시 잰다
  useLayoutEffect(() => {
    if (!step) return
    document
      .querySelector(`[data-guide="${step.target}"]`)
      ?.scrollIntoView({ block: "nearest" })
    relayout()
    primaryRef.current?.focus()
  }, [step, relayout])

  useEffect(() => {
    if (!step) return
    window.addEventListener("resize", relayout)
    window.addEventListener("scroll", relayout, true)
    return () => {
      window.removeEventListener("resize", relayout)
      window.removeEventListener("scroll", relayout, true)
    }
  }, [step, relayout])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  if (!shown || !step || !box) return null

  const total = shown.length
  const isLast = index === total - 1
  const pos = placePopover(box, step.place, popH)
  const blocker = "fixed z-[59] bg-transparent"

  return createPortal(
    <>
      {/* 밝힌 영역 밖은 눌리지 않는다 — 구멍 둘레 네 조각 */}
      <div
        className={blocker}
        style={{ left: 0, top: 0, right: 0, height: Math.max(box.t, 0) }}
      />
      <div
        className={blocker}
        style={{ left: 0, top: box.b, right: 0, bottom: 0 }}
      />
      <div
        className={blocker}
        style={{
          left: 0,
          top: box.t,
          width: Math.max(box.l, 0),
          height: box.b - box.t,
        }}
      />
      <div
        className={blocker}
        style={{ left: box.r, top: box.t, right: 0, height: box.b - box.t }}
      />
      {/* 시안 `.tu-spot` */}
      <div
        aria-hidden
        className="pointer-events-none fixed z-[60] rounded-[10px] shadow-[0_0_0_9999px_rgba(26,27,31,.56),0_0_0_2px_#fff]"
        style={{
          left: box.l,
          top: box.t,
          width: box.r - box.l,
          height: box.b - box.t,
        }}
      />
      {/* 시안 `.tu-pop` */}
      <div
        ref={popRef}
        role="dialog"
        aria-label={`가이드 ${index + 1}/${total}`}
        className="fixed z-[70] w-[340px] rounded-[10px] bg-white p-4 text-left shadow-[0_8px_24px_rgba(26,27,31,0.12),0_2px_6px_rgba(26,27,31,0.08)]"
        style={{ left: pos.x, top: pos.y }}
      >
        {pos.ax != null && (
          <span
            aria-hidden
            className="absolute size-3 rotate-45 bg-white"
            style={{ left: pos.ax, top: pos.ay }}
          />
        )}
        <div className="relative">
          <div className="text-[10px] font-semibold text-sz-accent-600 tabular-nums">
            {index + 1} / {total}
          </div>
          <div className="mt-0.5 mb-1.5 text-[16px] leading-[1.4] font-semibold text-sz-n-900">
            {step.title}
          </div>
          <div className="text-[12px] leading-[1.65] text-sz-n-600 [&_b]:font-semibold [&_b]:text-sz-n-900">
            {step.body}
          </div>
          <div className="mt-3.5 flex items-center gap-2">
            <span className="mr-1 flex gap-1" aria-hidden>
              {shown.map((s, i) => (
                <i
                  key={s.target}
                  className={cn(
                    "h-[5px] rounded-full",
                    i === index
                      ? "w-3.5 rounded-[3px] bg-sz-accent-500"
                      : "w-[5px] bg-sz-n-200"
                  )}
                />
              ))}
            </span>
            {!isLast && (
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer border-none bg-transparent p-0 text-[11px] whitespace-nowrap text-sz-n-600 hover:underline"
              >
                건너뛰기
              </button>
            )}
            <span className="flex-1" />
            {index > 0 && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setIndex(index - 1)}
              >
                이전
              </Button>
            )}
            <Button
              ref={primaryRef}
              type="button"
              onClick={() => (isLast ? onClose() : setIndex(index + 1))}
            >
              {isLast ? finishLabel : "다음"}
            </Button>
          </div>
        </div>
      </div>
    </>,
    document.body
  )
}
