import { THREAD_QUERY_KEYS } from "@/features/connections/constants/queryKeys"
import { threadService } from "@/features/connections/services/threadService"
import { useQuery } from "@tanstack/react-query"

/**
 * 대화 헤더 브랜드 드롭다운의 활동 이력(시안 04 S1a · 1220 Y-5) — `GET /v1/creator/connections/threads/{threadId}/activity-history`.
 * 상대 계정 전체의 건수 · 최근 결과만이고 금액은 없다. 운영팀 채널은 부르지 않는다.
 */
export function useBrandHistory(threadId: number, enabled: boolean) {
  return useQuery({
    queryKey: [THREAD_QUERY_KEYS.ACTIVITY_HISTORY, threadId],
    queryFn: () => threadService.getActivityHistory(threadId),
    enabled,
    staleTime: 5 * 60_000,
  })
}
