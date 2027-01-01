import { THREAD_QUERY_KEYS } from "@/features/connections/constants/queryKeys"
import {
  threadService,
  type ThreadHeaderResponse,
} from "@/features/connections/services/threadService"
import { CREATOR_CONTRACT_LIST_PATH } from "@/features/contracts/constants/params"
import { GROUP_BUY_LIST_PATH } from "@/features/groupBuy/constants/params"
import { useQuery } from "@tanstack/react-query"

/** 헤더 보조 버튼의 목적지 — 한 건이면 상세, 여러 건이면 목록(브랜드 필터) */
export interface BrandShortcut {
  count: number
  to: string
}

function shortcut(
  ids: Array<number>,
  listPath: string,
  search: URLSearchParams
): BrandShortcut | null {
  if (ids.length === 0) return null
  const query = `?${search.toString()}`
  return {
    count: ids.length,
    to:
      ids.length === 1
        ? `${listPath}/${ids[0]}${query}`
        : `${listPath}${query}`,
  }
}

/**
 * 대화 헤더 [계약 보기] · [공구 보기](시안 04 S1 · 개편정리 12-09 2-3) — 서버가 준 id가 있을 때만.
 * 계약은 서명 대기와 성립이 섞여 오므로 목록을 한 탭으로 좁히지 않는다.
 * 상세 · 목록에는 브랜드명 검색을 쿼리로 넘겨 상세의 이전 · 다음이 이 브랜드 안에서 돈다.
 */
export function brandShortcuts(header: ThreadHeaderResponse | undefined) {
  const brandName = header?.brand?.brandName
  if (!header || !brandName) return { contract: null, groupBuy: null }
  return {
    contract: shortcut(
      header.activeContractIds,
      CREATOR_CONTRACT_LIST_PATH,
      new URLSearchParams({ keyword: brandName })
    ),
    groupBuy: shortcut(
      header.activeGroupBuyIds,
      GROUP_BUY_LIST_PATH,
      new URLSearchParams({ keyword: brandName })
    ),
  }
}

/** `GET /v1/creator/threads/{threadId}/header` — 브랜드 정보(상호 · 연결일) · 진행 중 계약 · 공구 id */
export function useThreadHeader(threadId: number, enabled: boolean) {
  return useQuery({
    queryKey: [THREAD_QUERY_KEYS.THREAD_HEADER, threadId],
    queryFn: () => threadService.getHeader(threadId),
    enabled,
    staleTime: 60_000,
  })
}
