import {
  forgetToast,
  getToastMeta,
  toneOf,
  type ToastTone,
} from "@/common/lib/notify"
import { cn } from "@/lib/utils"
import { useEffect } from "react"
import toast, { resolveValue, useToaster, type Toast } from "react-hot-toast"

/** 시안 14 — 최대 3장 */
const MAX_VISIBLE = 3

/** 시안 `.toast .t-ic` — 원형 상태색 바탕 20px */
const ICON_CLASS: Record<ToastTone, string> = {
  success: "bg-sz-success-bg text-sz-success-text",
  info: "bg-sz-info-bg text-sz-info-text",
  warning: "bg-sz-warning-bg text-sz-warning-text",
  danger: "bg-sz-danger-bg text-sz-danger-text",
  loading: "bg-sz-neutral-bg text-sz-neutral-text",
}

/** 색만으로 구분하지 않도록 모양도 다르다(✓ · i · ! · ✕) */
function ToneIcon({ tone }: { tone: ToastTone }) {
  const common = {
    viewBox: "0 0 12 12",
    width: 12,
    height: 12,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  }
  if (tone === "success") {
    return (
      <svg {...common}>
        <path d="M2.5 6.2 5 8.5l4.5-5" />
      </svg>
    )
  }
  if (tone === "info") {
    return (
      <svg {...common}>
        <path d="M6 5.5v3.5M6 3.2v.1" />
      </svg>
    )
  }
  if (tone === "warning") {
    return (
      <svg {...common}>
        <path d="M6 2.5v4.2M6 9.2v.1" />
      </svg>
    )
  }
  if (tone === "danger") {
    return (
      <svg {...common}>
        <path d="M3 3l6 6M9 3 3 9" />
      </svg>
    )
  }
  return (
    <svg {...common} className="animate-spin">
      <path d="M6 1.5A4.5 4.5 0 1 1 1.5 6" />
    </svg>
  )
}

function StudioToast(props: {
  t: Toast
  onHover: () => void
  onLeave: () => void
}) {
  const { t, onHover, onLeave } = props
  const tone = toneOf(t.id, t.type)
  const meta = getToastMeta(t.id)
  const isAlert = tone === "warning" || tone === "danger"

  return (
    <div
      role={isAlert ? "alert" : "status"}
      aria-live={isAlert ? undefined : "polite"}
      onMouseEnter={onHover}
      onMouseLeave={onLeave}
      className="pointer-events-auto flex w-[360px] items-start gap-2.5 overflow-hidden rounded-[8px] border border-sz-n-200 bg-white py-3 pl-3 pr-2.5 shadow-[0_8px_24px_rgba(26,27,31,0.12),0_2px_6px_rgba(26,27,31,0.08)] animate-in fade-in slide-in-from-right-4 duration-200"
    >
      <span
        className={cn(
          "mt-px flex size-5 shrink-0 items-center justify-center rounded-full",
          ICON_CLASS[tone]
        )}
      >
        <ToneIcon tone={tone} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[13px] font-semibold leading-[1.5] text-sz-n-900">
          {resolveValue(t.message, t)}
        </div>
        {meta?.message && (
          <div className="mt-0.5 text-[12px] leading-[1.5] text-sz-n-600">
            {meta.message}
          </div>
        )}
        {meta?.actions && meta.actions.length > 0 && (
          <div className="mt-2 flex gap-3">
            {meta.actions.map((action, index) => (
              <button
                key={action.label}
                type="button"
                onClick={() => {
                  toast.dismiss(t.id)
                  action.onClick()
                }}
                className={cn(
                  "cursor-pointer p-0 text-[12px] hover:underline",
                  index === 0
                    ? "font-semibold text-sz-accent-500 hover:text-sz-accent-600"
                    : "font-medium text-sz-n-600"
                )}
              >
                {action.label}
              </button>
            ))}
          </div>
        )}
      </div>
      <button
        type="button"
        aria-label="닫기"
        onClick={() => toast.dismiss(t.id)}
        className="-mt-0.5 flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-[6px] text-sz-n-500 hover:bg-sz-n-100 hover:text-sz-n-900"
      >
        <svg
          viewBox="0 0 12 12"
          width="10"
          height="10"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          aria-hidden
        >
          <path d="M2.5 2.5l7 7M9.5 2.5l-7 7" />
        </svg>
      </button>
    </div>
  )
}

/**
 * 토스트 영역 — 시안 ui-studio-14 rev.3.
 *
 * 탑바 아래 16px · 오른쪽 24px · 폭 360 · 간격 8 · 새 토스트가 맨 위 · 최대 3장.
 * 넘치면 가장 오래된 것부터 닫고, 위험은 밀려나지 않는다 — 위험만으로 넘치면 「+N건 더」.
 * 알림 드롭다운(z-40)보다 아래(z-30)라 사용자가 보고 있는 것을 덮지 않는다.
 * 앱 맨 바깥(`main.tsx`)에 하나만 둔다 — 로그인 화면처럼 탑바가 없어도 같은 자리다.
 */
export default function StudioToaster() {
  const { toasts, handlers } = useToaster({
    success: { duration: 4000 },
    blank: { duration: 4000 },
    error: { duration: Infinity },
    loading: { duration: Infinity },
  })
  const { startPause, endPause } = handlers

  const visible = toasts.filter(t => t.visible)

  // 넘치면 위험이 아닌 가장 오래된 것부터 닫는다(새 것이 앞 · 오래된 것이 뒤)
  useEffect(() => {
    if (visible.length <= MAX_VISIBLE) {
      return
    }
    const removable = visible
      .slice()
      .reverse()
      .filter(t => toneOf(t.id, t.type) !== "danger")
    removable
      .slice(0, visible.length - MAX_VISIBLE)
      .forEach(t => toast.dismiss(t.id))
  }, [visible])

  // 닫힌 토스트의 메타는 버린다
  useEffect(() => {
    toasts.filter(t => !t.visible).forEach(t => forgetToast(t.id))
  }, [toasts])

  const shown = visible.slice(0, MAX_VISIBLE)
  const hiddenCount = visible.length - shown.length

  return (
    <div
      role="region"
      aria-label="알림 메시지"
      className="pointer-events-none fixed right-6 top-[72px] z-30 flex flex-col gap-2"
    >
      {shown.map(t => (
        <StudioToast key={t.id} t={t} onHover={startPause} onLeave={endPause} />
      ))}
      {hiddenCount > 0 && (
        <span className="pointer-events-auto self-end rounded-[10px] bg-sz-n-100 px-2.5 py-0.5 text-[11px] font-medium text-sz-n-600">
          +{hiddenCount}건 더
        </span>
      )}
    </div>
  )
}
