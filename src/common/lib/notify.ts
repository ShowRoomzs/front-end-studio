import toast from "react-hot-toast"

/**
 * 토스트 표준(ui-studio-14 rev.3) — 「방금 내가 한 행동의 결과」만 알린다. 운영팀 · 브랜드가 처리한 결과는 알림(종)이 맡는다.
 *
 * - 성공 · 정보: 4초 뒤 자동으로 닫힘(행동 버튼이 있으면 6초) · 마우스를 올리면 멈춤
 * - 경고 · 위험: 자동으로 닫지 않는다(✕ 또는 버튼으로만) · 위험은 밀려나지 않는다 · 화면을 떠나면 닫는다
 * - 진행 중: 끝나면 같은 id로 결과 토스트를 띄워 그 자리에서 바꾼다(`notify.success(…, { id })`)
 * - 행동 버튼은 최대 2개(주 1 · 보조 1) · 누르면 토스트는 바로 닫힌다
 *
 * 기존 `toast.success(문구)` · `toast.error(문구)` 호출도 같은 모양으로 그려진다(제목 한 줄).
 *
 * ```ts
 * notify.success("쇼룸 정보를 저장했어요")
 * notify.info("쇼룸 링크를 복사했어요", {
 *   message: "인스타그램 프로필에 붙여 넣으면 바로 연결돼요.",
 *   actions: [{ label: "쇼룸 미리보기", onClick: () => window.open(url, "_blank") }],
 * })
 * notify.danger("정산 계좌를 저장하지 못했어요", { message: "입력한 내용은 그대로 남아 있어요." })
 * ```
 */
export type ToastTone = "success" | "info" | "warning" | "danger" | "loading"

export interface ToastAction {
  label: string
  onClick: () => void
}

export interface ToastMeta {
  tone: ToastTone
  /** 설명 한 줄(필요할 때만) */
  message?: string
  /** 최대 2개 — 첫째가 주(인디고), 둘째가 보조(회색) */
  actions?: ToastAction[]
}

interface NotifyOptions {
  message?: string
  actions?: ToastAction[]
  /** 같은 id면 새로 쌓지 않고 그 토스트를 바꾼다(진행 중 → 결과 · 같은 실패 반복) */
  id?: string
}

/** 토스트 id → 표준 메타. react-hot-toast 토스트에는 임의 필드가 없어 여기 둔다 */
const metaById = new Map<string, ToastMeta>()

export function getToastMeta(id: string): ToastMeta | undefined {
  return metaById.get(id)
}

function durationOf(tone: ToastTone, hasActions: boolean) {
  if (tone === "success" || tone === "info") {
    return hasActions ? 6000 : 4000
  }
  return Infinity
}

function show(tone: ToastTone, title: string, options: NotifyOptions = {}) {
  const actions = options.actions?.slice(0, 2)
  const hasActions = !!actions && actions.length > 0
  const common = {
    id: options.id,
    duration: durationOf(tone, hasActions),
  }
  const id =
    tone === "success"
      ? toast.success(title, common)
      : tone === "danger"
        ? toast.error(title, common)
        : tone === "loading"
          ? toast.loading(title, common)
          : toast(title, common)
  metaById.set(id, { tone, message: options.message, actions })
  return id
}

export const notify = {
  success: (title: string, options?: NotifyOptions) =>
    show("success", title, options),
  info: (title: string, options?: NotifyOptions) =>
    show("info", title, options),
  warning: (title: string, options?: NotifyOptions) =>
    show("warning", title, options),
  danger: (title: string, options?: NotifyOptions) =>
    show("danger", title, options),
  loading: (title: string, options?: NotifyOptions) =>
    show("loading", title, options),
  dismiss: (id?: string) => toast.dismiss(id),
}

/** 메타가 없으면(react-hot-toast 직접 호출) 토스트 종류로 정한다 */
export function toneOf(id: string, type: string): ToastTone {
  const meta = metaById.get(id)
  if (meta) {
    return meta.tone
  }
  if (type === "success") return "success"
  if (type === "error") return "danger"
  if (type === "loading") return "loading"
  return "info"
}

/** 화면 이동 때 닫을 토스트인지 — 경고 · 위험은 그 화면에서 생긴 문제라 화면을 떠나면 닫는다 */
export function isScreenBound(tone: ToastTone) {
  return tone === "warning" || tone === "danger"
}

/** 닫힌 토스트의 메타를 지운다 */
export function forgetToast(id: string) {
  metaById.delete(id)
}
