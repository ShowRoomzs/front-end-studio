import { mockDelay, mockScenario } from "@/common/utils/devMock"
import { INVITE_API_READY } from "@/features/invite/constants/invite"
import type {
  InviteClaimResult,
  InviteDetail,
} from "@/features/invite/types/invite"

/*
  제안 초대(01m) API — 서버에 아직 없다(AB 설계서 대기 · 2026-12-22 back-end main · feat/add 확인).

  개발 서버는 목업만 쓰고, 배포본은 화면(InvitePage)이 「준비 중」으로 막아 여기까지 오지 않는다.
  혹시 불려도 없는 주소로 요청을 보내지 않도록 네트워크 없이 바로 실패시킨다.
  서버가 생기면 각 함수의 「서버」 자리를 채우고 constants/invite.ts의 INVITE_API_READY를 켠다.

  기대하는 서버 동작(시안 v0.4 규칙 표):
  - 조회: 로그인 없이 코드로 제안서 사본 + 링크 종류 · 상태 · 받는 사람 @아이디. 전용 링크는 열람 시각 기록(브랜드 쪽 「링크 열림」)
  - 관심 없어요: 로그인 없이 · 전용 링크만 · 이유 없음 → 브랜드 쪽 「거절 · 날짜」, 링크는 마감
  - 답하기(로그인 뒤): 승인 크리에이터면 연결 요청 생성(I5) 또는 이미 연결된 브랜드면 대화방 제안서 카드(I5a)
*/

const notReady = () =>
  Promise.reject(new Error("초대 API가 아직 준비되지 않았어요"))

async function loadMock() {
  return import("@/features/invite/mocks/inviteMock")
}

export const inviteService = {
  /** 코드로 제안서 사본 조회 — 없는 코드면 null(I7) */
  getInvite: async (code: string): Promise<InviteDetail | null> => {
    if (import.meta.env.DEV && !INVITE_API_READY) {
      const { findMockInvite } = await loadMock()
      return mockDelay(findMockInvite(code))
    }
    return notReady()
  },

  /** I6 [관심 없어요] 보내기 — 전용 링크만 */
  decline: async (code: string): Promise<void> => {
    if (import.meta.env.DEV && !INVITE_API_READY) {
      const { declineMockInvite } = await loadMock()
      declineMockInvite(code)
      return mockDelay(undefined)
    }
    return notReady()
  },

  /** 로그인한 승인 크리에이터가 답하러 들어옴 → I5 · I5a */
  claim: async (code: string): Promise<InviteClaimResult> => {
    void code
    if (import.meta.env.DEV && !INVITE_API_READY) {
      const result: InviteClaimResult =
        mockScenario() === "i5a"
          ? { kind: "ADDED_TO_THREAD", threadId: 1 }
          : { kind: "REQUEST_CREATED" }
      return mockDelay(result)
    }
    return notReady()
  },
}
