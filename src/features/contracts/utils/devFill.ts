import { mockScenario } from "@/common/utils/devMock"
import type {
  CreatorContractContent,
  CreatorContractDetailResponse,
} from "@/features/contracts/types"

/*
  서버가 아직 주지 않는 계약 값(1220 개발전달 · 요청서 AC · 61 계획 2-5) — 화면은 전부 그리고,
  **개발 서버(`pnpm dev`)에서만** 목업 값으로 채운다. 배포본은 그 줄을 숨긴다(가짜 의무를 보이지 않는다 ·
  `common/utils/devMock.ts`와 같은 규칙). 서버에 값이 생기면 그 값을 먼저 쓴다.

  - 게시 유지(`postRetentionDays`) · 샘플(`sampleProvided` · `sampleComposition`) — back-end main 835c5a2e에 없다

  시안 상태 미리보기(개발 서버 전용): 계약 상세 `?mock=s6a`(초안 승인 기록 1건) · `?mock=s6r`(브랜드 해지 요청),
  공구 상세 `?mock=b4r`(브랜드 해지 요청 · 공구 상세가 읽는 원 계약 응답에 얹는다).
*/

const DEV = import.meta.env.DEV

/** 게시 유지 기간(일) — 서버 값 → (개발 서버) 시안 기본값 30 → (배포본) null = 줄 숨김 */
export function postRetentionDaysOf(
  content: CreatorContractContent
): number | null {
  if (content.postRetentionDays != null) {
    return content.postRetentionDays
  }
  return DEV ? 30 : null
}

/** 샘플 — 서버 값 → (개발 서버) 시안 값 「제공 · 본품 1개」 → (배포본) null = 줄 숨김 */
export function sampleOf(
  content: CreatorContractContent
): { provided: boolean; composition: string | null } | null {
  if (content.sampleProvided != null) {
    return {
      provided: content.sampleProvided,
      composition: content.sampleComposition ?? null,
    }
  }
  return DEV ? { provided: true, composition: "본품 1개" } : null
}

/** 시안 상태 미리보기 — 배포본에서는 `mockScenario()`가 늘 null이라 응답을 그대로 돌려준다 */
export function withDevScenario(
  detail: CreatorContractDetailResponse
): CreatorContractDetailResponse {
  const scenario = mockScenario()
  if (!DEV || !scenario) {
    return detail
  }
  const now = new Date()
  const ago = (hours: number) =>
    new Date(now.getTime() - hours * 3_600_000).toISOString()
  if (scenario === "s6a") {
    return {
      ...detail,
      content: { ...detail.content, preReview: true },
      draftApprovals: [
        {
          approvalId: 900001,
          title: "릴스 1차 초안",
          approvedAt: ago(20),
          approvedByName: detail.brand.name,
          sourceLabel: "연결·소통 대화방에서 승인",
          threadMessageId: null,
          note: null,
        },
      ],
      draftSubmissions: [
        {
          submissionId: 900101,
          title: "릴스 1차 초안",
          submittedAt: ago(68),
          reviewDueAt: null,
          status: "APPROVED",
          statusLabel: "승인",
          threadMessageId: null,
          note: null,
          decidedAt: ago(20),
          decisionNote: null,
          approvalId: 900001,
        },
      ],
    }
  }
  if (scenario === "s6r" || scenario === "b4r") {
    return {
      ...detail,
      terminationRequested: {
        reasonLabel: "가격·조건 오기",
        memo: "크림 공구가를 22,000원이 아니라 24,000원으로 적어야 했어요. 조건을 고쳐 새 계약으로 다시 보내 드릴게요.",
        requestedAt: ago(3),
        consentCardMessageId: null,
        requesterType: "SELLER",
      },
    }
  }
  return detail
}
