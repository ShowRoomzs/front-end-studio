import { notify } from "@/common/lib/notify"
import { SettlementApiError } from "@/features/settlement/services/settlementService"
import { useState } from "react"

/** 다운로드 실패 문구 — 서버 코드별로 「아직 없다」를 오류처럼 보이지 않게 고른다(설계서 6절 · 8-4) */
const DOWNLOAD_ERROR_TEXT: Record<string, string> = {
  SETTLEMENT_RECEIPT_NOT_READY:
    "원천징수영수증을 만드는 중이에요. 잠시 후 다시 다운로드해 주세요.",
  SETTLEMENT_STATEMENT_NOT_READY:
    "정산이 확정된 뒤에 전체 명세를 다운로드할 수 있어요.",
}

export function settlementErrorCode(error: unknown) {
  return error instanceof SettlementApiError ? error.code : undefined
}

/** 서버 문구가 있으면 그대로, 없으면 대체 문구 */
export function settlementErrorText(error: unknown, fallback: string) {
  return error instanceof SettlementApiError
    ? (error.serverMessage ?? fallback)
    : fallback
}

/**
 * 파일 다운로드 하나 — 진행 중 표시 + 실패 토스트(14 표준 · 「아직 없다」는 정보 · 그 밖은 위험). `notFoundText`는 404의 화면별 의미
 * (첨부 = 「첨부 없음」)다.
 */
export function useSettlementDownload() {
  const [pendingKey, setPendingKey] = useState<string | null>(null)

  const run = async (
    key: string,
    task: () => Promise<void>,
    options?: { notFoundText?: string }
  ) => {
    if (pendingKey) return
    setPendingKey(key)
    try {
      await task()
    } catch (error) {
      const code = settlementErrorCode(error)
      // 「아직 없다」(생성 전 · 확정 전 · 첨부 없음)는 오류가 아니라 안내다
      const pending =
        (code && DOWNLOAD_ERROR_TEXT[code]) ??
        (code === "SETTLEMENT_NOT_FOUND" ? options?.notFoundText : undefined)
      if (pending) {
        notify.info(pending)
        return
      }
      notify.danger("파일을 다운로드하지 못했어요", {
        message: settlementErrorText(error, "잠시 후 다시 시도해 주세요."),
      })
    } finally {
      setPendingKey(null)
    }
  }

  return { run, pendingKey }
}
