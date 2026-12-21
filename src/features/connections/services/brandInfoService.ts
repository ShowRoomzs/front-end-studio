import { mockDelay } from "@/common/utils/devMock"

/**
 * 대화 헤더 브랜드 드롭다운의 「브랜드 활동 이력」(시안 04 S1a) — 금액은 싣지 않는다.
 *
 * 서버가 내리지 않는다 — 공개 근거 확인(법률 검토) 전이다(`ThreadHeaderResponse` 주석 · 개편정리 12-09 2-3).
 * 개발 서버만 목업으로 채우고, 배포본은 null을 돌려 드롭다운이 「준비 중」을 보인다 — 실제 인플루언서에게
 * 가짜 이력이 보이면 안 된다. 브랜드 정보(상호 · 연결일)는 대화 헤더 API(`useThreadHeader`)에서 온다.
 */
export interface BrandHistory {
  /** 입점 연월 */
  joinedAt: string
  groupBuyCount: number
  payoutDelayCount: number
  /** 정산 조정 협의 — 건수와 마지막 결과 */
  adjustment: { count: number; lastResult: string | null }
  mediationCount: number
  suspensionCount: number
}

const BRAND_HISTORY_AVAILABLE = import.meta.env.DEV

export async function getBrandHistory(
  threadId: number
): Promise<BrandHistory | null> {
  if (!BRAND_HISTORY_AVAILABLE) return null
  return mockDelay({
    joinedAt: "2026-05-01",
    groupBuyCount: 8 + (threadId % 3),
    payoutDelayCount: 0,
    adjustment: { count: 1, lastResult: "합의 완료" },
    mediationCount: 0,
    suspensionCount: 0,
  })
}
