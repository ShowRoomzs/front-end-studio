import { apiInstance } from "@/common/lib/apiInstance"
import { seenSnapshot } from "@/common/utils/proposalUpdate"
import type {
  InviteDetail,
  ProposalInviteClaimDto,
  ProposalInviteViewDto,
} from "@/features/invite/types/invite"
import { inviteFromDto } from "@/features/invite/utils/inviteView"

/*
  제안 초대(01m) — back-end `CommonProposalInviteController` · `UserProposalInviteController`(61 설계서 6절 · 12-23 운영 배포).
  실패는 화면이 상태로 그리므로 공용 오류 토스트를 끈다.
*/

const COMMON = "/common/proposal-invites"
const USER = "/user/proposal-invites"

const path = (base: string, code: string) =>
  `${base}/${encodeURIComponent(code)}`

export const inviteService = {
  /** 코드로 제안서 사본 조회(로그인 없음) — 닫혔거나 없는 코드면 null(I7) */
  getInvite: async (code: string): Promise<InviteDetail | null> => {
    const { data } = await apiInstance.get<ProposalInviteViewDto>(
      path(COMMON, code),
      { suppressErrorToast: true }
    )
    return inviteFromDto(code, data)
  },

  /** I6 [관심 없어요](로그인 없음 · 전용 링크만) — 닫혔으면 409 PROPOSAL_INVITE_CLOSED */
  decline: async (code: string): Promise<void> => {
    await apiInstance.post(`${path(COMMON, code)}/decline`, undefined, {
      suppressErrorToast: true,
    })
  },

  /** 로그인 뒤 이어받기 — 멱등. 다른 사람이 이어받은 전용 링크면 409 PROPOSAL_INVITE_CLAIMED · 보던 사본이 바뀌었으면 I1e */
  claim: async (
    code: string,
    snapshotId: number | null
  ): Promise<ProposalInviteClaimDto> => {
    const { data } = await apiInstance.post<ProposalInviteClaimDto>(
      `${path(USER, code)}/claim`,
      seenSnapshot(snapshotId),
      { suppressErrorToast: true }
    )
    return data
  },
}
