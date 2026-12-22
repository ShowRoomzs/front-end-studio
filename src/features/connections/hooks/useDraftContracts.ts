import { THREAD_QUERY_KEYS } from "@/features/connections/constants/queryKeys"
import {
  draftService,
  type DraftContract,
  type DraftSubmission,
} from "@/features/connections/services/draftService"
import { useQuery } from "@tanstack/react-query"
import { useMemo } from "react"

/** 대화방 메시지 하나를 초안 카드로 그릴 때 필요한 것 — 어느 계약의 어느 제출인가 */
export interface DraftCardData {
  contract: DraftContract
  submission: DraftSubmission
}

/**
 * 이 브랜드 대화방의 초안 — 머리 [초안 보내기] 노출(보낼 수 있는 계약이 있을 때만)과 메시지 → 초안 카드 대응표.
 * 회신 상태는 브랜드가 바꾸므로 1분마다 다시 읽는다(계약 상세 N건이라 메시지 폴링보다 느리게).
 */
export function useDraftContracts(
  threadId: number,
  brandName: string,
  enabled: boolean
) {
  const query = useQuery({
    queryKey: [THREAD_QUERY_KEYS.DRAFT_CONTRACTS, threadId, brandName],
    queryFn: () => draftService.getBrandDraftContracts(brandName, threadId),
    enabled,
    staleTime: 30_000,
    refetchInterval: 60_000,
  })

  const contracts = useMemo(() => query.data ?? [], [query.data])
  const sendable = useMemo(
    () => contracts.filter(contract => contract.canSend),
    [contracts]
  )
  const byMessageId = useMemo(() => {
    const map = new Map<number, DraftCardData>()
    contracts.forEach(contract =>
      contract.submissions.forEach(submission => {
        if (submission.threadMessageId !== null) {
          map.set(submission.threadMessageId, { contract, submission })
        }
      })
    )
    return map
  }, [contracts])

  return { ...query, contracts, sendable, byMessageId }
}
