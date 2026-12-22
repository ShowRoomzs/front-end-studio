import { REQUEST_PAGE_SIZE } from "@/features/connections/constants/params"
import { CONNECTION_QUERY_KEYS } from "@/features/connections/constants/queryKeys"
import { connectionService } from "@/features/connections/services/connectionService"
import { mockRequestList } from "@/features/connections/services/proposalService"
import { parseServerDateTime } from "@/common/utils/formatDate"
import { useQuery } from "@tanstack/react-query"
import { useMemo } from "react"

/**
 * "요청함" 탭 — 받은 연결 요청.
 *
 * `status=ALL`로 한 번만 조회해서 대기중/처리이력을 프론트에서 나눈다. 왼쪽 목록은 「대기」 · 「처리함」 두 구역이고,
 * 고른 요청의 상세가 오른쪽에 열린다(시안 04 S12). 대기는 가장 최근 요청이 맨 위 — 요청함에 들어오면 그 줄이 골라진다.
 * 개발 서버 `?mock=requests`는 목업 요청 목록으로 바꿔 S12 ~ S12d를 볼 수 있게 한다.
 */
export function useGetConnectionRequests(keyword: string) {
  const mockItems = mockRequestList()
  const query = useQuery({
    queryKey: [CONNECTION_QUERY_KEYS.REQUESTS, keyword, Boolean(mockItems)],
    queryFn: async () => {
      if (mockItems) {
        const trimmed = keyword.trim()
        const content = mockItems.filter(item =>
          item.marketName.includes(trimmed)
        )
        return { content: structuredClone(content) }
      }
      return connectionService.getRequests({
        status: "ALL",
        keyword: keyword || undefined,
        page: 1,
        size: REQUEST_PAGE_SIZE,
      })
    },
  })

  const { pending, resolved } = useMemo(() => {
    const items = [...(query.data?.content ?? [])].sort(
      (a, b) =>
        parseServerDateTime(b.requestedAt).valueOf() -
        parseServerDateTime(a.requestedAt).valueOf()
    )
    return {
      pending: items.filter(item => item.status === "REQUESTED"),
      resolved: items.filter(item => item.status !== "REQUESTED"),
    }
  }, [query.data])

  return { ...query, pending, resolved }
}
