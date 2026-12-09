import { getBrandInfo } from "@/features/connections/services/brandInfoService"
import { useQuery } from "@tanstack/react-query"

/** 대화 헤더 브랜드 드롭다운 · 연결일(시안 04 S1a) — 배포본은 API가 없어 null */
export function useBrandInfo(threadId: number, enabled: boolean) {
  return useQuery({
    queryKey: ["brandInfo", threadId],
    queryFn: () => getBrandInfo(threadId),
    enabled,
    staleTime: 5 * 60_000,
  })
}
