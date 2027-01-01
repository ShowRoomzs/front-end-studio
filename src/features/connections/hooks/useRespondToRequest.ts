import { notify } from "@/common/lib/notify"
import {
  CONNECTION_QUERY_KEYS,
  THREAD_QUERY_KEYS,
} from "@/features/connections/constants/queryKeys"
import { isProposalChanged } from "@/common/utils/proposalUpdate"
import { connectionService } from "@/features/connections/services/connectionService"
import { useQueryClient } from "@tanstack/react-query"
import { useCallback, useState } from "react"

/** 처리 결과 — 수락이면 열린 대화방 id(서버 응답) */
export type RespondResult =
  | { done: false; proposalChanged?: boolean }
  | { done: true; threadId: number | null }

/**
 * 연결 요청 수락·거절 (시안 04 S12 ~ S12d · `POST /v1/creator/connection-requests/{id}/accept|reject`).
 *
 * 수락은 「함께 수락」을 켰을 때만 붙어 온 제안서도 수락하고(`acceptProposal`), 거절은 붙은 제안서도 함께 거절된다(서버가 처리).
 * 수락하면 그 즉시 대화방이 열리므로 요청 목록뿐 아니라 **대화 목록과 배지 합계까지** 다시 조회해야 「연결됨」 탭에 바로
 * 나타난다. 일괄 처리는 없다 — 하나씩만 처리한다.
 */
export function useRespondToRequest() {
  const queryClient = useQueryClient()
  const [respondingId, setRespondingId] = useState<number | null>(null)

  const respond = useCallback(
    async (
      requestId: number,
      action: "accept" | "reject",
      acceptProposal = false,
      snapshotId: number | null = null
    ): Promise<RespondResult> => {
      if (respondingId !== null) {
        return { done: false }
      }

      setRespondingId(requestId)
      try {
        let threadId: number | null = null
        if (action === "accept") {
          threadId = (
            await connectionService.accept(
              requestId,
              acceptProposal,
              snapshotId
            )
          ).threadId
        } else {
          await connectionService.reject(requestId)
        }

        notify.success(
          action === "accept"
            ? "연결 요청을 수락했어요"
            : "연결 요청을 거절했어요",
          action === "accept" ? { message: "스레드가 열렸어요" } : undefined
        )

        await Promise.all(
          [
            CONNECTION_QUERY_KEYS.REQUESTS,
            CONNECTION_QUERY_KEYS.REQUEST_DETAIL,
            CONNECTION_QUERY_KEYS.PROPOSAL_DETAIL,
            THREAD_QUERY_KEYS.THREAD_LIST,
            THREAD_QUERY_KEYS.THREAD_SUMMARY,
          ].map(key => queryClient.invalidateQueries({ queryKey: [key] }))
        )
        return { done: true, threadId }
      } catch (error) {
        // 함께 수락하려던 제안서가 그사이 바뀌었다 — 화면이 창으로 알린다(S16b와 같은 규칙)
        if (isProposalChanged(error)) {
          return { done: false, proposalChanged: true }
        }
        // 실패 사유는 apiInstance 인터셉터가 토스트로 띄운다
        return { done: false }
      } finally {
        setRespondingId(null)
      }
    },
    [queryClient, respondingId]
  )

  return { respond, respondingId }
}
