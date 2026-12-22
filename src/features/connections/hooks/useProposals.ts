import {
  CONNECTION_QUERY_KEYS,
  THREAD_QUERY_KEYS,
} from "@/features/connections/constants/queryKeys"
import type { ConnectionRequestItem } from "@/features/connections/services/connectionService"
import {
  PROPOSALS_AVAILABLE,
  proposalService,
} from "@/features/connections/services/proposalService"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

/** 요청함 상세(S12) — 배포본은 부르지 않는다(서버에 메시지 · 제안서 · 첨부가 없다) */
export function useRequestDetail(item: ConnectionRequestItem | null) {
  return useQuery({
    queryKey: [CONNECTION_QUERY_KEYS.REQUEST_DETAIL, item?.connectionId],
    queryFn: () => proposalService.getRequestDetail(item!),
    enabled: item !== null && PROPOSALS_AVAILABLE,
    staleTime: 60_000,
  })
}

/** 대화방의 받은 제안서(S14 ~ S18a) — 배포본은 부르지 않는다(카드 · [제안서] 없음) */
export function useThreadProposals(
  threadId: number,
  brandName: string,
  enabled: boolean
) {
  return useQuery({
    queryKey: [THREAD_QUERY_KEYS.THREAD_PROPOSALS, threadId],
    queryFn: () => proposalService.getThreadProposals(threadId, brandName),
    enabled: enabled && PROPOSALS_AVAILABLE,
    staleTime: 60_000,
  })
}

/** 받은 제안서 수락 · 거절(S16 · S17) — 되돌릴 수 없다 */
export function useRespondProposal() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (params: { proposalId: number; action: "accept" | "reject" }) =>
      proposalService.respond(params.proposalId, params.action),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({
          queryKey: [THREAD_QUERY_KEYS.THREAD_PROPOSALS],
        }),
        queryClient.invalidateQueries({
          queryKey: [CONNECTION_QUERY_KEYS.REQUEST_DETAIL],
        }),
      ]),
  })
}
