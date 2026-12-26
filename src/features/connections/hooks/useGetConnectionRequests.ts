import { REQUEST_PAGE_SIZE } from "@/features/connections/constants/params"
import { CONNECTION_QUERY_KEYS } from "@/features/connections/constants/queryKeys"
import {
  connectionService,
  type ConnectionRequestBox,
} from "@/features/connections/services/connectionService"
import { parseServerDateTime } from "@/common/utils/formatDate"
import { useQuery } from "@tanstack/react-query"
import { useMemo } from "react"

const byLatest = (a: { requestedAt: string }, b: { requestedAt: string }) =>
  parseServerDateTime(b.requestedAt).valueOf() -
  parseServerDateTime(a.requestedAt).valueOf()

function useRequestBox(box: ConnectionRequestBox, keyword: string) {
  return useQuery({
    queryKey: [CONNECTION_QUERY_KEYS.REQUESTS, box, keyword],
    queryFn: () =>
      connectionService.getRequests({
        box,
        keyword: keyword || undefined,
        page: 1,
        size: REQUEST_PAGE_SIZE,
      }),
  })
}

/**
 * "요청함" 탭 — 받은 연결 요청(`GET /v1/creator/connection-requests`).
 *
 * 왼쪽 목록은 「대기」 · 「처리함」 두 구역이라 box별로 한 번씩 읽는다(취소된 요청은 서버가 빼고 내린다). 가장 최근 요청이
 * 맨 위 — 요청함에 들어오면 대기 맨 위 줄이 골라진다(시안 04 S12).
 */
export function useGetConnectionRequests(keyword: string) {
  const pendingQuery = useRequestBox("PENDING", keyword)
  const processedQuery = useRequestBox("PROCESSED", keyword)

  const pending = useMemo(
    () => [...(pendingQuery.data?.content ?? [])].sort(byLatest),
    [pendingQuery.data]
  )
  const resolved = useMemo(
    () => [...(processedQuery.data?.content ?? [])].sort(byLatest),
    [processedQuery.data]
  )

  return {
    pending,
    resolved,
    isLoading: pendingQuery.isLoading || processedQuery.isLoading,
  }
}
