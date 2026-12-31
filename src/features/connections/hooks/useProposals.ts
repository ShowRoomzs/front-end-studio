import { notify } from "@/common/lib/notify"
import {
  CONNECTION_QUERY_KEYS,
  THREAD_QUERY_KEYS,
} from "@/features/connections/constants/queryKeys"
import { connectionService } from "@/features/connections/services/connectionService"
import {
  proposalService,
  toReceivedProposal,
  type ReceivedProposal,
} from "@/features/connections/services/proposalService"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

/** 요청함 상세(S12) — 브랜드 소개 · 메시지 · 붙은 제안서 요약 · 첨부 · 버튼 상태 */
export function useRequestDetail(requestId: number | null) {
  return useQuery({
    queryKey: [CONNECTION_QUERY_KEYS.REQUEST_DETAIL, requestId],
    queryFn: () => connectionService.getRequestDetail(requestId!),
    enabled: requestId !== null,
    staleTime: 30_000,
  })
}

/** 받은 제안 한 건(요청함에 붙은 제안서 · S19a) — 사본 전체 */
export function useProposalDetail(sendId: number | null) {
  return useQuery({
    queryKey: [CONNECTION_QUERY_KEYS.PROPOSAL_DETAIL, sendId],
    queryFn: async () =>
      toReceivedProposal(await proposalService.getDetail(sendId!)),
    enabled: sendId !== null,
    staleTime: 60_000,
  })
}

/**
 * 대화방의 받은 제안서(S14 ~ S18a) — 이 브랜드에게 받은 건 목록(최신 순)을 읽고, 패널 요약 · 문서 · 카드에 쓰려고 건마다 상세를 읽는다.
 * 한 브랜드와 주고받는 제안은 몇 건이라 한 번에 읽는다.
 */
export function useThreadProposals(threadId: number, enabled: boolean) {
  return useQuery({
    queryKey: [THREAD_QUERY_KEYS.THREAD_PROPOSALS, threadId],
    queryFn: async (): Promise<Array<ReceivedProposal>> => {
      const summaries = await proposalService.getThreadProposals(threadId)
      const details = await Promise.all(
        summaries.map(summary => proposalService.getDetail(summary.sendId))
      )
      return details.map(toReceivedProposal)
    },
    enabled,
    staleTime: 60_000,
  })
}

/** 받은 제안서 수락 · 거절(S16 · S17) — 되돌릴 수 없다. 카드 상태 줄도 바뀌므로 메시지도 다시 읽는다 */
export function useRespondProposal() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (params: {
      sendId: number
      action: "accept" | "reject"
      snapshotId: number | null
    }) =>
      proposalService.respond(params.sendId, params.action, params.snapshotId),
    onSuccess: () =>
      Promise.all(
        [
          THREAD_QUERY_KEYS.THREAD_PROPOSALS,
          THREAD_QUERY_KEYS.THREAD_MESSAGES,
          CONNECTION_QUERY_KEYS.PROPOSAL_DETAIL,
          CONNECTION_QUERY_KEYS.REQUEST_DETAIL,
        ].map(key => queryClient.invalidateQueries({ queryKey: [key] }))
      ),
  })
}

/** 「제안 내용이 바뀌었어요」 뒤 새 내용 불러오기(S16b) */
export function useReloadProposals() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all(
      [
        THREAD_QUERY_KEYS.THREAD_PROPOSALS,
        THREAD_QUERY_KEYS.THREAD_MESSAGES,
        CONNECTION_QUERY_KEYS.PROPOSAL_DETAIL,
        CONNECTION_QUERY_KEYS.REQUEST_DETAIL,
      ].map(key => queryClient.invalidateQueries({ queryKey: [key] }))
    )
}

/** 제안서 PDF 내려받기(S15 · S19) */
export function useDownloadProposalPdf() {
  return useMutation({
    mutationFn: (
      proposal: Pick<ReceivedProposal, "sendId" | "brandName" | "title">
    ) => proposalService.downloadPdf(proposal),
    onError: () =>
      notify.danger("PDF를 다운로드하지 못했어요", {
        message: "잠시 뒤 다시 시도해 주세요",
      }),
  })
}
