import { isAxiosError } from "axios"

import { notify } from "@/common/lib/notify"
import { errorInquiryAction } from "@/common/utils/operatorRequest"

/**
 * 저장 실패 토스트(시안 14) — 무엇이 실패했는지 + 쓴 내용이 남아 있는지 + [다시 시도] [문의하기].
 *
 * 요청에는 `suppressErrorToast: true`를 넘겨 전역 토스트와 겹치지 않게 한다.
 * [다시 시도]는 같은 요청을 다시 보내 풀릴 수 있을 때(네트워크 · 서버 오류)만 붙인다 —
 * 서버가 이유를 준 거절(4xx)은 그 이유를 적고, 고쳐서 다시 누르게 한다.
 * 정지로 막힌 행위 · 로그인 만료는 각각 배너 · 전역 처리가 맡는다.
 */
export function notifySaveFailure(params: {
  /** 「쇼룸 정보를 저장하지」 — 뒤에 「 못했어요」가 붙는다 */
  what: string
  error: unknown
  onRetry: () => void
}) {
  const { what, error, onRetry } = params
  const response = isAxiosError<{ message?: string; code?: string }>(error)
    ? error.response
    : undefined
  if (response?.status === 401) return

  const title = `${what} 못했어요`
  const code = response?.data?.code
  const isRejected = !!response && response.status < 500
  const reason = (isRejected && response.data?.message) || "일시적인 오류예요."

  notify.danger(title, {
    // 같은 저장이 또 실패하면 쌓지 않고 바꾼다
    id: `save-failure:${what}`,
    message: `${reason} 입력한 내용은 그대로 남아 있어요.`,
    actions:
      code === "CREATOR_SUSPENDED"
        ? undefined
        : [
            ...(isRejected ? [] : [{ label: "다시 시도", onClick: onRetry }]),
            errorInquiryAction(title, code),
          ],
  })
}
