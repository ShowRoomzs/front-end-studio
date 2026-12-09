import { mockDelay } from "@/common/utils/devMock"

/**
 * 대화 헤더 브랜드명 ▾ 드롭다운(시안 04 S1a) — 브랜드 정보 · 브랜드 활동 이력.
 *
 * 서버에 아직 API가 없다(개편정리 5장 「대화 헤더」 · 활동 이력 공개 근거는 법률 검토 중 — 6장).
 * 개발 서버만 목업으로 채우고, 배포본은 null을 돌려 드롭다운이 「준비 중」을 보인다 — 실제 인플루언서에게
 * 가짜 이력이 보이면 안 된다. API가 생기면 이 파일만 실 호출로 바꾸면 된다.
 */
export interface BrandInfo {
  /** 상호(사업자 등록 이름) — 목록의 브랜드명과 다를 수 있다 */
  companyName: string
  /** 연결일 — 헤더 「07.30 연결」에도 쓴다 */
  connectedAt: string
  /** 브랜드 활동 이력 6개 지표 — 금액은 싣지 않는다(시안 S1a) */
  history: {
    /** 입점 연월 */
    joinedAt: string
    groupBuyCount: number
    payoutDelayCount: number
    /** 정산 조정 협의 — 건수와 마지막 결과 */
    adjustment: { count: number; lastResult: string | null }
    mediationCount: number
    suspensionCount: number
  }
}

export const BRAND_INFO_AVAILABLE = import.meta.env.DEV

export async function getBrandInfo(
  threadId: number
): Promise<BrandInfo | null> {
  if (!BRAND_INFO_AVAILABLE) return null
  return mockDelay({
    companyName: "(주)○○코스메틱",
    connectedAt: "2026-07-30T01:00:00Z",
    history: {
      joinedAt: "2026-05-01",
      groupBuyCount: 8 + (threadId % 3),
      payoutDelayCount: 0,
      adjustment: { count: 1, lastResult: "합의 완료" },
      mediationCount: 0,
      suspensionCount: 0,
    },
  })
}
