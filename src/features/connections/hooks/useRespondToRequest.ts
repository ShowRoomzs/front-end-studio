import { notify } from "@/common/lib/notify"
import {
  CONNECTION_QUERY_KEYS,
  THREAD_QUERY_KEYS,
} from "@/features/connections/constants/queryKeys"
import { connectionService } from "@/features/connections/services/connectionService"
import {
  isMockRequest,
  proposalService,
} from "@/features/connections/services/proposalService"
import { useQueryClient } from "@tanstack/react-query"
import { useCallback, useState } from "react"

interface RespondOptions {
  /**
   * 붙어 온 제안서(S12b · S12c · S12d) — 수락은 「함께 수락」을 켰을 때만 제안도 수락, 거절은 늘 함께 거절이다(AB 「연결 거절 =
   * 붙은 제안서도 거절」). 제안서 API가 없어 개발 서버 목업에만 반영된다.
   */
  proposalId?: number | null
  acceptProposal?: boolean
}

/**
 * 연결 요청 수락·거절 (시안 04 S12 ~ S12d).
 *
 * 수락하면 그 즉시 대화방이 열리므로 요청 목록뿐 아니라 **대화 목록과 배지 합계까지** 다시 조회해야 「연결됨」 탭에 바로
 * 나타난다. 일괄 처리는 없다 — 하나씩만 처리한다. 성공하면 true — 화면이 다음 요청 · 대화방으로 옮긴다.
 */
export function useRespondToRequest() {
  const queryClient = useQueryClient()
  const [respondingId, setRespondingId] = useState<number | null>(null)

  const respond = useCallback(
    async (
      connectionId: number,
      action: "accept" | "reject",
      options: RespondOptions = {}
    ) => {
      if (respondingId !== null) {
        return false
      }

      setRespondingId(connectionId)
      try {
        if (isMockRequest(connectionId)) {
          await proposalService.respondMockRequest(connectionId, action)
        } else if (action === "accept") {
          await connectionService.accept(connectionId)
        } else {
          await connectionService.reject(connectionId)
        }

        const { proposalId } = options
        if (
          proposalId != null &&
          (action === "reject" || options.acceptProposal)
        ) {
          await proposalService.respond(proposalId, action).catch(() => {})
        }

        notify.success(
          action === "accept"
            ? "연결 요청을 수락했어요"
            : "연결 요청을 거절했어요",
          action === "accept" ? { message: "대화방이 열렸어요" } : undefined
        )

        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: [CONNECTION_QUERY_KEYS.REQUESTS],
          }),
          queryClient.invalidateQueries({
            queryKey: [CONNECTION_QUERY_KEYS.REQUEST_DETAIL],
          }),
          queryClient.invalidateQueries({
            queryKey: [THREAD_QUERY_KEYS.THREAD_LIST],
          }),
          queryClient.invalidateQueries({
            queryKey: [THREAD_QUERY_KEYS.THREAD_SUMMARY],
          }),
        ])
        return true
      } catch {
        // 실패 사유는 apiInstance 인터셉터가 토스트로 띄운다
        return false
      } finally {
        setRespondingId(null)
      }
    },
    [queryClient, respondingId]
  )

  return { respond, respondingId }
}
