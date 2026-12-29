import { notify } from "@/common/lib/notify"
import { mockScenario } from "@/common/utils/devMock"
import { PERFORMANCE_QUERY_KEYS } from "@/features/performance/constants/params"
import {
  performanceErrorInfo,
  performanceService,
} from "@/features/performance/services/performanceService"
import type { PerformanceListParams } from "@/features/performance/types"
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query"

/*
  개발 서버 `?mock=` 시나리오도 키에 넣는다 — 주소만 바꿔도 다른 상태를 그린다(배포본은 늘 null).
*/

/** 404 · 409 · 400은 다시 불러도 같다 */
const retryUnlessClientError = (failureCount: number, error: unknown) => {
  const { status } = performanceErrorInfo(error)
  if (status !== undefined && status >= 400 && status < 500) return false
  return failureCount < 2
}

export function useGetPerformanceList(params: PerformanceListParams) {
  return useQuery({
    queryKey: [PERFORMANCE_QUERY_KEYS.LIST, params, mockScenario()],
    queryFn: () => performanceService.getList(params),
    placeholderData: keepPreviousData,
    retry: retryUnlessClientError,
  })
}

/** 목록 머리 기간 · KPI 8장 · 상태 칩 — 기간만 따른다(검색어 · 칩이 바뀌어도 다시 부르지 않는다) */
export function useGetPerformanceSummary(months: number) {
  return useQuery({
    queryKey: [PERFORMANCE_QUERY_KEYS.SUMMARY, months, mockScenario()],
    queryFn: () => performanceService.getSummary(months),
    placeholderData: keepPreviousData,
    retry: retryUnlessClientError,
  })
}

export function useGetPerformanceDetail(groupBuyId: number) {
  return useQuery({
    queryKey: [PERFORMANCE_QUERY_KEYS.DETAIL, groupBuyId, mockScenario()],
    queryFn: () => performanceService.getDetail(groupBuyId),
    enabled: Number.isFinite(groupBuyId),
    retry: retryUnlessClientError,
  })
}

/**
 * [성과 보고서 다운로드] — 서버가 PDF를 만드는 몇 초 동안 버튼을 잠근다. 정산 완료 전(409)은 오류가 아니라 안내,
 * 그 밖의 실패는 서버 문구 그대로(생성 실패 503 포함).
 */
export function useDownloadPerformanceReport() {
  return useMutation({
    mutationFn: (args: { groupBuyId: number; groupBuyNumber: string }) =>
      performanceService.downloadReport(args.groupBuyId, args.groupBuyNumber),
    onError: error => {
      const { code, message } = performanceErrorInfo(error)
      if (
        code === "PERFORMANCE_REPORT_NOT_READY" ||
        code === "PERFORMANCE_NOT_READY"
      ) {
        notify.info("리워드가 확정되면 성과 보고서를 받을 수 있어요")
        return
      }
      notify.danger("성과 보고서를 다운로드하지 못했어요", {
        message: message ?? "잠시 후 다시 시도해 주세요.",
      })
    },
  })
}
