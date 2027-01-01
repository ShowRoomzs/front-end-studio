import { Button } from "@/components/ui/button"
import { PROFILE_IMAGE_MIN_SIZE } from "@/features/showroom/constants/params"
import { X } from "lucide-react"
import { useEffect, useRef, useState } from "react"

/** 원 지름(px) — 원은 고정, 사진이 움직인다 */
const CIRCLE = 200
const STAGE_HEIGHT = 300
const ZOOM_MAX = 3
/** 저장 정사각 한 변 — 쇼룸 프로필(56px)·목록(30px)을 레티나로 그려도 넉넉하다 */
const OUTPUT_MAX = 800

export interface AvatarCropSource {
  url: string
  fileName: string
  width: number
  height: number
  /** 서버에 이미 있는 이미지 — 캔버스로 다시 자르려면 스토리지 CORS가 필요하다 */
  remote?: boolean
}

interface CropView {
  zoom: number
  /** 원 중심에서 사진 중심까지(px, 화면 좌표) */
  x: number
  y: number
}

/** 원이 사진 밖으로 나가지 않게 이동 범위를 묶는다 */
function clampView(view: CropView, width: number, height: number): CropView {
  const scale = (CIRCLE / Math.min(width, height)) * view.zoom
  const maxX = Math.max(0, (width * scale - CIRCLE) / 2)
  const maxY = Math.max(0, (height * scale - CIRCLE) / 2)
  return {
    zoom: view.zoom,
    x: Math.min(maxX, Math.max(-maxX, view.x)),
    y: Math.min(maxY, Math.max(-maxY, view.y)),
  }
}

/** 원에 들어오는 원본 영역(정사각, 원본 px) */
function cropSquare(view: CropView, width: number, height: number) {
  const scale = (CIRCLE / Math.min(width, height)) * view.zoom
  const side = CIRCLE / scale
  return {
    sx: width / 2 - view.x / scale - side / 2,
    sy: height / 2 - view.y / scale - side / 2,
    side,
  }
}

/**
 * 프로필 이미지 위치 조정(시안 11 S8 · 2026.12.08) — 비율 제한 없이 올리고 원 안에 보일 부분을
 * 드래그 · 확대로 맞춘다. 저장은 원에 맞춘 **정사각** 이미지(원 안 영역만 업로드).
 * 아래 미리보기 두 개 = 쇼룸 프로필 56px · 목록 30px.
 */
export default function AvatarCropModal(props: {
  source: AvatarCropSource
  onApply: (file: File) => Promise<void>
  onClose: () => void
}) {
  const { source, onApply, onClose } = props
  const [view, setView] = useState<CropView>({ zoom: 1, x: 0, y: 0 })
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const dragOrigin = useRef<{ x: number; y: number; view: CropView } | null>(
    null
  )
  const imageRef = useRef<HTMLImageElement>(null)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSaving) {
        onClose()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [isSaving, onClose])

  const { width, height } = source
  const scale = (CIRCLE / Math.min(width, height)) * view.zoom
  const square = cropSquare(view, width, height)
  const zoomPercent = ((view.zoom - 1) / (ZOOM_MAX - 1)) * 100

  const handlePointerDown = (event: React.PointerEvent) => {
    dragOrigin.current = { x: event.clientX, y: event.clientY, view }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const handlePointerMove = (event: React.PointerEvent) => {
    const origin = dragOrigin.current
    if (!origin) {
      return
    }
    setView(
      clampView(
        {
          zoom: origin.view.zoom,
          x: origin.view.x + (event.clientX - origin.x),
          y: origin.view.y + (event.clientY - origin.y),
        },
        width,
        height
      )
    )
  }
  const handlePointerUp = () => {
    dragOrigin.current = null
  }

  const handleApply = async () => {
    const image = imageRef.current
    if (!image) {
      return
    }
    setIsSaving(true)
    setError(null)
    try {
      const side = Math.round(
        Math.min(OUTPUT_MAX, Math.max(PROFILE_IMAGE_MIN_SIZE, square.side))
      )
      const canvas = document.createElement("canvas")
      canvas.width = side
      canvas.height = side
      const context = canvas.getContext("2d")
      if (!context) {
        throw new Error("canvas")
      }
      context.imageSmoothingQuality = "high"
      context.drawImage(
        image,
        square.sx,
        square.sy,
        square.side,
        square.side,
        0,
        0,
        side,
        side
      )
      const isJpeg = /\.jpe?g$/i.test(source.fileName)
      const type = isJpeg ? "image/jpeg" : "image/png"
      const blob = await new Promise<Blob | null>(resolve =>
        canvas.toBlob(resolve, type, 0.92)
      )
      if (!blob) {
        throw new Error("blob")
      }
      const baseName = source.fileName.replace(/\.[^.]+$/, "") || "profile"
      await onApply(
        new File([blob], `${baseName}.${isJpeg ? "jpg" : "png"}`, { type })
      )
    } catch {
      // 원격 이미지는 스토리지가 CORS를 열지 않으면 캔버스가 오염돼 저장할 수 없다
      setError(
        source.remote
          ? "이미 올린 이미지는 다시 맞출 수 없어요. 새 이미지를 올려 주세요."
          : "이미지를 저장하지 못했어요. 잠시 후 다시 시도해 주세요."
      )
    } finally {
      setIsSaving(false)
    }
  }

  /** 미리보기 원 — 같은 영역을 지름 size로 줄여 그린다 */
  const preview = (size: number) => {
    const ratio = size / square.side
    return (
      <span
        className="relative shrink-0 overflow-hidden rounded-full bg-sz-n-500"
        style={{ width: size, height: size }}
      >
        <img
          src={source.url}
          alt=""
          crossOrigin={source.remote ? "anonymous" : undefined}
          className="absolute max-w-none"
          style={{
            width: width * ratio,
            height: height * ratio,
            left: -square.sx * ratio,
            top: -square.sy * ratio,
          }}
        />
      </span>
    )
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(26,27,31,0.45)]"
      role="dialog"
      aria-modal="true"
      aria-label="프로필 이미지 위치 조정"
    >
      <div className="w-[520px] overflow-hidden rounded-[8px] bg-white shadow-[0_8px_24px_rgba(26,27,31,0.12),0_2px_6px_rgba(26,27,31,0.08)]">
        <div className="flex items-center justify-between border-b border-sz-n-200 px-5 py-4 text-[16px] leading-[1.5] font-semibold text-sz-n-900">
          프로필 이미지 위치 조정
          <button
            type="button"
            aria-label="닫기"
            onClick={onClose}
            disabled={isSaving}
            className="cursor-pointer text-sz-n-400 hover:text-sz-n-700"
          >
            <X className="size-3.5" aria-hidden />
          </button>
        </div>

        <div className="px-5 py-[18px]">
          <div className="mb-2.5 flex justify-between gap-3 text-[11px] text-sz-n-500">
            <span>원 안에 보일 부분을 드래그해서 맞춰 주세요</span>
            <span className="truncate tabular-nums">
              {source.fileName} · {width} × {height}
            </span>
          </div>

          <div
            className="relative flex touch-none items-center justify-center overflow-hidden rounded-[6px] bg-sz-n-900 select-none"
            style={{ height: STAGE_HEIGHT }}
          >
            <img
              ref={imageRef}
              src={source.url}
              alt=""
              crossOrigin={source.remote ? "anonymous" : undefined}
              draggable={false}
              className="absolute top-1/2 left-1/2 max-w-none"
              style={{
                width: width * scale,
                height: height * scale,
                transform: `translate(calc(-50% + ${view.x}px), calc(-50% + ${view.y}px))`,
              }}
            />
            {/* 원은 고정 — 바깥은 어둡게. 드래그는 원 위에서 받는다 */}
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 cursor-move rounded-full border-[1.5px] border-white shadow-[0_0_0_9999px_rgba(26,27,31,0.6)]"
              style={{ width: CIRCLE, height: CIRCLE }}
            />
          </div>

          <div className="mt-3.5 flex items-center gap-2.5 text-[12px] text-sz-n-600">
            <span>확대</span>
            <input
              type="range"
              aria-label="확대"
              min={1}
              max={ZOOM_MAX}
              step={0.01}
              value={view.zoom}
              // 시안 `.pc-sl i` — 지나온 만큼 파란 줄
              style={{
                background: `linear-gradient(to right, var(--color-sz-accent-500) ${zoomPercent}%, var(--color-sz-n-200) ${zoomPercent}%)`,
              }}
              onChange={event =>
                setView(previous =>
                  clampView(
                    { ...previous, zoom: Number(event.target.value) },
                    width,
                    height
                  )
                )
              }
              className="h-1 flex-1 cursor-pointer appearance-none rounded-[2px] [&::-moz-range-thumb]:size-3.5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-[1.5px] [&::-moz-range-thumb]:border-sz-accent-500 [&::-moz-range-thumb]:bg-white [&::-webkit-slider-thumb]:size-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-[1.5px] [&::-webkit-slider-thumb]:border-sz-accent-500 [&::-webkit-slider-thumb]:bg-white"
            />
            <span className="w-10 text-right tabular-nums">
              {Math.round(view.zoom * 100)}%
            </span>
          </div>

          <div className="mt-4 flex items-center gap-3.5 border-t border-sz-n-100 pt-3.5 text-[12px] text-sz-n-600">
            {preview(56)}
            {preview(30)}
            <span>쇼룸 프로필과 목록에서 이렇게 보여요</span>
          </div>

          {error && (
            <p className="mt-3 text-[11px] font-medium text-sz-danger-text">
              {error}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-sz-n-200 px-5 py-[13px]">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            disabled={isSaving}
          >
            닫기
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => void handleApply()}
            disabled={isSaving}
          >
            {isSaving ? "저장 중" : "적용"}
          </Button>
        </div>
      </div>
    </div>
  )
}
