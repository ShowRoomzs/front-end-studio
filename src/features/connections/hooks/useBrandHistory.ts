import { getBrandHistory } from "@/features/connections/services/brandInfoService"
import { useQuery } from "@tanstack/react-query"

/** 대화 헤더 브랜드 드롭다운의 활동 이력(시안 04 S1a) — 서버 API가 없어 배포본은 null(「준비 중」) */
export function useBrandHistory(threadId: number, enabled: boolean) {
  return useQuery({
    queryKey: ["brandHistory", threadId],
    queryFn: () => getBrandHistory(threadId),
    enabled,
    staleTime: 5 * 60_000,
  })
}
