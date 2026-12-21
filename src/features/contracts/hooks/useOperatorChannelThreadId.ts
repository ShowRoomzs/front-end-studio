import { THREAD_QUERY_KEYS } from "@/features/connections/constants/queryKeys"
import { threadService } from "@/features/connections/services/threadService"
import { useQuery } from "@tanstack/react-query"

/**
 * 내 운영팀 채널 스레드 id — 브랜드 해지 요청(06 S6r · 07 B4r · Z-6)의 [운영팀 채널 열기] 목적지.
 * 해지 요청 응답에는 동의 확인 카드 메시지 id(`consentCardMessageId`)만 있고 스레드 id가 없어,
 * 연결·소통 목록(서버가 운영팀 채널을 맨 위에 고정해 준다)에서 찾는다. 못 찾으면 null — 연결·소통 첫 화면으로 간다.
 */
export function useOperatorChannelThreadId(enabled: boolean) {
  const { data } = useQuery({
    queryKey: [THREAD_QUERY_KEYS.THREAD_LIST, "operatorChannel"],
    queryFn: () => threadService.getThreads({ page: 1, size: 20 }),
    enabled,
    staleTime: 5 * 60_000,
  })
  return data?.content.find(thread => thread.operatorChannel)?.threadId ?? null
}
